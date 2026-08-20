import { NextRequest, NextResponse } from "next/server";
import { ingestMeal } from "@/lib/nutrition/pipeline";
import {
  isContextTag,
  isMealSource,
  type ContextTag,
  type MealSource,
} from "@/lib/nutrition/schema";
import { getStore, persistStore } from "@/lib/store";
import { DEMO_CLIENT_ID } from "@/lib/users";

export async function POST(request: NextRequest) {
  const body = (await request.json()) as Record<string, unknown>;
  const userId = stringField(body.userId) ?? DEMO_CLIENT_ID;
  const clientRequestId = stringField(body.clientRequestId);
  const contextTag = stringField(body.contextTag);
  const source = stringField(body.source) ?? "text";

  if (!clientRequestId) {
    return NextResponse.json(
      { error: "clientRequestId is required" },
      { status: 400 },
    );
  }
  if (!contextTag || !isContextTag(contextTag)) {
    return NextResponse.json(
      { error: "contextTag must be home_cooked, restaurant, packaged, or mixed" },
      { status: 400 },
    );
  }
  if (!isMealSource(source)) {
    return NextResponse.json({ error: "invalid source" }, { status: 400 });
  }

  const result = ingestMeal(getStore(), {
    userId,
    clientRequestId,
    source: source as MealSource,
    contextTag: contextTag as ContextTag,
    transcript: stringField(body.transcript),
    photoRef: stringField(body.photoRef),
    loggedAt: stringField(body.loggedAt),
  });
  persistStore();

  return NextResponse.json(result);
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const userId = searchParams.get("userId") ?? DEMO_CLIENT_ID;
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const meals = getStore().meals.filter((meal) => {
    if (meal.userId !== userId || meal.deletedAt) {
      return false;
    }
    const day = meal.loggedAt.slice(0, 10);
    if (from && day < from) {
      return false;
    }
    if (to && day > to) {
      return false;
    }
    return true;
  });
  return NextResponse.json({ meals });
}

function stringField(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}
