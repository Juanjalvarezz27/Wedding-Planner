"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { inferTableType, initialGuests } from "../data/initialGuests";
import type {
  CreateGuestInput,
  Guest,
  SyncStatus,
  UpdateGuestInput,
} from "../types/guest";

const CACHE_KEY = "wedding_guests_cache_v2";
const QUEUE_KEY = "wedding_pending_ops_v1";

type PendingOp =
  | {
      id: string;
      kind: "checkin";
      guestId: string;
      checked_in: boolean;
      checked_in_at: string | null;
    }
  | {
      id: string;
      kind: "table_checkin";
      table_number: number;
      checked_in: boolean;
    };

function readCache(): Guest[] {
  if (typeof window === "undefined") return initialGuests;
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return initialGuests;
    const parsed = JSON.parse(raw) as Guest[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : initialGuests;
  } catch {
    return initialGuests;
  }
}

function writeCache(guests: Guest[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(guests));
  } catch {
    // Ignora errores de cuota en modo privado.
  }
}

function readQueue(): PendingOp[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PendingOp[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeQueue(queue: PendingOp[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // Ignora errores de cuota en modo privado.
  }
}

export function useGuestSync() {
  const [guests, setGuests] = useState<Guest[]>(initialGuests);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("syncing");
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [storageMode, setStorageMode] = useState<"postgres" | "memory" | null>(
    null
  );
  const [hydrated, setHydrated] = useState(false);

  const isFlushingRef = useRef(false);
  const inFlightMutationsRef = useRef(0);

  // Hidrata desde caché local tras el montaje sin disparar setState síncrono en el efecto.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setGuests(readCache());
      setPendingCount(readQueue().length);
      setHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const updateGuestsState = useCallback(
    (updater: (prev: Guest[]) => Guest[]) => {
      setGuests((prev) => {
        const next = updater(prev);
        writeCache(next);
        return next;
      });
    },
    []
  );

  const enqueueOp = useCallback((op: PendingOp) => {
    const current = readQueue();
    const filtered =
      op.kind === "checkin"
        ? current.filter(
            (item) => !(item.kind === "checkin" && item.guestId === op.guestId)
          )
        : current.filter(
            (item) =>
              !(
                item.kind === "table_checkin" &&
                item.table_number === op.table_number
              )
          );
    const next = [...filtered, op];
    writeQueue(next);
    setPendingCount(next.length);
  }, []);

  const flushQueue = useCallback(async (): Promise<boolean> => {
    if (isFlushingRef.current) return true;
    const queue = readQueue();
    if (queue.length === 0) return true;

    isFlushingRef.current = true;
    try {
      const remaining: PendingOp[] = [];
      let networkFailed = false;

      for (const op of queue) {
        if (networkFailed) {
          remaining.push(op);
          continue;
        }
        try {
          if (op.kind === "checkin") {
            const res = await fetch(`/api/guests/${encodeURIComponent(op.guestId)}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                checked_in: op.checked_in,
                checked_in_at: op.checked_in_at,
              }),
            });
            if (!res.ok && res.status >= 500) {
              networkFailed = true;
              remaining.push(op);
            }
          } else {
            const res = await fetch("/api/guests/table-checkin", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                table_number: op.table_number,
                checked_in: op.checked_in,
              }),
            });
            if (!res.ok && res.status >= 500) {
              networkFailed = true;
              remaining.push(op);
            }
          }
        } catch {
          networkFailed = true;
          remaining.push(op);
        }
      }

      writeQueue(remaining);
      setPendingCount(remaining.length);
      return !networkFailed;
    } finally {
      isFlushingRef.current = false;
    }
  }, []);

  const fetchGuests = useCallback(async () => {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setSyncStatus("offline");
      return;
    }

    // Evita pisar el estado optimista mientras hay una mutación activa.
    if (inFlightMutationsRef.current > 0) return;

    const flushed = await flushQueue();
    if (!flushed) {
      setSyncStatus("offline");
      return;
    }

    try {
      const res = await fetch("/api/guests", { cache: "no-store" });
      if (!res.ok) throw new Error("Sync failed");
      const data = (await res.json()) as {
        guests: Guest[];
        storageMode: "postgres" | "memory";
      };
      if (inFlightMutationsRef.current === 0 && Array.isArray(data.guests)) {
        setGuests(data.guests);
        writeCache(data.guests);
        setStorageMode(data.storageMode);
      }
      setSyncStatus("live");
    } catch {
      setSyncStatus("offline");
    }
  }, [flushQueue]);

  // Suscripción en tiempo real (SSE) + respaldo por polling inteligente.
  useEffect(() => {
    if (!hydrated) return;

    const initialFetchTimer = window.setTimeout(() => {
      void fetchGuests();
    }, 0);

    let eventSource: EventSource | null = null;
    const connectSse = () => {
      if (typeof window === "undefined" || !("EventSource" in window)) return;
      eventSource = new EventSource("/api/guests/stream");
      eventSource.addEventListener("guests:updated", () => {
        void fetchGuests();
      });
      eventSource.onopen = () => {
        setSyncStatus("live");
      };
      eventSource.onerror = () => {
        if (!navigator.onLine) {
          setSyncStatus("offline");
        }
      };
    };

    connectSse();

    const pollInterval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void fetchGuests();
      }
    }, 5000);

    const handleOnline = () => {
      setSyncStatus("syncing");
      void fetchGuests();
    };

    const handleOffline = () => {
      setSyncStatus("offline");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.clearTimeout(initialFetchTimer);
      window.clearInterval(pollInterval);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      eventSource?.close();
    };
  }, [hydrated, fetchGuests]);

  const toggleCheckIn = useCallback(
    async (guestId: string, forceValue?: boolean) => {
      let targetState = false;
      let targetTime: string | null = null;

      updateGuestsState((prev) =>
        prev.map((guest) => {
          if (guest.id !== guestId) return guest;
          targetState =
            forceValue !== undefined ? forceValue : !guest.checked_in;
          targetTime = targetState ? new Date().toISOString() : null;
          return {
            ...guest,
            checked_in: targetState,
            checked_in_at: targetTime,
          };
        })
      );

      if (typeof navigator !== "undefined" && !navigator.onLine) {
        enqueueOp({
          id: `${Date.now()}-${guestId}`,
          kind: "checkin",
          guestId,
          checked_in: targetState,
          checked_in_at: targetTime,
        });
        setSyncStatus("offline");
        return;
      }

      inFlightMutationsRef.current += 1;
      try {
        const res = await fetch(`/api/guests/${encodeURIComponent(guestId)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            checked_in: targetState,
            checked_in_at: targetTime,
          }),
        });

        if (!res.ok) throw new Error("PATCH failed");
        const data = (await res.json()) as {
          guest: Guest;
          storageMode: "postgres" | "memory";
        };
        setStorageMode(data.storageMode);
        setSyncStatus("live");
        updateGuestsState((prev) =>
          prev.map((g) => (g.id === guestId ? data.guest : g))
        );
      } catch {
        enqueueOp({
          id: `${Date.now()}-${guestId}`,
          kind: "checkin",
          guestId,
          checked_in: targetState,
          checked_in_at: targetTime,
        });
        setSyncStatus("offline");
      } finally {
        inFlightMutationsRef.current = Math.max(
          0,
          inFlightMutationsRef.current - 1
        );
      }
    },
    [enqueueOp, updateGuestsState]
  );

  const checkInEntireTable = useCallback(
    async (tableNumber: number, checkedIn = true) => {
      const nowIso = checkedIn ? new Date().toISOString() : null;

      updateGuestsState((prev) =>
        prev.map((guest) =>
          guest.table_number === tableNumber
            ? {
                ...guest,
                checked_in: checkedIn,
                checked_in_at:
                  checkedIn && guest.checked_in
                    ? (guest.checked_in_at ?? nowIso)
                    : nowIso,
              }
            : guest
        )
      );

      if (typeof navigator !== "undefined" && !navigator.onLine) {
        enqueueOp({
          id: `${Date.now()}-table-${tableNumber}`,
          kind: "table_checkin",
          table_number: tableNumber,
          checked_in: checkedIn,
        });
        setSyncStatus("offline");
        return;
      }

      inFlightMutationsRef.current += 1;
      try {
        const res = await fetch("/api/guests/table-checkin", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            table_number: tableNumber,
            checked_in: checkedIn,
          }),
        });
        if (!res.ok) throw new Error("Table check-in failed");
        const data = (await res.json()) as {
          guests: Guest[];
          storageMode: "postgres" | "memory";
        };
        setStorageMode(data.storageMode);
        setSyncStatus("live");
        setGuests(data.guests);
        writeCache(data.guests);
      } catch {
        enqueueOp({
          id: `${Date.now()}-table-${tableNumber}`,
          kind: "table_checkin",
          table_number: tableNumber,
          checked_in: checkedIn,
        });
        setSyncStatus("offline");
      } finally {
        inFlightMutationsRef.current = Math.max(
          0,
          inFlightMutationsRef.current - 1
        );
      }
    },
    [enqueueOp, updateGuestsState]
  );

  const addGuest = useCallback(
    async (input: CreateGuestInput): Promise<{ ok: boolean; error?: string }> => {
      const tempId = `temp-${Date.now()}`;
      const optimistic: Guest = {
        id: tempId,
        full_name: input.full_name.trim(),
        table_number: input.table_number,
        table_type: input.table_type ?? inferTableType(input.table_number),
        group_name: input.group_name?.trim() || null,
        checked_in: false,
        checked_in_at: null,
      };

      updateGuestsState((prev) => [...prev, optimistic]);
      inFlightMutationsRef.current += 1;

      try {
        const res = await fetch("/api/guests", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const data = (await res.json()) as {
          guest?: Guest;
          error?: string;
          storageMode?: "postgres" | "memory";
        };

        if (!res.ok || !data.guest) {
          updateGuestsState((prev) => prev.filter((g) => g.id !== tempId));
          return { ok: false, error: data.error ?? "No se pudo agregar el invitado." };
        }

        if (data.storageMode) setStorageMode(data.storageMode);
        setSyncStatus("live");
        updateGuestsState((prev) =>
          prev.map((g) => (g.id === tempId ? data.guest! : g))
        );
        return { ok: true };
      } catch {
        setSyncStatus("offline");
        return {
          ok: false,
          error: "Sin conexión al servidor. Intenta de nuevo al recuperar señal.",
        };
      } finally {
        inFlightMutationsRef.current = Math.max(
          0,
          inFlightMutationsRef.current - 1
        );
      }
    },
    [updateGuestsState]
  );

  const editGuest = useCallback(
    async (
      id: string,
      input: UpdateGuestInput
    ): Promise<{ ok: boolean; error?: string }> => {
      let snapshot: Guest | undefined;

      updateGuestsState((prev) =>
        prev.map((g) => {
          if (g.id !== id) return g;
          snapshot = g;
          const nextTable = input.table_number ?? g.table_number;
          return {
            ...g,
            full_name:
              input.full_name !== undefined
                ? input.full_name.trim()
                : g.full_name,
            table_number: nextTable,
            table_type:
              input.table_type ??
              (input.table_number !== undefined
                ? inferTableType(nextTable)
                : g.table_type),
            group_name:
              input.group_name !== undefined
                ? input.group_name?.trim() || null
                : g.group_name,
          };
        })
      );

      inFlightMutationsRef.current += 1;
      try {
        const res = await fetch(`/api/guests/${encodeURIComponent(id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });
        const data = (await res.json()) as {
          guest?: Guest;
          error?: string;
          storageMode?: "postgres" | "memory";
        };
        if (!res.ok || !data.guest) {
          if (snapshot) {
            updateGuestsState((prev) =>
              prev.map((g) => (g.id === id ? snapshot! : g))
            );
          }
          return { ok: false, error: data.error ?? "No se pudo actualizar." };
        }
        if (data.storageMode) setStorageMode(data.storageMode);
        setSyncStatus("live");
        updateGuestsState((prev) =>
          prev.map((g) => (g.id === id ? data.guest! : g))
        );
        return { ok: true };
      } catch {
        if (snapshot) {
          updateGuestsState((prev) =>
            prev.map((g) => (g.id === id ? snapshot! : g))
          );
        }
        setSyncStatus("offline");
        return { ok: false, error: "Sin conexión al servidor." };
      } finally {
        inFlightMutationsRef.current = Math.max(
          0,
          inFlightMutationsRef.current - 1
        );
      }
    },
    [updateGuestsState]
  );

  const bulkImport = useCallback(
    async (
      rows: CreateGuestInput[],
      mode: "append" | "replace",
      pin: string
    ): Promise<{ ok: boolean; imported?: number; error?: string }> => {
      inFlightMutationsRef.current += 1;
      try {
        const res = await fetch("/api/guests/bulk", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-admin-pin": pin,
          },
          body: JSON.stringify({ rows, mode }),
        });
        const data = (await res.json()) as {
          guests?: Guest[];
          imported?: number;
          error?: string;
          storageMode?: "postgres" | "memory";
        };
        if (!res.ok || !data.guests) {
          return {
            ok: false,
            error: data.error ?? "No se pudo importar la lista.",
          };
        }
        if (data.storageMode) setStorageMode(data.storageMode);
        setSyncStatus("live");
        setGuests(data.guests);
        writeCache(data.guests);
        return { ok: true, imported: data.imported ?? rows.length };
      } catch {
        setSyncStatus("offline");
        return { ok: false, error: "Sin conexión al servidor." };
      } finally {
        inFlightMutationsRef.current = Math.max(
          0,
          inFlightMutationsRef.current - 1
        );
      }
    },
    []
  );

  const removeGuest = useCallback(
    async (id: string): Promise<{ ok: boolean; error?: string }> => {
      let removed: Guest | undefined;
      updateGuestsState((prev) => {
        removed = prev.find((g) => g.id === id);
        return prev.filter((g) => g.id !== id);
      });

      inFlightMutationsRef.current += 1;
      try {
        const res = await fetch(`/api/guests/${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
        if (!res.ok) {
          if (removed) updateGuestsState((prev) => [...prev, removed!]);
          return { ok: false, error: "No se pudo quitar el invitado." };
        }
        setSyncStatus("live");
        return { ok: true };
      } catch {
        if (removed) updateGuestsState((prev) => [...prev, removed!]);
        setSyncStatus("offline");
        return { ok: false, error: "Sin conexión al servidor." };
      } finally {
        inFlightMutationsRef.current = Math.max(
          0,
          inFlightMutationsRef.current - 1
        );
      }
    },
    [updateGuestsState]
  );

  return {
    guests,
    syncStatus,
    pendingCount,
    storageMode,
    toggleCheckIn,
    checkInEntireTable,
    addGuest,
    editGuest,
    removeGuest,
    bulkImport,
    refresh: fetchGuests,
  };
}
