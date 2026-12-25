"use client";

import {
  CalendarHeart,
  CheckCircle2,
  Plus,
  Search,
  Users,
  X,
} from "lucide-react";
import { useRef } from "react";
import type { TableSummary } from "../types/guest";

interface MobileWeddingViewProps {
  tableSummaries: TableSummary[];
  filteredTables: TableSummary[];
  query: string;
  onChangeQuery: (value: string) => void;
  tableFilter: "all" | "pending" | "complete" | "empty";
  onChangeTableFilter: (filter: "all" | "pending" | "complete" | "empty") => void;
  presentGuests: number;
  totalGuests: number;
  globalPercent: number;
  onSelectTable: (tableNumber: number) => void;
  onRequestAddTable: () => void;
}

export function MobileWeddingView({
  tableSummaries,
  filteredTables,
  query,
  onChangeQuery,
  tableFilter,
  onChangeTableFilter,
  presentGuests,
  totalGuests,
  globalPercent,
  onSelectTable,
  onRequestAddTable,
}: MobileWeddingViewProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);

  return (
    <div className="flex min-h-dvh flex-col bg-[#F6F4EF] pb-8 text-[#181715] lg:hidden">
      <main className="flex-1">
        {/* Sección editorial de título centrada */}
        <section className="border-b border-[#DCD6CC] bg-[#FCFBF8] px-5 pt-8 pb-6 text-center">
          <p className="inline-flex items-center justify-center gap-1.5 text-[9px] font-medium tracking-[0.3em] text-[#7A746B] uppercase">
            <CalendarHeart className="h-3 w-3 text-[#8B7D66]" strokeWidth={1.75} />
            <span>26 de Diciembre · Recepción</span>
          </p>
          <h1 className="mt-2 font-serif text-[44px] leading-[0.98] font-normal tracking-[-0.02em] text-[#181715]">
            Javierliz{" "}
            <span className="font-serif text-[38px] italic text-[#8B7D66]">
              &amp;
            </span>{" "}
            Ulises
          </h1>
          <p className="mt-3 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#6B655C]">
            <Users className="h-3.5 w-3.5 text-[#8B7D66]" strokeWidth={1.75} />
            <span>
              {presentGuests} de {totalGuests} presentes · {globalPercent}%
            </span>
          </p>
          <div className="mx-auto mt-3 h-[2px] w-36 bg-[#E6E0D6]">
            <div
              className="h-full bg-[#181715] transition-all duration-300"
              style={{ width: `${globalPercent}%` }}
            />
          </div>
        </section>

        {/* Franja sticky de búsqueda y filtros */}
        <div className="sticky top-0 z-20 border-b border-[#DCD6CC] bg-[#F6F4EF]/98 px-4 pt-3 pb-2.5 backdrop-blur-sm">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-0 h-4 w-4 -translate-y-1/2 text-[#7A746B]" />
            <input
              ref={searchInputRef}
              type="text"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              value={query}
              onChange={(event) => onChangeQuery(event.target.value)}
              placeholder="Buscar mesa, familia o invitado..."
              className="h-11 w-full border-b border-[#181715]/30 bg-transparent pr-10 pl-7 text-base text-[#181715] outline-none placeholder:text-[#9A9389] focus:border-[#181715]"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  onChangeQuery("");
                  searchInputRef.current?.focus();
                }}
                aria-label="Limpiar búsqueda"
                className="absolute top-1/2 right-0 flex h-9 w-9 -translate-y-1/2 items-center justify-center text-[#5C574F]"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-4 overflow-x-auto">
              {(
                [
                  { id: "all", label: `Todas (${tableSummaries.length})` },
                  { id: "pending", label: "Pendientes" },
                  { id: "complete", label: "Completas" },
                  { id: "empty", label: "Vacías" },
                ] as const
              ).map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => onChangeTableFilter(chip.id)}
                  className={`shrink-0 border-b pb-1 text-[10px] font-medium tracking-[0.18em] uppercase transition ${
                    tableFilter === chip.id
                      ? "border-[#181715] text-[#181715]"
                      : "border-transparent text-[#857F75]"
                  }`}
                >
                  {chip.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onRequestAddTable}
              aria-label="Agregar mesa"
              className="inline-flex shrink-0 items-center gap-1 border border-[#181715] bg-[#181715] px-2.5 py-1.5 text-[10px] font-medium tracking-[0.16em] text-[#FCFBF8] uppercase"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2.2} />
              <span>Mesa</span>
            </button>
          </div>
        </div>

        {/* Grilla de Mesas */}
        {filteredTables.length === 0 ? (
          <p className="px-6 py-16 text-center text-sm text-[#7A746B]">
            No hay mesas que coincidan con tu búsqueda o filtro.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-3 px-4 pt-4">
            {filteredTables.map((table) => {
              const isComplete =
                table.total_count > 0 &&
                table.checked_in_count === table.total_count;
              const pct =
                table.total_count > 0
                  ? Math.round((table.checked_in_count / table.total_count) * 100)
                  : 0;

              return (
                <button
                  key={table.table_number}
                  type="button"
                  onClick={() => onSelectTable(table.table_number)}
                  className={`flex flex-col justify-between border p-4 text-left transition active:scale-[0.98] ${
                    isComplete
                      ? "border-[#4A5D4E] bg-[#F1F4F1]"
                      : "border-[#DCD6CC] bg-[#FCFBF8]"
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <span className="text-3xl leading-none font-light tabular-nums text-[#181715]">
                      {String(table.table_number).padStart(2, "0")}
                    </span>
                    <span className="text-[9px] font-medium tracking-[0.2em] text-[#7A746B] uppercase">
                      {table.table_type}
                    </span>
                  </div>

                  <p className="mt-3 truncate text-xs font-medium text-[#6D675E]">
                    {table.group_name ?? "Mesa general"}
                  </p>

                  <div className="mt-4">
                    <div className="flex items-center justify-between">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold tabular-nums ${
                          isComplete ? "text-[#2F5B40]" : "text-[#181715]"
                        }`}
                      >
                        {isComplete ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#2F5B40]" strokeWidth={2.2} />
                        ) : (
                          <Users className="h-3.5 w-3.5 text-[#6B655C]" strokeWidth={2} />
                        )}
                        {table.checked_in_count} / {table.total_count}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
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
                    <div className="mt-2 h-2 w-full overflow-hidden bg-[#E1DBD0]">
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
        )}
      </main>
    </div>
  );
}
