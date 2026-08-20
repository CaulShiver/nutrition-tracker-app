import { createStore, type NutritionStore } from "./nutrition/pipeline";

const globalForStore = globalThis as typeof globalThis & {
  nutritionStore?: NutritionStore;
};

export function getStore(): NutritionStore {
  if (!globalForStore.nutritionStore) {
    globalForStore.nutritionStore = createStore();
  }
  return globalForStore.nutritionStore;
}

export function resetStore(): NutritionStore {
  globalForStore.nutritionStore = createStore();
  return globalForStore.nutritionStore;
}
