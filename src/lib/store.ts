import {
  fileIoEnabled,
  isVitest,
  loadNutritionStore,
  saveNutritionStore,
} from "./db/persist";
import { createStore, type NutritionStore } from "./nutrition/pipeline";
import { seedDemoMeals } from "./seed";

const globalForStore = globalThis as typeof globalThis & {
  nutritionStore?: NutritionStore;
};

export function getStore(): NutritionStore {
  if (!globalForStore.nutritionStore) {
    const loaded = loadNutritionStore();
    if (loaded) {
      globalForStore.nutritionStore = loaded;
    } else {
      globalForStore.nutritionStore = createStore();
      if (fileIoEnabled() && !isVitest()) {
        seedDemoMeals(globalForStore.nutritionStore);
        saveNutritionStore(globalForStore.nutritionStore);
      }
    }
  }
  return globalForStore.nutritionStore;
}

export function persistStore(): void {
  saveNutritionStore(getStore());
}

export function resetStore(): NutritionStore {
  globalForStore.nutritionStore = createStore();
  if (fileIoEnabled()) {
    saveNutritionStore(globalForStore.nutritionStore);
  }
  return globalForStore.nutritionStore;
}

export function unloadStore(): void {
  globalForStore.nutritionStore = undefined;
}
