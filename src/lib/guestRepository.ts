import { inferTableType, initialGuests } from "../data/initialGuests";
import type {
  CreateGuestInput,
  Guest,
  TableType,
  UpdateGuestInput,
} from "../types/guest";
import { prisma } from "./prisma";
import { broadcastGuestUpdate } from "./realtimeBus";

export type StorageMode = "postgres" | "memory";

interface MemoryStore {
  guests: Guest[];
}

const globalForMemory = globalThis as unknown as {
  weddingMemoryStore: MemoryStore | undefined;
};

// Respaldo en memoria si PostgreSQL no está accesible temporalmente.
function getMemoryStore(): MemoryStore {
  if (!globalForMemory.weddingMemoryStore) {
    globalForMemory.weddingMemoryStore = {
      guests: initialGuests.map((guest) => ({ ...guest })),
    };
  }
  return globalForMemory.weddingMemoryStore;
}

function normalizeTableType(value: string, tableNumber: number): TableType {
  if (value === "Mesón" || value === "Mesa") {
    return value;
  }
  return inferTableType(tableNumber);
}

function mapPrismaGuest(row: {
  id: string;
  full_name: string;
  table_number: number;
  table_type: string;
  group_name: string | null;
  checked_in: boolean;
  checked_in_at: Date | null;
}): Guest {
  return {
    id: row.id,
    full_name: row.full_name,
    table_number: row.table_number,
    table_type: normalizeTableType(row.table_type, row.table_number),
    group_name: row.group_name,
    checked_in: row.checked_in,
    checked_in_at: row.checked_in_at ? row.checked_in_at.toISOString() : null,
  };
}

function sortGuests(guests: Guest[]): Guest[] {
  return [...guests].sort((a, b) => {
    if (a.table_number !== b.table_number) {
      return a.table_number - b.table_number;
    }
    return a.full_name.localeCompare(b.full_name, "es");
  });
}

export async function listGuests(): Promise<{
  guests: Guest[];
  storageMode: StorageMode;
}> {
  try {
    const count = await prisma.guest.count();

    if (count === 0) {
      await prisma.guest.createMany({
        data: initialGuests.map((guest) => ({
          id: guest.id,
          full_name: guest.full_name,
          table_number: guest.table_number,
          table_type: guest.table_type,
          group_name: guest.group_name,
          checked_in: guest.checked_in,
          checked_in_at: guest.checked_in_at
            ? new Date(guest.checked_in_at)
            : null,
        })),
        skipDuplicates: true,
      });
    }

    const rows = await prisma.guest.findMany({
      orderBy: [{ table_number: "asc" }, { full_name: "asc" }],
    });

    return {
      guests: rows.map(mapPrismaGuest),
      storageMode: "postgres",
    };
  } catch {
    return {
      guests: sortGuests(getMemoryStore().guests),
      storageMode: "memory",
    };
  }
}

export async function createGuest(input: CreateGuestInput): Promise<{
  guest: Guest;
  storageMode: StorageMode;
}> {
  const tableType = input.table_type ?? inferTableType(input.table_number);
  const groupName = input.group_name?.trim() || null;
  const fullName = input.full_name.trim();

  try {
    const created = await prisma.guest.create({
      data: {
        full_name: fullName,
        table_number: input.table_number,
        table_type: tableType,
        group_name: groupName,
        checked_in: false,
        checked_in_at: null,
      },
    });

    broadcastGuestUpdate();
    return { guest: mapPrismaGuest(created), storageMode: "postgres" };
  } catch {
    const store = getMemoryStore();
    const guest: Guest = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      full_name: fullName,
      table_number: input.table_number,
      table_type: tableType,
      group_name: groupName,
      checked_in: false,
      checked_in_at: null,
    };
    store.guests.push(guest);
    broadcastGuestUpdate();
    return { guest, storageMode: "memory" };
  }
}

export async function updateGuest(
  id: string,
  input: UpdateGuestInput
): Promise<{ guest: Guest | null; storageMode: StorageMode }> {
  const nextCheckedInAt =
    input.checked_in === undefined
      ? undefined
      : input.checked_in
        ? input.checked_in_at
          ? new Date(input.checked_in_at)
          : new Date()
        : null;

  try {
    const updated = await prisma.guest.update({
      where: { id },
      data: {
        ...(input.full_name !== undefined
          ? { full_name: input.full_name.trim() }
          : {}),
        ...(input.table_number !== undefined
          ? {
              table_number: input.table_number,
              table_type:
                input.table_type ?? inferTableType(input.table_number),
            }
          : input.table_type !== undefined
            ? { table_type: input.table_type }
            : {}),
        ...(input.group_name !== undefined
          ? { group_name: input.group_name?.trim() || null }
          : {}),
        ...(input.checked_in !== undefined
          ? {
              checked_in: input.checked_in,
              checked_in_at: nextCheckedInAt,
            }
          : {}),
      },
    });

    broadcastGuestUpdate();
    return { guest: mapPrismaGuest(updated), storageMode: "postgres" };
  } catch (error) {
    // Si Prisma respondió con registro inexistente, no caer al respaldo en memoria.
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2025"
    ) {
      return { guest: null, storageMode: "postgres" };
    }

    const store = getMemoryStore();
    const index = store.guests.findIndex((g) => g.id === id);
    if (index === -1) {
      return { guest: null, storageMode: "memory" };
    }

    const current = store.guests[index];
    const nextTable = input.table_number ?? current.table_number;
    const nextGuest: Guest = {
      ...current,
      full_name:
        input.full_name !== undefined
          ? input.full_name.trim()
          : current.full_name,
      table_number: nextTable,
      table_type:
        input.table_type ??
        (input.table_number !== undefined
          ? inferTableType(nextTable)
          : current.table_type),
      group_name:
        input.group_name !== undefined
          ? input.group_name?.trim() || null
          : current.group_name,
      checked_in:
        input.checked_in !== undefined ? input.checked_in : current.checked_in,
      checked_in_at:
        input.checked_in !== undefined
          ? input.checked_in
            ? (input.checked_in_at ?? new Date().toISOString())
            : null
          : current.checked_in_at,
    };

    store.guests[index] = nextGuest;
    broadcastGuestUpdate();
    return { guest: nextGuest, storageMode: "memory" };
  }
}

export async function deleteGuest(
  id: string
): Promise<{ deleted: boolean; storageMode: StorageMode }> {
  try {
    await prisma.guest.delete({ where: { id } });
    broadcastGuestUpdate();
    return { deleted: true, storageMode: "postgres" };
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2025"
    ) {
      return { deleted: false, storageMode: "postgres" };
    }

    const store = getMemoryStore();
    const before = store.guests.length;
    store.guests = store.guests.filter((g) => g.id !== id);
    const deleted = store.guests.length < before;
    if (deleted) {
      broadcastGuestUpdate();
    }
    return { deleted, storageMode: "memory" };
  }
}

export async function checkInTable(
  tableNumber: number,
  checkedIn: boolean
): Promise<{ guests: Guest[]; storageMode: StorageMode }> {
  const timestamp = checkedIn ? new Date() : null;

  try {
    await prisma.guest.updateMany({
      where: { table_number: tableNumber },
      data: {
        checked_in: checkedIn,
        checked_in_at: timestamp,
      },
    });

    const rows = await prisma.guest.findMany({
      orderBy: [{ table_number: "asc" }, { full_name: "asc" }],
    });
    broadcastGuestUpdate();
    return { guests: rows.map(mapPrismaGuest), storageMode: "postgres" };
  } catch {
    const store = getMemoryStore();
    const iso = timestamp ? timestamp.toISOString() : null;
    store.guests = store.guests.map((guest) =>
      guest.table_number === tableNumber
        ? {
            ...guest,
            checked_in: checkedIn,
            checked_in_at: guest.checked_in && checkedIn
              ? (guest.checked_in_at ?? iso)
              : iso,
          }
        : guest
    );
    broadcastGuestUpdate();
    return { guests: sortGuests(store.guests), storageMode: "memory" };
  }
}

export async function bulkImportGuests(
  rows: CreateGuestInput[],
  mode: "append" | "replace"
): Promise<{ guests: Guest[]; storageMode: StorageMode }> {
  const prepared = rows.map((row, idx) => ({
    id: `imp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    full_name: row.full_name.trim(),
    table_number: row.table_number,
    table_type: row.table_type ?? inferTableType(row.table_number),
    group_name: row.group_name?.trim() || null,
    checked_in: false,
    checked_in_at: null,
  }));

  try {
    await prisma.$transaction(async (tx) => {
      if (mode === "replace") {
        await tx.guest.deleteMany();
      }
      if (prepared.length > 0) {
        await tx.guest.createMany({
          data: prepared,
        });
      }
    });

    const all = await prisma.guest.findMany({
      orderBy: [{ table_number: "asc" }, { full_name: "asc" }],
    });
    broadcastGuestUpdate();
    return { guests: all.map(mapPrismaGuest), storageMode: "postgres" };
  } catch {
    const store = getMemoryStore();
    if (mode === "replace") {
      store.guests = prepared;
    } else {
      store.guests.push(...prepared);
    }
    broadcastGuestUpdate();
    return { guests: sortGuests(store.guests), storageMode: "memory" };
  }
}
