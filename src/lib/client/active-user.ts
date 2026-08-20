const STORAGE_KEY = "nourish-active-user";
const CHANGE_EVENT = "nourish-active-user";

export const DEFAULT_ACTIVE_USER_ID = "demo-client";

export function getActiveUserId(): string {
  if (typeof window === "undefined") {
    return DEFAULT_ACTIVE_USER_ID;
  }
  try {
    return localStorage.getItem(STORAGE_KEY) ?? DEFAULT_ACTIVE_USER_ID;
  } catch {
    return DEFAULT_ACTIVE_USER_ID;
  }
}

export function setActiveUserId(userId: string): void {
  if (typeof window === "undefined") {
    return;
  }
  localStorage.setItem(STORAGE_KEY, userId);
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: userId }));
}

export function subscribeActiveUser(onChange: (userId: string) => void): () => void {
  if (typeof window === "undefined") {
    return () => undefined;
  }
  const listener = (event: Event) => {
    const custom = event as CustomEvent<string>;
    if (typeof custom.detail === "string" && custom.detail.length > 0) {
      onChange(custom.detail);
    }
  };
  window.addEventListener(CHANGE_EVENT, listener);
  return () => window.removeEventListener(CHANGE_EVENT, listener);
}
