"use client";

import { ArrowRightLeft, Check, CheckCheck, Clock, Trash2, UserPlus, Users, X } from "lucide-react";
import { useEffect, useState } from "react";
import { formatCheckInTime } from "../lib/search";
import type { TableSummary } from "../types/guest";

interface TableDrawerProps {
  table: TableSummary | null;
  onClose: () => void;
  onToggleCheckIn: (guestId: string) => void;
  onCheckInTable: (tableNumber: number, checkedIn: boolean) => void;
  onRequestAddGuest: (tableNumber: number) => void;
  onRequestMoveGuest: (guestId: string) => void;
  onRequestRemoveGuest: (guestId: string) => void;
  onRequestDeleteTable: (tableNumber: number) => void;
}

export function TableDrawer({
  table,
  onClose,
  onToggleCheckIn,
  onCheckInTable,
  onRequestAddGuest,
  onRequestMoveGuest,
  onRequestRemoveGuest,
  onRequestDeleteTable,
}: TableDrawerProps) {
  const [confirmingTableNumber, setConfirmingTableNumber] = useState<number | null>(null);
  const confirmingAll =
    table !== null && confirmingTableNumber === table.table_number;

  useEffect(() => {
    if (!table) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [table, onClose]);

  if (!table) return null;

  const isComplete =
    table.total_count > 0 && table.checked_in_count === table.total_count;
  const progress =
    table.total_count > 0
      ? Math.round((table.checked_in_count / table.total_count) * 100)
      : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#111110]/60 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Invitados de Mesa ${table.table_number}`}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-[#D8D2C8] bg-[#FCFBF8] text-[#181715] dark:border-[#2C2A26] dark:bg-[#161513] dark:text-[#F2EFE9]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="border-b border-[#E4DFD6] px-6 pt-5 pb-5 dark:border-[#282622]">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-medium tracking-[0.24em] text-[#7A746B] uppercase dark:text-[#9A948A]">
                {table.table_type} · {table.group_name ?? "Mesa general"}
              </p>
              <h2 className="mt-1 text-2xl leading-none font-semibold tracking-tight text-[#181715] dark:text-[#F2EFE9]">
                Mesa {String(table.table_number).padStart(2, "0")}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar mesa"
              className="flex h-9 w-9 items-center justify-center border border-[#DDD7CD] text-[#4C4842] transition hover:bg-[#181715] hover:text-[#FCFBF8] dark:border-[#32302B] dark:text-[#B9B3A9] dark:hover:bg-[#F2EFE9] dark:hover:text-[#161513]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-5 flex items-baseline justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6D675E] dark:text-[#A39D92]">
              <Users className="h-3.5 w-3.5 text-[#8B7D66]" strokeWidth={1.75} />
              {table.checked_in_count} de {table.total_count} presentes
            </span>
            <span className="text-[11px] font-medium tracking-[0.14em] text-[#7A746B] dark:text-[#9A948A]">
              {progress}%
            </span>
          </div>
          <div className="mt-2 h-2.5 w-full overflow-hidden bg-[#E1DBD0] dark:bg-[#2A2823]">
            <div
              className={`h-full transition-all duration-300 ${
                isComplete
                  ? "bg-[#2F5B40] dark:bg-[#8BA891]"
                  : "bg-[#181715] dark:bg-[#D8D0C0]"
              }`}
              style={{ width: `${progress}%` }}
            />
          </div>

          {!isComplete && table.total_count > 0 && (
            <div className="mt-4">
              {!confirmingAll ? (
                <button
                  type="button"
                  onClick={() => setConfirmingTableNumber(table.table_number)}
                  className="flex w-full items-center justify-center gap-2 border border-[#181715] bg-[#181715] py-3 text-[11px] font-medium tracking-[0.2em] text-[#FCFBF8] uppercase transition hover:bg-[#2D2B27] dark:border-[#F2EFE9] dark:bg-[#F2EFE9] dark:text-[#161513] dark:hover:bg-[#E1DBD0]"
                >
                  <CheckCheck className="h-4 w-4" />
                  <span>Marcar toda la mesa</span>
                </button>
              ) : (
                <div className="flex items-center gap-2 border border-[#181715] bg-[#F4F1EB] p-2 dark:border-[#D8D0C0] dark:bg-[#1E1C19]">
                  <span className="flex-1 pl-1.5 text-xs font-medium text-[#181715] dark:text-[#F2EFE9]">
                    ¿Confirmar {table.total_count - table.checked_in_count} pendientes?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onCheckInTable(table.table_number, true);
                      setConfirmingTableNumber(null);
                    }}
                    className="bg-[#4A5D4E] px-3 py-1.5 text-[10px] font-medium tracking-[0.16em] text-[#FCFBF8] uppercase hover:bg-[#3D4E40]"
                  >
                    Confirmar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingTableNumber(null)}
                    className="px-2 py-1.5 text-[10px] tracking-[0.14em] text-[#6D675E] uppercase hover:text-[#181715] dark:text-[#A39D92] dark:hover:text-[#F2EFE9]"
                  >
                    No
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex gap-2 border-b border-[#E4DFD6] px-5 py-3">
          <button
            type="button"
            onClick={() => onRequestAddGuest(table.table_number)}
            className="flex flex-1 items-center justify-center gap-2 border border-[#181715] py-2.5 text-[10px] font-medium tracking-[0.2em] text-[#181715] uppercase transition hover:bg-[#181715] hover:text-[#FCFBF8]"
          >
            <UserPlus className="h-3.5 w-3.5" strokeWidth={1.8} />
            <span>Agregar persona</span>
          </button>
          {table.total_count === 0 && (
            <button
              type="button"
              onClick={() => onRequestDeleteTable(table.table_number)}
              aria-label="Eliminar mesa"
              className="inline-flex items-center justify-center gap-1.5 border border-[#E6CECA] bg-[#FBF2F0] px-3 py-2.5 text-[10px] font-medium tracking-[0.16em] text-[#8B3A32] uppercase"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
              <span>Eliminar</span>
            </button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-2">
          <ul className="divide-y divide-[#ECE7DF]">
            {table.guests.map((guest) => (
              <li key={guest.id} className="py-3">
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleCheckIn(guest.id)}
                    className="flex min-w-0 flex-1 items-center justify-between gap-3 text-left transition hover:opacity-80"
                  >
                    <div className="min-w-0">
                      <p
                        className={`truncate text-sm ${
                          guest.checked_in
                            ? "font-medium text-[#2F5B40]"
                            : "font-normal text-[#181715]"
                        }`}
                      >
                        {guest.full_name}
                      </p>
                      <p className="inline-flex items-center gap-1 text-xs text-[#7A746B]">
                        {guest.checked_in && guest.checked_in_at ? (
                          <>
                            <Clock className="h-3 w-3 text-[#2F5B40]" strokeWidth={1.8} />
                            <span>Presente · {formatCheckInTime(guest.checked_in_at)}</span>
                          </>
                        ) : (
                          <span>Por llegar</span>
                        )}
                      </p>
                    </div>

                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center border transition ${
                        guest.checked_in
                          ? "border-[#2F5B40] bg-[#2F5B40] text-[#FCFBF8]"
                          : "border-[#CFC9BE] text-transparent"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                    </span>
                  </button>
                </div>

                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onRequestMoveGuest(guest.id)}
                    aria-label={`Mover ${guest.full_name} a otra mesa`}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 border border-[#D4CDC1] bg-[#F2EFE8] px-2.5 py-1.5 text-[11px] font-medium text-[#2E2C28]"
                  >
                    <ArrowRightLeft className="h-3.5 w-3.5" strokeWidth={1.8} />
                    <span>Mover mesa</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onRequestRemoveGuest(guest.id)}
                    aria-label={`Quitar a ${guest.full_name}`}
                    className="inline-flex items-center justify-center gap-1.5 border border-[#E6CECA] bg-[#FBF2F0] px-2.5 py-1.5 text-[11px] font-medium text-[#8B3A32]"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                    <span>Quitar</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
