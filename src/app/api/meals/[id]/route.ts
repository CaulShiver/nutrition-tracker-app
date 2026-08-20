import { NextRequest, NextResponse } from "next/server";
import { correctMeal, deleteMeal } from "@/lib/nutrition/pipeline";
import { getStore, persistStore } from "@/lib/store";

type MealRouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: MealRouteContext) {
  const { id } = await context.params;
  const body = (await request.json()) as {
    itemIndex?: number;
    quantity?: number;
    unit?: string;
    name?: string;
    nutrients?: Record<string, number>;
  };
  if (body.itemIndex === undefined) {
    return NextResponse.json({ error: "itemIndex is required" }, { status: 400 });
  }
  const meal = correctMeal(getStore(), id, {
    itemIndex: body.itemIndex,
    quantity: body.quantity,
    unit: body.unit,
    name: body.name,
    nutrients: body.nutrients,
  });
  if (!meal) {
    return NextResponse.json({ error: "meal not found" }, { status: 404 });
  }
  persistStore();
  return NextResponse.json({ meal });
}

export async function DELETE(_request: NextRequest, context: MealRouteContext) {
  const { id } = await context.params;
  const meal = deleteMeal(getStore(), id);
  if (!meal) {
    return NextResponse.json({ error: "meal not found" }, { status: 404 });
  }
  persistStore();
  return NextResponse.json({ meal });
}
