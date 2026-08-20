import {
  fileIoEnabled,
  isVitest,
  loadUsers,
  saveUsers,
} from "./db/persist";
import { assertNever, type UserGoals, type UserProfile } from "./nutrition/schema";

export const DEMO_CLIENT_ID = "demo-client";
export const DEMO_CLIENT_B_ID = "demo-client-b";
export const DEMO_COACH_ID = "demo-coach";

const DEFAULT_CLIENT_GOALS: UserGoals = {
  calories: 2200,
  proteinG: 135,
  carbsG: 220,
  fatG: 70,
  fiberG: 30,
};

const DEFAULT_CLIENT_B_GOALS: UserGoals = {
  calories: 1800,
  proteinG: 110,
  carbsG: 180,
  fatG: 55,
  fiberG: 28,
};

function cloneGoals(goals: UserGoals): UserGoals {
  return { ...goals };
}

function cloneProfile(profile: UserProfile): UserProfile {
  return {
    ...profile,
    goals: cloneGoals(profile.goals),
  };
}

export const DEMO_CLIENT: UserProfile = {
  id: DEMO_CLIENT_ID,
  displayName: "Alex Chen",
  role: "client",
  coachId: DEMO_COACH_ID,
  goals: cloneGoals(DEFAULT_CLIENT_GOALS),
  reminderHoursWithoutLog: 5,
};

export const DEMO_CLIENT_B: UserProfile = {
  id: DEMO_CLIENT_B_ID,
  displayName: "Jordan Blake",
  role: "client",
  coachId: DEMO_COACH_ID,
  goals: cloneGoals(DEFAULT_CLIENT_B_GOALS),
  reminderHoursWithoutLog: 5,
};

export const DEMO_COACH: UserProfile = {
  id: DEMO_COACH_ID,
  displayName: "Coach",
  role: "coach",
  goals: cloneGoals(DEFAULT_CLIENT_GOALS),
  reminderHoursWithoutLog: 5,
};

const DEFAULT_PROFILES: UserProfile[] = [DEMO_CLIENT, DEMO_CLIENT_B, DEMO_COACH];

const liveUsers = new Map<string, UserProfile>(
  DEFAULT_PROFILES.map((profile) => [profile.id, cloneProfile(profile)]),
);

let hydrated = false;

function persistUsers(): void {
  saveUsers(Array.from(liveUsers.values()).map(cloneProfile));
}

function applySaved(record: UserProfile): void {
  const existing = liveUsers.get(record.id);
  if (!existing) {
    liveUsers.set(record.id, cloneProfile(record));
    return;
  }
  existing.displayName = record.displayName ?? existing.displayName;
  existing.role = record.role ?? existing.role;
  existing.coachId = record.coachId ?? existing.coachId;
  existing.goals = { ...existing.goals, ...record.goals };
  existing.reminderHoursWithoutLog =
    record.reminderHoursWithoutLog ?? existing.reminderHoursWithoutLog;
}

function ensureUsers(): void {
  if (hydrated) {
    return;
  }
  hydrated = true;
  const saved = loadUsers();
  if (saved) {
    for (const record of saved) {
      applySaved(record);
    }
    return;
  }
  if (fileIoEnabled() && !isVitest()) {
    persistUsers();
  }
}

export function isUserRole(value: string): value is UserProfile["role"] {
  return value === "client" || value === "coach";
}

export function listUsers(): UserProfile[] {
  ensureUsers();
  return Array.from(liveUsers.values());
}

export function listClients(): UserProfile[] {
  return listUsersByRole("client");
}

export function listUsersByRole(role: UserProfile["role"]): UserProfile[] {
  switch (role) {
    case "client":
      return listUsers().filter((user) => user.role === "client");
    case "coach":
      return listUsers().filter((user) => user.role === "coach");
    default:
      return assertNever(role, "user role");
  }
}

export function getUser(userId: string): UserProfile | undefined {
  ensureUsers();
  return liveUsers.get(userId);
}

export function updateUserGoals(
  userId: string,
  goals: Partial<UserGoals>,
): UserProfile | undefined {
  return updateUser(userId, { goals });
}

export function updateUser(
  userId: string,
  patch: {
    goals?: Partial<UserGoals>;
    reminderHoursWithoutLog?: number;
  },
): UserProfile | undefined {
  const user = getUser(userId);
  if (!user) {
    return undefined;
  }
  if (patch.goals) {
    user.goals = { ...user.goals, ...patch.goals };
  }
  if (patch.reminderHoursWithoutLog !== undefined) {
    user.reminderHoursWithoutLog = patch.reminderHoursWithoutLog;
  }
  persistUsers();
  return user;
}

export function resetUsers(): void {
  liveUsers.clear();
  for (const profile of DEFAULT_PROFILES) {
    liveUsers.set(profile.id, cloneProfile(profile));
  }
  hydrated = true;
  persistUsers();
}

export function unloadUsers(): void {
  liveUsers.clear();
  for (const profile of DEFAULT_PROFILES) {
    liveUsers.set(profile.id, cloneProfile(profile));
  }
  hydrated = false;
}
