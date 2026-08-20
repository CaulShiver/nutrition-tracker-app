"use client";

import { useState } from "react";
import { DEFAULT_ACTIVE_USER_ID, setActiveUserId } from "@/lib/client/active-user";

interface ClientOption {
  id: string;
  displayName: string;
}

const FALLBACK_CLIENTS: ClientOption[] = [
  { id: "demo-client", displayName: "Alex Chen" },
  { id: "demo-client-b", displayName: "Jordan Blake" },
];

export function UserSwitcher() {
  const [userId, setUserId] = useState(DEFAULT_ACTIVE_USER_ID);
  const [options, setOptions] = useState<ClientOption[]>(FALLBACK_CLIENTS);

  async function loadClients() {
    try {
      const response = await fetch("/api/users?role=client");
      if (!response.ok) {
        return;
      }
      const payload = (await response.json()) as {
        users?: Array<{ id?: string; displayName?: string; name?: string }>;
      };
      const remote = (payload.users ?? [])
        .map((user) => {
          const id = user.id?.trim();
          const displayName = (user.displayName ?? user.name)?.trim();
          if (!id || !displayName) {
            return null;
          }
          return { id, displayName };
        })
        .filter((user): user is ClientOption => user !== null);
      setOptions(mergeClients(remote));
    } catch {
      setOptions(FALLBACK_CLIENTS);
    }
  }

  function handleChange(nextId: string) {
    setUserId(nextId);
    setActiveUserId(nextId);
  }

  const visibleOptions = options.some((option) => option.id === userId)
    ? options
    : [{ id: userId, displayName: userId }, ...options];

  return (
    <label className="flex items-center gap-2 text-sm text-muted">
      <span className="hidden sm:inline">Logging as</span>
      <select
        value={userId}
        onFocus={() => void loadClients()}
        onChange={(event) => handleChange(event.target.value)}
        className="rounded-full border border-line bg-card px-3 py-1.5 text-ink"
      >
        {visibleOptions.map((option) => (
          <option key={option.id} value={option.id}>
            {option.displayName}
          </option>
        ))}
      </select>
    </label>
  );
}

function mergeClients(remote: ClientOption[]): ClientOption[] {
  const byId = new Map<string, ClientOption>();
  for (const client of FALLBACK_CLIENTS) {
    byId.set(client.id, client);
  }
  for (const client of remote) {
    byId.set(client.id, client);
  }
  return [...byId.values()];
}
