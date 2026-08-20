import { NextRequest, NextResponse } from "next/server";
import { summarizeWeek } from "@/lib/nutrition/summaries";
import { getStore } from "@/lib/store";
import { DEMO_CLIENT, DEMO_CLIENT_ID } from "@/lib/users";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const userId = searchParams.get("userId") ?? DEMO_CLIENT_ID;
  const from =
    searchParams.get("from") ??
    new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const summary = summarizeWeek(
    getStore().meals.filter((meal) => meal.userId === userId),
    from,
    DEMO_CLIENT.goals,
  );
  return NextResponse.json({ summary });
}
