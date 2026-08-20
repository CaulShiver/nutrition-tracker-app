import fs from "node:fs";
import path from "node:path";
import type { NutritionStore } from "../nutrition/pipeline";
import type { UserProfile } from "../nutrition/schema";

const DATA_DIR = path.join(process.cwd(), "data");
const DEFAULT_STORE_PATH = path.join(DATA_DIR, "nutrition-store.json");
const DEFAULT_USERS_PATH = path.join(DATA_DIR, "users.json");

let persistOverride: boolean | undefined;
let storePathOverride: string | undefined;
let usersPathOverride: string | undefined;

export function isVitest(): boolean {
  return process.env.VITEST === "true" || process.env.VITEST === "1";
}

export function fileIoEnabled(): boolean {
  if (persistOverride !== undefined) {
    return persistOverride;
  }
  return !isVitest();
}

export function enableFilePersistForTests(options: {
  storePath: string;
  usersPath: string;
}): void {
  persistOverride = true;
  storePathOverride = options.storePath;
  usersPathOverride = options.usersPath;
}

export function disableFilePersistForTests(): void {
  persistOverride = undefined;
  storePathOverride = undefined;
  usersPathOverride = undefined;
}

export function storeFilePath(): string {
  return storePathOverride ?? DEFAULT_STORE_PATH;
}

export function usersFilePath(): string {
  return usersPathOverride ?? DEFAULT_USERS_PATH;
}

function ensureParentDir(filePath: string): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(/* turbopackIgnore: true */ dir)) {
    fs.mkdirSync(/* turbopackIgnore: true */ dir, { recursive: true });
  }
}

export function loadNutritionStore(): NutritionStore | undefined {
  if (!fileIoEnabled()) {
    return undefined;
  }
  const file = storeFilePath();
  if (!fs.existsSync(/* turbopackIgnore: true */ file)) {
    return undefined;
  }
  const parsed = JSON.parse(
    fs.readFileSync(/* turbopackIgnore: true */ file, "utf8"),
  ) as Partial<NutritionStore>;
  return {
    meals: parsed.meals ?? [],
    personalization: parsed.personalization ?? [],
  };
}

export function saveNutritionStore(store: NutritionStore): void {
  if (!fileIoEnabled()) {
    return;
  }
  const file = storeFilePath();
  ensureParentDir(file);
  fs.writeFileSync(/* turbopackIgnore: true */ file, `${JSON.stringify(store, null, 2)}\n`, "utf8");
}

export function loadUsers(): UserProfile[] | undefined {
  if (!fileIoEnabled()) {
    return undefined;
  }
  const file = usersFilePath();
  if (!fs.existsSync(/* turbopackIgnore: true */ file)) {
    return undefined;
  }
  const parsed = JSON.parse(
    fs.readFileSync(/* turbopackIgnore: true */ file, "utf8"),
  ) as UserProfile[];
  return Array.isArray(parsed) ? parsed : undefined;
}

export function saveUsers(users: UserProfile[]): void {
  if (!fileIoEnabled()) {
    return;
  }
  const file = usersFilePath();
  ensureParentDir(file);
  fs.writeFileSync(/* turbopackIgnore: true */ file, `${JSON.stringify(users, null, 2)}\n`, "utf8");
}
