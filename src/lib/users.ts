import type { UserProfile } from "./nutrition/schema";

export const DEMO_CLIENT_ID = "demo-client";

export const DEMO_CLIENT: UserProfile = {
  id: DEMO_CLIENT_ID,
  displayName: "Alex Chen",
  role: "client",
  goals: {
    calories: 2200,
    proteinG: 135,
    carbsG: 220,
    fatG: 70,
    fiberG: 30,
  },
  reminderHoursWithoutLog: 5,
};

export const DEMO_COACH: UserProfile = {
  id: "demo-coach",
  displayName: "Coach",
  role: "coach",
  goals: DEMO_CLIENT.goals,
  reminderHoursWithoutLog: 5,
};

export function getUser(userId: string): UserProfile | undefined {
  if (userId === DEMO_CLIENT.id) {
    return DEMO_CLIENT;
  }
  if (userId === DEMO_COACH.id) {
    return DEMO_COACH;
  }
  return undefined;
}
