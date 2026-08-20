import { NextRequest, NextResponse } from "next/server";
import type { UserGoals } from "@/lib/nutrition/schema";
import { updateUser } from "@/lib/users";

type UserRouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: UserRouteContext) {
  const { id } = await context.params;
  const body = (await request.json()) as {
    goals?: UserGoals;
    reminderHoursWithoutLog?: number;
  };
  const user = updateUser(id, {
    goals: body.goals,
    reminderHoursWithoutLog: body.reminderHoursWithoutLog,
  });
  if (!user) {
    return NextResponse.json({ error: "user not found" }, { status: 404 });
  }
  return NextResponse.json({ user });
}
