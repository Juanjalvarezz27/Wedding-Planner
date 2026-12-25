"use client";

import { ArrowRightLeft, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { Guest, TableSummary } from "../types/guest";

interface MoveGuestModalProps {
  guest: Guest | null;
  tables: TableSummary[];
  onCancel: () => void;
  onConfirm: (guestId: string, newTableNumber: number) => void;
}

export function MoveGuestModal({
  guest,
  tables,
  onCancel,
  onConfirm,
}: MoveGuestModalProps) {
  const [targetTable, setTargetTable] = useState<number | null>(null);

  useEffect(() => {
    if (!guest) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [guest, onCancel]);

  if (!guest) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#111110]/60 p-4 backdrop-blur-[2px]"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
      aria-label={`Mover a ${guest.full_name} de mesa`}
    >
      <div
        className="w-full max-w-md border border-[#D8D2C8] bg-[#FCFBF8] text-[#181715]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-[#E4DFD6] px-6 pt-5 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center border border-[#D8D2C8] bg-[#F6F4EF] text-[#181715]">
              <ArrowRightLeft className="h-4 w-4" strokeWidth={1.8} />
            </span>
            <div>
              <p className="text-[10px] font-medium tracking-[0.22em] text-[#7A746B] uppercase">
                Mover de mesa
              </p>
              <p className="text-sm font-semibold text-[#181715]">
                {guest.full_name}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="Cerrar modal"
            className="flex h-8 w-8 items-center justify-center border border-[#DDD7CD] text-[#4C4842] transition hover:bg-[#181715] hover:text-[#FCFBF8]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-6 py-5">
          <p className="mb-3 text-xs text-[#6B655C]">
            Actualmente en{" "}
            <strong className="text-[#181715]">
              Mesa {String(guest.table_number).padStart(2, "0")}
            </strong>
            . Elige la mesa de destino:
          </p>

          <div className="grid grid-cols-4 gap-2">
            {tables.map((table) => {
              const isCurrent = table.table_number === guest.table_number;
              const isSelected = targetTable === table.table_number;

              return (
                <button
                  key={table.table_number}
                  type="button"
                  disabled={isCurrent}
                  onClick={() => setTargetTable(table.table_number)}
                  className={`flex flex-col items-center justify-center border py-2.5 transition ${
                    isCurrent
                      ? "cursor-not-allowed border-[#E6E0D6] bg-[#F2EFE9] text-[#9A9389]"
                      : isSelected
                        ? "border-[#181715] bg-[#181715] text-[#FCFBF8]"
                        : "border-[#D8D2C8] bg-[#FCFBF8] text-[#181715] hover:border-[#181715]"
                  }`}
                >
                  <span className="text-base leading-none font-semibold tabular-nums">
                    {String(table.table_number).padStart(2, "0")}
                  </span>
                  <span
                    className={`mt-1 text-[10px] ${
                      isSelected ? "text-[#D4CEC2]" : "text-[#7A746B]"
                    }`}
                  >
                    {table.total_count} pers.
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-[#E4DFD6] px-6 py-4">
          <button
            type="button"
            onClick={onCancel}
            className="border border-[#D4CEC3] py-2.5 text-[11px] font-medium tracking-[0.18em] text-[#4C4842] uppercase transition hover:border-[#181715] hover:text-[#181715]"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={targetTable === null}
            onClick={() => {
              if (targetTable !== null) {
                onConfirm(guest.id, targetTable);
              }
            }}
            className="bg-[#181715] py-2.5 text-[11px] font-medium tracking-[0.18em] text-[#FCFBF8] uppercase transition hover:bg-[#2F2D29] disabled:opacity-35"
          >
            {targetTable !== null
              ? `Mover a ${String(targetTable).padStart(2, "0")}`
              : "Elige mesa"}
          </button>
        </div>
      </div>
    </div>
  );
}
