import { NextRequest, NextResponse } from "next/server";
import { utcDaysAgo } from "@/lib/dates";
import { goalAdjustments } from "@/lib/nutrition/adjustments";
import { summarizeWeek } from "@/lib/nutrition/summaries";
import { getStore } from "@/lib/store";
import { DEMO_CLIENT, DEMO_CLIENT_ID, getUser } from "@/lib/users";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const userId = searchParams.get("userId") ?? DEMO_CLIENT_ID;
  const from = searchParams.get("from") ?? utcDaysAgo(6);
  const goals = getUser(userId)?.goals ?? DEMO_CLIENT.goals;
  const summary = summarizeWeek(
    getStore().meals.filter((meal) => meal.userId === userId),
    from,
    goals,
  );
  return NextResponse.json({
    summary,
    adjustments: goalAdjustments(summary, goals),
  });
}
