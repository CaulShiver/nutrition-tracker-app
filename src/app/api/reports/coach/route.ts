import { NextRequest, NextResponse } from "next/server";
import { assertReportPrivacy, toCoachReport } from "@/lib/nutrition/reports";
import { getStore } from "@/lib/store";
import { DEMO_CLIENT_ID } from "@/lib/users";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const userId = searchParams.get("userId") ?? DEMO_CLIENT_ID;
  const from = searchParams.get("from") ?? "1970-01-01";
  const to = searchParams.get("to") ?? "9999-12-31";
  const meals = getStore().meals.filter((meal) => meal.userId === userId);
  const report = toCoachReport(meals, { userId, from, to });
  assertReportPrivacy(report);
  return NextResponse.json({ report });
}
