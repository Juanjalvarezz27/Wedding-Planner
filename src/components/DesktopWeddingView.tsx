"use client";

import {
  ArrowLeft,
  ArrowRightLeft,
  CalendarHeart,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock,
  LayoutGrid,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import { formatCheckInTime } from "../lib/search";
import type { TableSummary } from "../types/guest";

interface DesktopWeddingViewProps {
  tableSummaries: TableSummary[];
  filteredTables: TableSummary[];
  query: string;
  onChangeQuery: (value: string) => void;
  tableFilter: "all" | "pending" | "complete" | "empty";
  onChangeTableFilter: (filter: "all" | "pending" | "complete" | "empty") => void;
  selectedTableSummary: TableSummary | null;
  onSelectTable: (tableNumber: number | null) => void;
  presentGuests: number;
  totalGuests: number;
  globalPercent: number;
  onToggleCheckIn: (guestId: string) => void;
  onCheckInTable: (tableNumber: number, checkedIn: boolean) => void;
  onRequestAddGuest: (tableNumber: number) => void;
  onRequestMoveGuest: (guestId: string) => void;
  onRequestRemoveGuest: (guestId: string) => void;
  onRequestAddTable: () => void;
  onRequestDeleteTable: (tableNumber: number) => void;
}

export function DesktopWeddingView({
  tableSummaries,
  filteredTables,
  query,
  onChangeQuery,
  tableFilter,
  onChangeTableFilter,
  selectedTableSummary,
  onSelectTable,
  presentGuests,
  totalGuests,
  globalPercent,
  onToggleCheckIn,
  onCheckInTable,
  onRequestAddGuest,
  onRequestMoveGuest,
  onRequestRemoveGuest,
  onRequestAddTable,
  onRequestDeleteTable,
}: DesktopWeddingViewProps) {
  const searchRef = useRef<HTMLInputElement>(null);
  const [confirmingTable, setConfirmingTable] = useState<number | null>(null);

  const completeTablesCount = tableSummaries.filter(
    (t) => t.total_count > 0 && t.checked_in_count === t.total_count
  ).length;

  const visibleDetailGuests = selectedTableSummary
    ? selectedTableSummary.guests
    : [];

  const detailProgress =
    selectedTableSummary && selectedTableSummary.total_count > 0
      ? Math.round(
          (selectedTableSummary.checked_in_count /
            selectedTableSummary.total_count) *
            100
        )
      : 0;
  const detailComplete =
    selectedTableSummary !== null &&
    selectedTableSummary.total_count > 0 &&
    selectedTableSummary.checked_in_count === selectedTableSummary.total_count;

  return (
    <div className="hidden min-h-dvh flex-col bg-[#F6F4EF] text-[#181715] lg:flex">
      {/* Sección editorial de título */}
      <section className="border-b border-[#DCD6CC] bg-[#FCFBF8] px-10 pt-10 pb-9 text-center">
        <div className="mx-auto max-w-4xl">
          <p className="inline-flex items-center justify-center gap-2 text-[10px] font-medium tracking-[0.34em] text-[#7A746B] uppercase">
            <CalendarHeart className="h-3.5 w-3.5 text-[#8B7D66]" strokeWidth={1.75} />
            <span>26 de Diciembre · Recepción &amp; Seating Chart</span>
          </p>

          <h1 className="mt-3 font-serif text-6xl leading-[0.95] font-normal tracking-[-0.02em] text-[#181715] xl:text-7xl">
            Javierliz{" "}
            <span className="px-1 font-serif text-5xl italic text-[#8B7D66] xl:text-6xl">
              &amp;
            </span>{" "}
            Ulises
          </h1>

          <div className="mt-5 flex items-center justify-center gap-6 text-xs text-[#6B655C]">
            <span className="inline-flex items-center gap-1.5 text-[13px] font-normal">
              <Users className="h-3.5 w-3.5 text-[#8B7D66]" strokeWidth={1.75} />
              {presentGuests} de {totalGuests} presentes
            </span>
            <span className="h-3 w-[1px] bg-[#D8D2C8]" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5 text-[13px] font-normal">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#8B7D66]" strokeWidth={1.75} />
              {globalPercent}% asistencia
            </span>
            <span className="h-3 w-[1px] bg-[#D8D2C8]" aria-hidden="true" />
            <span className="inline-flex items-center gap-1.5 text-[13px] font-normal">
              <LayoutGrid className="h-3.5 w-3.5 text-[#8B7D66]" strokeWidth={1.75} />
              {completeTablesCount} de {tableSummaries.length} mesas completas
            </span>
          </div>

          <div className="mx-auto mt-5 h-[2px] w-56 bg-[#E6E0D6]">
            <div
              className="h-full bg-[#181715] transition-all duration-300"
              style={{ width: `${globalPercent}%` }}
            />
          </div>
        </div>
      </section>

      {/* Franja superior sticky de búsqueda y navegación */}
      <div className="sticky top-0 z-20 border-b border-[#DCD6CC] bg-[#F6F4EF]/95 px-8 backdrop-blur-sm xl:px-12">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-8">
          {selectedTableSummary ? (
            <button
              type="button"
              onClick={() => onSelectTable(null)}
              className="inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.2em] text-[#181715] uppercase transition hover:opacity-70"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.8} />
              <span>Todas las mesas</span>
            </button>
          ) : (
            <>
              <div className="relative max-w-md flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-0 h-4 w-4 -translate-y-1/2 text-[#7A746B]" />
                <input
                  ref={searchRef}
                  type="text"
                  autoFocus
                  autoComplete="off"
                  spellCheck={false}
                  value={query}
                  onChange={(event) => onChangeQuery(event.target.value)}
                  placeholder="Buscar mesa, familia o invitado..."
                  className="w-full border-b border-[#181715]/25 bg-transparent py-2 pr-8 pl-7 text-sm text-[#181715] outline-none transition placeholder:text-[#9A9389] focus:border-[#181715]"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      onChangeQuery("");
                      searchRef.current?.focus();
                    }}
                    aria-label="Limpiar búsqueda"
                    className="absolute top-1/2 right-0 -translate-y-1/2 p-1 text-[#7A746B] hover:text-[#181715]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-6">
                {(
                  [
                    { id: "all", label: `Todas (${tableSummaries.length})` },
                    { id: "pending", label: "Con pendientes" },
                    { id: "complete", label: "Completas" },
                    { id: "empty", label: "Sin llegadas" },
                  ] as const
                ).map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => onChangeTableFilter(chip.id)}
                    className={`border-b pb-1 text-[10px] font-medium tracking-[0.18em] uppercase transition ${
                      tableFilter === chip.id
                        ? "border-[#181715] text-[#181715]"
                        : "border-transparent text-[#857F75] hover:text-[#181715]"
                    }`}
                  >
                    {chip.label}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={onRequestAddTable}
                  className="inline-flex items-center gap-1.5 border border-[#181715] bg-[#181715] px-3.5 py-2 text-[10px] font-medium tracking-[0.18em] text-[#FCFBF8] uppercase transition hover:bg-[#2F2D29]"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
                  <span>Agregar mesa</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Contenido principal: Grilla completa O Vista detalle enfocada */}
      <main className="mx-auto w-full max-w-[1320px] flex-1 px-8 py-9 xl:px-12">
        {!selectedTableSummary ? (
          /* Vista panorámica limpia de todas las mesas */
          filteredTables.length === 0 ? (
            <p className="py-20 text-center text-sm text-[#7A746B]">
              No hay mesas que coincidan con tu búsqueda o filtro.
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-5 xl:grid-cols-4">
              {filteredTables.map((table) => {
                const isComplete =
                  table.total_count > 0 &&
                  table.checked_in_count === table.total_count;
                const pct =
                  table.total_count > 0
                    ? Math.round(
                        (table.checked_in_count / table.total_count) * 100
                      )
                    : 0;

                return (
                  <button
                    key={table.table_number}
                    type="button"
                    onClick={() => onSelectTable(table.table_number)}
                    className={`group flex flex-col justify-between border p-6 text-left transition ${
                      isComplete
                        ? "border-[#4A5D4E] bg-[#F1F4F1] text-[#181715] hover:border-[#2E3C31]"
                        : "border-[#DCD6CC] bg-[#FCFBF8] text-[#181715] hover:border-[#181715]"
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <span className="text-5xl leading-none font-light tracking-tight tabular-nums">
                        {String(table.table_number).padStart(2, "0")}
                      </span>
                      <span className="text-[9px] font-medium tracking-[0.22em] text-[#7A746B] uppercase">
                        {table.table_type}
                      </span>
                    </div>

                    <p className="mt-5 truncate text-sm font-medium text-[#3C3833]">
                      {table.group_name ?? "Mesa general"}
                    </p>

                    <div className="mt-6">
                      <div className="flex items-center justify-between">
                        <span
                          className={`inline-flex items-center gap-1.5 text-sm font-semibold tabular-nums ${
                            isComplete ? "text-[#2F5B40]" : "text-[#181715]"
                          }`}
                        >
                          {isComplete ? (
                            <CheckCircle2 className="h-4 w-4 text-[#2F5B40]" strokeWidth={2.2} />
                          ) : (
                            <Users className="h-4 w-4 text-[#6B655C]" strokeWidth={2} />
                          )}
                          {table.checked_in_count} / {table.total_count}
                        </span>
                        <span
                          className={`px-2 py-0.5 text-xs font-semibold tabular-nums ${
                            isComplete
                              ? "bg-[#2F5B40] text-[#FCFBF8]"
                              : pct > 0
                                ? "bg-[#181715] text-[#FCFBF8]"
                                : "bg-[#E6E0D6] text-[#5C574F]"
                          }`}
                        >
                          {pct}%
                        </span>
                      </div>
                      <div className="mt-2.5 h-2.5 w-full overflow-hidden bg-[#E1DBD0]">
                        <div
                          className={`h-full transition-all duration-300 ${
                            isComplete ? "bg-[#2F5B40]" : "bg-[#181715]"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )
        ) : (
          /* Vista detalle enfocada de la mesa seleccionada */
          <div className="border border-[#DCD6CC] bg-[#FCFBF8]">
            {/* Encabezado de la mesa */}
            <div className="flex items-end justify-between gap-8 border-b border-[#E2DDD3] px-10 py-8">
              <div>
                <p className="text-[10px] font-medium tracking-[0.26em] text-[#7A746B] uppercase">
                  {selectedTableSummary.table_type} ·{" "}
                  {selectedTableSummary.group_name ?? "Mesa general"}
                </p>
                <div className="mt-2 flex items-baseline gap-4">
                  <h2 className="text-6xl leading-none font-light tracking-tight tabular-nums text-[#181715]">
                    {String(selectedTableSummary.table_number).padStart(2, "0")}
                  </h2>
                  <span className="text-lg font-medium text-[#5C574F]">
                    {selectedTableSummary.checked_in_count} de{" "}
                    {selectedTableSummary.total_count} presentes ({detailProgress}%)
                  </span>
                </div>
                <div className="mt-4 h-2.5 w-80 overflow-hidden bg-[#E1DBD0]">
                  <div
                    className={`h-full transition-all duration-300 ${
                      detailComplete ? "bg-[#2F5B40]" : "bg-[#181715]"
                    }`}
                    style={{ width: `${detailProgress}%` }}
                  />
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-3">
                {selectedTableSummary.total_count === 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      onRequestDeleteTable(selectedTableSummary.table_number)
                    }
                    className="inline-flex items-center gap-2 border border-[#E6CECA] bg-[#FBF2F0] px-4 py-3 text-[11px] font-medium tracking-[0.18em] text-[#8B3A32] uppercase transition hover:border-[#8B3A32] hover:bg-[#F5E2DE]"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.8} />
                    <span>Eliminar mesa</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    onRequestAddGuest(selectedTableSummary.table_number)
                  }
                  className="inline-flex items-center gap-2 border border-[#181715] px-5 py-3 text-[11px] font-medium tracking-[0.2em] text-[#181715] uppercase transition hover:bg-[#181715] hover:text-[#FCFBF8]"
                >
                  <UserPlus className="h-4 w-4" strokeWidth={1.8} />
                  <span>Agregar persona</span>
                </button>

                {!detailComplete && selectedTableSummary.total_count > 0 && (
                  confirmingTable !== selectedTableSummary.table_number ? (
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmingTable(selectedTableSummary.table_number)
                      }
                      className="inline-flex items-center gap-2 border border-[#181715] bg-[#181715] px-6 py-3 text-[11px] font-medium tracking-[0.2em] text-[#FCFBF8] uppercase transition hover:bg-[#2F2D29]"
                    >
                      <CheckCheck className="h-4 w-4" strokeWidth={1.8} />
                      <span>Marcar toda la mesa</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 border border-[#181715] bg-[#F4F1EB] p-2">
                      <span className="pl-2 text-xs font-medium text-[#181715]">
                        ¿Confirmar{" "}
                        {selectedTableSummary.total_count -
                          selectedTableSummary.checked_in_count}{" "}
                        pendientes?
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onCheckInTable(selectedTableSummary.table_number, true);
                          setConfirmingTable(null);
                        }}
                        className="bg-[#4A5D4E] px-3.5 py-1.5 text-[10px] font-medium tracking-[0.18em] text-white uppercase"
                      >
                        Sí, marcar
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingTable(null)}
                        className="px-2.5 py-1.5 text-[10px] tracking-[0.16em] text-[#6D675E] uppercase hover:text-[#181715]"
                      >
                        No
                      </button>
                    </div>
                  )
                )}
              </div>
            </div>

            {/* Listado amplio y detallado de asistentes de la mesa */}
            <div className="bg-[#EFECE4] p-7 xl:p-9">
              {visibleDetailGuests.length === 0 ? (
                <p className="py-12 text-center text-sm text-[#7A746B]">
                  No hay invitados registrados en esta mesa.
                </p>
              ) : (
                <ul className="grid grid-cols-2 gap-4 xl:grid-cols-3">
                  {visibleDetailGuests.map((guest, index) => (
                    <li
                      key={guest.id}
                      className={`flex flex-col justify-between gap-4 border p-4 shadow-[0_1px_2px_rgba(24,23,21,0.04)] transition ${
                        guest.checked_in
                          ? "border-[#C8D9CE] border-l-[4px] border-l-[#2F5B40] bg-[#F6FAF7]"
                          : "border-[#D8D1C5] bg-[#FCFBF8] hover:border-[#A8A093]"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-3">
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center text-[11px] font-semibold tabular-nums ${
                              guest.checked_in
                                ? "bg-[#E2EFE6] text-[#2F5B40]"
                                : "bg-[#EFECE4] text-[#6B655C]"
                            }`}
                          >
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <div className="min-w-0">
                            <p
                              className={`truncate text-[15px] font-semibold ${
                                guest.checked_in
                                  ? "text-[#1E3B29]"
                                  : "text-[#181715]"
                              }`}
                            >
                              {guest.full_name}
                            </p>
                            <p
                              className={`mt-0.5 inline-flex items-center gap-1.5 text-xs ${
                                guest.checked_in
                                  ? "font-medium text-[#2F5B40]"
                                  : "text-[#7A746B]"
                              }`}
                            >
                              {guest.checked_in && guest.checked_in_at ? (
                                <>
                                  <CheckCircle2
                                    className="h-3.5 w-3.5 text-[#2F5B40]"
                                    strokeWidth={2}
                                  />
                                  <span>
                                    Presente · {formatCheckInTime(guest.checked_in_at)}
                                  </span>
                                </>
                              ) : (
                                <>
                                  <Clock
                                    className="h-3.5 w-3.5 text-[#8B7D66]"
                                    strokeWidth={1.8}
                                  />
                                  <span>Por llegar</span>
                                </>
                              )}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onToggleCheckIn(guest.id)}
                          aria-label={
                            guest.checked_in
                              ? `Quitar asistencia de ${guest.full_name}`
                              : `Marcar llegada de ${guest.full_name}`
                          }
                          className={
                            guest.checked_in
                              ? "flex h-9 w-9 shrink-0 items-center justify-center bg-[#2F5B40] text-[#FCFBF8] transition hover:bg-[#244832]"
                              : "flex h-9 shrink-0 items-center gap-1.5 bg-[#181715] px-3.5 text-[10px] font-medium tracking-[0.16em] text-[#FCFBF8] uppercase transition hover:bg-[#2F2D29]"
                          }
                        >
                          {guest.checked_in ? (
                            <Check className="h-4 w-4 stroke-[2.6]" />
                          ) : (
                            <>
                              <UserCheck className="h-3.5 w-3.5" strokeWidth={2} />
                              <span>Llegó</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Acciones secundarias con apariencia clara de botón */}
                      <div className="flex items-center justify-between gap-2 border-t border-[#E6E1D7] pt-3">
                        <button
                          type="button"
                          onClick={() => onRequestMoveGuest(guest.id)}
                          aria-label={`Mover ${guest.full_name} a otra mesa`}
                          className="inline-flex items-center gap-1.5 border border-[#D4CDC1] bg-[#F2EFE8] px-3 py-1.5 text-[11px] font-medium text-[#2E2C28] transition hover:border-[#181715] hover:bg-[#E7E2D7]"
                        >
                          <ArrowRightLeft className="h-3.5 w-3.5" strokeWidth={1.8} />
                          <span>Mover mesa</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onRequestRemoveGuest(guest.id)}
                          aria-label={`Quitar a ${guest.full_name}`}
                          className="inline-flex items-center gap-1.5 border border-[#E6CECA] bg-[#FBF2F0] px-3 py-1.5 text-[11px] font-medium text-[#8B3A32] transition hover:border-[#8B3A32] hover:bg-[#F5E2DE]"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                          <span>Quitar</span>
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
