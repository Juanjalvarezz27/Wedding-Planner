"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { inferTableType } from "../data/initialGuests";
import { useGuestSync } from "../hooks/useGuestSync";
import {
  buildTableSummaries,
  normalizeText,
  searchGuests,
  type ExtraTableMeta,
} from "../lib/search";
import { AddGuestModal } from "./AddGuestModal";
import { AddTableModal } from "./AddTableModal";
import { ConfirmAttendanceModal } from "./ConfirmAttendanceModal";
import { DeleteTableModal } from "./DeleteTableModal";
import { DesktopWeddingView } from "./DesktopWeddingView";
import { MobileWeddingView } from "./MobileWeddingView";
import { MoveGuestModal } from "./MoveGuestModal";
import { RemoveGuestModal } from "./RemoveGuestModal";
import { TableDrawer } from "./TableDrawer";

type TableFilter = "all" | "pending" | "complete" | "empty";
const EXTRA_TABLES_KEY = "wedding_extra_tables_v1";
const DELETED_TABLES_KEY = "wedding_deleted_tables_v1";
const EMPTY_EXTRA_JSON = "[]";

function subscribeStorage(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  window.addEventListener("wedding-tables-storage", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("wedding-tables-storage", callback);
  };
}

function readStorageJson(key: string): string {
  if (typeof window === "undefined") return EMPTY_EXTRA_JSON;
  try {
    return window.localStorage.getItem(key) ?? EMPTY_EXTRA_JSON;
  } catch {
    return EMPTY_EXTRA_JSON;
  }
}

function writeStorageJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event("wedding-tables-storage"));
  } catch {
    // Ignora errores de almacenamiento.
  }
}

export function WeddingCheckInApp() {
  const {
    guests,
    toggleCheckIn,
    checkInEntireTable,
    addGuest,
    editGuest,
    removeGuest,
  } = useGuestSync();

  const [query, setQuery] = useState("");
  const [tableFilter, setTableFilter] = useState<TableFilter>("all");
  const [selectedTableNumber, setSelectedTableNumber] = useState<number | null>(
    null
  );
  const [mobileTableDrawerOpen, setMobileTableDrawerOpen] = useState(false);
  const [pendingConfirmGuestId, setPendingConfirmGuestId] = useState<string | null>(
    null
  );
  const [movingGuestId, setMovingGuestId] = useState<string | null>(null);
  const [addingTableNumber, setAddingTableNumber] = useState<number | null>(null);
  const [removingGuestId, setRemovingGuestId] = useState<string | null>(null);
  const [addTableModalOpen, setAddTableModalOpen] = useState(false);
  const [deletingTableNumber, setDeletingTableNumber] = useState<number | null>(null);

  const extraTablesRaw = useSyncExternalStore(
    subscribeStorage,
    () => readStorageJson(EXTRA_TABLES_KEY),
    () => EMPTY_EXTRA_JSON
  );
  const deletedTablesRaw = useSyncExternalStore(
    subscribeStorage,
    () => readStorageJson(DELETED_TABLES_KEY),
    () => EMPTY_EXTRA_JSON
  );

  const extraTables = useMemo<ExtraTableMeta[]>(() => {
    try {
      const parsed = JSON.parse(extraTablesRaw) as ExtraTableMeta[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [extraTablesRaw]);

  const deletedTables = useMemo<number[]>(() => {
    try {
      const parsed = JSON.parse(deletedTablesRaw) as number[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [deletedTablesRaw]);

  const totalGuests = guests.length;
  const presentGuests = useMemo(
    () => guests.filter((g) => g.checked_in).length,
    [guests]
  );
  const globalPercent =
    totalGuests > 0 ? Math.round((presentGuests / totalGuests) * 100) : 0;

  const tableSummaries = useMemo(
    () => buildTableSummaries(guests, extraTables, deletedTables),
    [guests, extraTables, deletedTables]
  );

  const filteredTables = useMemo(() => {
    const normalizedQuery = normalizeText(query);
    const matchingTableNumbers = normalizedQuery
      ? new Set(searchGuests(guests, query).map((g) => g.table_number))
      : null;

    return tableSummaries.filter((table) => {
      if (matchingTableNumbers && !matchingTableNumbers.has(table.table_number)) {
        return false;
      }
      if (tableFilter === "complete") {
        return (
          table.total_count > 0 && table.checked_in_count === table.total_count
        );
      }
      if (tableFilter === "pending") {
        return table.checked_in_count < table.total_count;
      }
      if (tableFilter === "empty") {
        return table.checked_in_count === 0;
      }
      return true;
    });
  }, [guests, tableSummaries, query, tableFilter]);

  const selectedTableSummary = useMemo(
    () =>
      tableSummaries.find((t) => t.table_number === selectedTableNumber) ?? null,
    [tableSummaries, selectedTableNumber]
  );

  const pendingConfirmGuest = useMemo(
    () => guests.find((g) => g.id === pendingConfirmGuestId) ?? null,
    [guests, pendingConfirmGuestId]
  );

  const movingGuest = useMemo(
    () => guests.find((g) => g.id === movingGuestId) ?? null,
    [guests, movingGuestId]
  );

  const addingTableSummary = useMemo(
    () => tableSummaries.find((t) => t.table_number === addingTableNumber) ?? null,
    [tableSummaries, addingTableNumber]
  );

  const removingGuest = useMemo(
    () => guests.find((g) => g.id === removingGuestId) ?? null,
    [guests, removingGuestId]
  );

  const deletingTableSummary = useMemo(
    () => tableSummaries.find((t) => t.table_number === deletingTableNumber) ?? null,
    [tableSummaries, deletingTableNumber]
  );

  const handleRequestToggle = (guestId: string) => {
    setPendingConfirmGuestId(guestId);
  };

  const handleConfirmToggle = () => {
    if (pendingConfirmGuestId) {
      void toggleCheckIn(pendingConfirmGuestId);
    }
    setPendingConfirmGuestId(null);
  };

  const handleAddToTable = (fullName: string, tableNumber: number) => {
    const table = tableSummaries.find((t) => t.table_number === tableNumber);
    void addGuest({
      full_name: fullName.trim(),
      table_number: tableNumber,
      table_type: table?.table_type ?? inferTableType(tableNumber),
      group_name: table?.group_name ?? null,
    });
    setAddingTableNumber(null);
  };

  const handleMoveGuest = (guestId: string, newTableNumber: number) => {
    const targetTable = tableSummaries.find(
      (t) => t.table_number === newTableNumber
    );
    void editGuest(guestId, {
      table_number: newTableNumber,
      table_type: targetTable?.table_type ?? inferTableType(newTableNumber),
      group_name: targetTable?.group_name ?? null,
    });
    setMovingGuestId(null);
  };

  const handleConfirmRemoveGuest = () => {
    if (removingGuestId) {
      void removeGuest(removingGuestId);
    }
    setRemovingGuestId(null);
  };

  const handleAddTable = (table: ExtraTableMeta) => {
    writeStorageJson(
      DELETED_TABLES_KEY,
      deletedTables.filter((num) => num !== table.table_number)
    );
    writeStorageJson(EXTRA_TABLES_KEY, [
      ...extraTables.filter((t) => t.table_number !== table.table_number),
      table,
    ]);
    setAddTableModalOpen(false);
    setSelectedTableNumber(table.table_number);
  };

  const handleConfirmDeleteTable = (tableNumber: number) => {
    const table = tableSummaries.find((t) => t.table_number === tableNumber);
    if (!table || table.total_count > 0) return;

    writeStorageJson(
      EXTRA_TABLES_KEY,
      extraTables.filter((t) => t.table_number !== tableNumber)
    );
    writeStorageJson(
      DELETED_TABLES_KEY,
      deletedTables.includes(tableNumber)
        ? deletedTables
        : [...deletedTables, tableNumber]
    );
    setDeletingTableNumber(null);
    setMobileTableDrawerOpen(false);
    setSelectedTableNumber(null);
  };

  return (
    <>
      <DesktopWeddingView
        tableSummaries={tableSummaries}
        filteredTables={filteredTables}
        query={query}
        onChangeQuery={setQuery}
        tableFilter={tableFilter}
        onChangeTableFilter={setTableFilter}
        selectedTableSummary={selectedTableSummary}
        onSelectTable={(num) => setSelectedTableNumber(num)}
        presentGuests={presentGuests}
        totalGuests={totalGuests}
        globalPercent={globalPercent}
        onToggleCheckIn={handleRequestToggle}
        onCheckInTable={(num, checked) => void checkInEntireTable(num, checked)}
        onRequestAddGuest={(tableNum) => setAddingTableNumber(tableNum)}
        onRequestMoveGuest={(id) => setMovingGuestId(id)}
        onRequestRemoveGuest={(id) => setRemovingGuestId(id)}
        onRequestAddTable={() => setAddTableModalOpen(true)}
        onRequestDeleteTable={(num) => setDeletingTableNumber(num)}
      />

      <MobileWeddingView
        tableSummaries={tableSummaries}
        filteredTables={filteredTables}
        query={query}
        onChangeQuery={setQuery}
        tableFilter={tableFilter}
        onChangeTableFilter={setTableFilter}
        presentGuests={presentGuests}
        totalGuests={totalGuests}
        globalPercent={globalPercent}
        onSelectTable={(num) => {
          setSelectedTableNumber(num);
          setMobileTableDrawerOpen(true);
        }}
        onRequestAddTable={() => setAddTableModalOpen(true)}
      />

      <div className="lg:hidden">
        <TableDrawer
          table={mobileTableDrawerOpen ? selectedTableSummary : null}
          onClose={() => setMobileTableDrawerOpen(false)}
          onToggleCheckIn={handleRequestToggle}
          onCheckInTable={(num, checked) =>
            void checkInEntireTable(num, checked)
          }
          onRequestAddGuest={(tableNum) => setAddingTableNumber(tableNum)}
          onRequestMoveGuest={(id) => setMovingGuestId(id)}
          onRequestRemoveGuest={(id) => setRemovingGuestId(id)}
          onRequestDeleteTable={(num) => setDeletingTableNumber(num)}
        />
      </div>

      <ConfirmAttendanceModal
        guest={pendingConfirmGuest}
        onCancel={() => setPendingConfirmGuestId(null)}
        onConfirm={handleConfirmToggle}
      />

      <MoveGuestModal
        key={movingGuestId ?? "move-closed"}
        guest={movingGuest}
        tables={tableSummaries}
        onCancel={() => setMovingGuestId(null)}
        onConfirm={handleMoveGuest}
      />

      <AddGuestModal
        key={addingTableNumber ?? "add-guest-closed"}
        table={addingTableSummary}
        onCancel={() => setAddingTableNumber(null)}
        onConfirm={handleAddToTable}
      />

      <RemoveGuestModal
        guest={removingGuest}
        onCancel={() => setRemovingGuestId(null)}
        onConfirm={handleConfirmRemoveGuest}
      />

      <AddTableModal
        key={addTableModalOpen ? "add-table-open" : "add-table-closed"}
        open={addTableModalOpen}
        existingNumbers={tableSummaries.map((t) => t.table_number)}
        onCancel={() => setAddTableModalOpen(false)}
        onConfirm={handleAddTable}
      />

      <DeleteTableModal
        table={deletingTableSummary}
        onCancel={() => setDeletingTableNumber(null)}
        onConfirm={handleConfirmDeleteTable}
      />
    </>
  );
}
