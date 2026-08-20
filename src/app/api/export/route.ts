import { NextRequest, NextResponse } from "next/server";
import { mealsToCsv, reportToCsv } from "@/lib/nutrition/export";
import { toCoachReport } from "@/lib/nutrition/reports";
import { getStore } from "@/lib/store";
import { DEMO_CLIENT_ID } from "@/lib/users";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const userId = searchParams.get("userId") ?? DEMO_CLIENT_ID;
  const from = searchParams.get("from") ?? "1970-01-01";
  const to = searchParams.get("to") ?? "9999-12-31";
  const format = searchParams.get("format") ?? "json";
  const meals = getStore().meals.filter(
    (meal) =>
      meal.userId === userId &&
      !meal.deletedAt &&
      meal.loggedAt.slice(0, 10) >= from &&
      meal.loggedAt.slice(0, 10) <= to,
  );

  if (format === "csv") {
    const csv = mealsToCsv(meals);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="nutrition-${userId}.csv"`,
      },
    });
  }

  if (format === "coach-csv") {
    const report = toCoachReport(meals, { userId, from, to });
    return new NextResponse(reportToCsv(report), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="coach-report-${userId}.csv"`,
      },
    });
  }

  return NextResponse.json({ meals });
}
