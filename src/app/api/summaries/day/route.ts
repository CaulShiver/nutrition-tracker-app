import { NextRequest, NextResponse } from "next/server";
import { summarizeDay } from "@/lib/nutrition/summaries";
import { getStore } from "@/lib/store";
import { DEMO_CLIENT, DEMO_CLIENT_ID, getUser } from "@/lib/users";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const userId = searchParams.get("userId") ?? DEMO_CLIENT_ID;
  const date = searchParams.get("date") ?? new Date().toISOString().slice(0, 10);
  const goals = getUser(userId)?.goals ?? DEMO_CLIENT.goals;
  const summary = summarizeDay(getStore().meals.filter((meal) => meal.userId === userId), date, goals);
  return NextResponse.json({ summary });
}
