"use client";

import { UserPlus, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { TableSummary } from "../types/guest";

interface AddGuestModalProps {
  table: TableSummary | null;
  onCancel: () => void;
  onConfirm: (fullName: string, tableNumber: number) => void;
}

export function AddGuestModal({
  table,
  onCancel,
  onConfirm,
}: AddGuestModalProps) {
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!table) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [table, onCancel]);

  if (!table) return null;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = fullName.trim();
    if (!trimmed) {
      setError("Escribe el nombre completo del invitado.");
      return;
    }
    onConfirm(trimmed, table.table_number);
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#111110]/60 p-4 backdrop-blur-[2px]"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
      aria-label={`Agregar persona a Mesa ${table.table_number}`}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm border border-[#D8D2C8] bg-[#FCFBF8] text-[#181715]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-[#E4DFD6] px-6 pt-5 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center border border-[#D8D2C8] bg-[#F6F4EF] text-[#181715]">
              <UserPlus className="h-4 w-4" strokeWidth={1.8} />
            </span>
            <div>
              <p className="text-[10px] font-medium tracking-[0.22em] text-[#7A746B] uppercase">
                Agregar persona
              </p>
              <p className="text-xs text-[#6B655C]">
                Mesa {String(table.table_number).padStart(2, "0")} · {table.table_type}
                {table.group_name ? ` · ${table.group_name}` : ""}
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
          <label
            htmlFor="new-guest-name"
            className="mb-1.5 block text-[10px] font-medium tracking-[0.2em] text-[#7A746B] uppercase"
          >
            Nombre completo
          </label>
          <input
            id="new-guest-name"
            type="text"
            autoFocus
            value={fullName}
            onChange={(event) => {
              setFullName(event.target.value);
              if (error) setError("");
            }}
            placeholder="Ej. Valentina Morales"
            className="w-full border border-[#D8D2C8] bg-white px-3.5 py-2.5 text-sm text-[#181715] outline-none placeholder:text-[#9A9389] focus:border-[#181715]"
          />
          {error && (
            <p className="mt-2 text-xs text-[#8B3A32]">{error}</p>
          )}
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
            type="submit"
            className="bg-[#181715] py-2.5 text-[11px] font-medium tracking-[0.18em] text-[#FCFBF8] uppercase transition hover:bg-[#2F2D29]"
          >
            Agregar
          </button>
        </div>
      </form>
    </div>
  );
}
