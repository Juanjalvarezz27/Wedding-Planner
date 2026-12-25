"use client";

import { UserCheck, UserX, X } from "lucide-react";
import { useEffect } from "react";
import { formatCheckInTime } from "../lib/search";
import type { Guest } from "../types/guest";

interface ConfirmAttendanceModalProps {
  guest: Guest | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmAttendanceModal({
  guest,
  onCancel,
  onConfirm,
}: ConfirmAttendanceModalProps) {
  useEffect(() => {
    if (!guest) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [guest, onCancel]);

  if (!guest) return null;

  const isRemoving = guest.checked_in;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#111110]/60 p-4 backdrop-blur-[2px]"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
      aria-label={isRemoving ? "Quitar asistencia" : "Confirmar llegada"}
    >
      <div
        className="w-full max-w-sm border border-[#D8D2C8] bg-[#FCFBF8] text-[#181715]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-[#E4DFD6] px-6 pt-5 pb-4">
          <div className="flex items-center gap-2.5">
            <span
              className={`flex h-9 w-9 items-center justify-center border ${
                isRemoving
                  ? "border-[#8B3A32]/30 bg-[#F9F0EE] text-[#8B3A32]"
                  : "border-[#2F5B40]/30 bg-[#EEF4F0] text-[#2F5B40]"
              }`}
            >
              {isRemoving ? (
                <UserX className="h-4 w-4" strokeWidth={1.9} />
              ) : (
                <UserCheck className="h-4 w-4" strokeWidth={1.9} />
              )}
            </span>
            <div>
              <p className="text-[10px] font-medium tracking-[0.22em] text-[#7A746B] uppercase">
                {isRemoving ? "Quitar asistencia" : "Confirmar llegada"}
              </p>
              <p className="text-xs text-[#6B655C]">
                Mesa {String(guest.table_number).padStart(2, "0")} · {guest.table_type}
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
          <h3 className="text-lg font-semibold leading-snug text-[#181715]">
            {guest.full_name}
          </h3>
          {guest.group_name && (
            <p className="mt-0.5 text-xs font-medium text-[#7A746B]">
              {guest.group_name}
            </p>
          )}
          <p className="mt-3 text-sm text-[#5C574F]">
            {isRemoving
              ? `¿Deseas quitar el registro de llegada${guest.checked_in_at ? ` (${formatCheckInTime(guest.checked_in_at)})` : ""} de este invitado?`
              : "¿Confirmas que este invitado acaba de llegar a la recepción?"}
          </p>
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
            autoFocus
            onClick={onConfirm}
            className={`py-2.5 text-[11px] font-medium tracking-[0.18em] text-[#FCFBF8] uppercase transition ${
              isRemoving
                ? "bg-[#8B3A32] hover:bg-[#732E27]"
                : "bg-[#2F5B40] hover:bg-[#244832]"
            }`}
          >
            {isRemoving ? "Sí, quitar" : "Sí, llegó"}
          </button>
        </div>
      </div>
    </div>
  );
}
