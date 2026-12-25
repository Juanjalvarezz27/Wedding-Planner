"use client";

import { Plus, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { TableType } from "../types/guest";

interface AddTableModalProps {
  open: boolean;
  existingNumbers: number[];
  onCancel: () => void;
  onConfirm: (table: {
    table_number: number;
    table_type: TableType;
    group_name: string | null;
  }) => void;
}

export function AddTableModal({
  open,
  existingNumbers,
  onCancel,
  onConfirm,
}: AddTableModalProps) {
  const suggestedNumber =
    existingNumbers.length > 0 ? Math.max(...existingNumbers) + 1 : 18;

  const [tableNumber, setTableNumber] = useState(String(suggestedNumber));
  const [tableType, setTableType] = useState<TableType>("Mesa");
  const [groupName, setGroupName] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onCancel]);

  if (!open) return null;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const num = Number.parseInt(tableNumber, 10);
    if (!Number.isInteger(num) || num < 1 || num > 99) {
      setError("Ingresa un número de mesa válido (1 a 99).");
      return;
    }
    if (existingNumbers.includes(num)) {
      setError(`La Mesa ${String(num).padStart(2, "0")} ya existe.`);
      return;
    }
    onConfirm({
      table_number: num,
      table_type: tableType,
      group_name: groupName.trim() || null,
    });
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#111110]/60 p-4 backdrop-blur-[2px]"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
      aria-label="Agregar nueva mesa"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-sm border border-[#D8D2C8] bg-[#FCFBF8] text-[#181715]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-[#E4DFD6] px-6 pt-5 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center border border-[#D8D2C8] bg-[#F6F4EF] text-[#181715]">
              <Plus className="h-4 w-4" strokeWidth={2} />
            </span>
            <div>
              <p className="text-[10px] font-medium tracking-[0.22em] text-[#7A746B] uppercase">
                Seating Chart
              </p>
              <p className="text-sm font-semibold text-[#181715]">
                Agregar nueva mesa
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

        <div className="space-y-4 px-6 py-5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="new-table-number"
                className="mb-1.5 block text-[10px] font-medium tracking-[0.2em] text-[#7A746B] uppercase"
              >
                Número
              </label>
              <input
                id="new-table-number"
                type="number"
                min={1}
                max={99}
                autoFocus
                value={tableNumber}
                onChange={(event) => {
                  setTableNumber(event.target.value);
                  if (error) setError("");
                }}
                className="w-full border border-[#D8D2C8] bg-white px-3 py-2 text-sm tabular-nums text-[#181715] outline-none focus:border-[#181715]"
              />
            </div>

            <div>
              <label
                htmlFor="new-table-type"
                className="mb-1.5 block text-[10px] font-medium tracking-[0.2em] text-[#7A746B] uppercase"
              >
                Tipo
              </label>
              <select
                id="new-table-type"
                value={tableType}
                onChange={(event) => setTableType(event.target.value as TableType)}
                className="w-full border border-[#D8D2C8] bg-white px-3 py-2 text-sm text-[#181715] outline-none focus:border-[#181715]"
              >
                <option value="Mesa">Mesa</option>
                <option value="Mesón">Mesón</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="new-table-group"
              className="mb-1.5 block text-[10px] font-medium tracking-[0.2em] text-[#7A746B] uppercase"
            >
              Grupo o familia (opcional)
            </label>
            <input
              id="new-table-group"
              type="text"
              value={groupName}
              onChange={(event) => setGroupName(event.target.value)}
              placeholder="Ej. Amigos de la universidad"
              className="w-full border border-[#D8D2C8] bg-white px-3 py-2 text-sm text-[#181715] outline-none placeholder:text-[#9A9389] focus:border-[#181715]"
            />
          </div>

          {error && <p className="text-xs text-[#8B3A32]">{error}</p>}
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
            Crear mesa
          </button>
        </div>
      </form>
    </div>
  );
}
