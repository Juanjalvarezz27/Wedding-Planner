import { inferTableType } from "../data/initialGuests";
import type { CreateGuestInput, Guest, TableSummary } from "../types/guest";

// Normaliza texto eliminando diacríticos y signos para búsqueda tolerante.
export function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Calcula distancia de Levenshtein con corte temprano para tolerar errores menores.
function levenshteinWithin(a: string, b: string, maxDist: number): boolean {
  if (Math.abs(a.length - b.length) > maxDist) return false;
  if (a === b) return true;

  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  let curr = new Array<number>(b.length + 1);

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    let rowMin = curr[0];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      if (curr[j] < rowMin) rowMin = curr[j];
    }
    if (rowMin > maxDist) return false;
    [prev, curr] = [curr, prev];
  }

  return prev[b.length] <= maxDist;
}

function tokenMatchesField(token: string, fieldTokens: string[]): boolean {
  const maxDist = token.length >= 7 ? 2 : token.length >= 4 ? 1 : 0;

  for (const word of fieldTokens) {
    if (word.includes(token)) return true;
    if (maxDist > 0) {
      if (levenshteinWithin(token, word, maxDist)) return true;
      // Permite coincidencia aproximada por prefijo mientras el usuario escribe.
      if (
        word.length > token.length &&
        levenshteinWithin(token, word.slice(0, token.length), 1)
      ) {
        return true;
      }
    }
  }

  return false;
}

export function searchGuests(guests: Guest[], rawQuery: string): Guest[] {
  const normalizedQuery = normalizeText(rawQuery);
  if (!normalizedQuery) return guests;

  const queryTokens = normalizedQuery.split(" ").filter(Boolean);

  return guests
    .map((guest) => {
      const haystack = normalizeText(
        `${guest.full_name} ${guest.group_name ?? ""} ${guest.table_type} mesa ${guest.table_number} ${guest.table_number}`
      );
      const fieldTokens = haystack.split(" ").filter(Boolean);
      const allMatch = queryTokens.every((token) =>
        tokenMatchesField(token, fieldTokens)
      );

      if (!allMatch) return null;

      // Prioriza coincidencias exactas o al inicio del nombre completo.
      const normalizedName = normalizeText(guest.full_name);
      let score = 0;
      if (normalizedName.startsWith(normalizedQuery)) score += 3;
      else if (normalizedName.includes(normalizedQuery)) score += 2;
      else score += 1;

      return { guest, score };
    })
    .filter((item): item is { guest: Guest; score: number } => item !== null)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (a.guest.table_number !== b.guest.table_number) {
        return a.guest.table_number - b.guest.table_number;
      }
      return a.guest.full_name.localeCompare(b.guest.full_name, "es");
    })
    .map((item) => item.guest);
}

export interface ExtraTableMeta {
  table_number: number;
  table_type: "Mesón" | "Mesa";
  group_name: string | null;
}

// Agrupa mesas 2–17 por defecto más mesas adicionales, excluyendo las eliminadas vacías.
export function buildTableSummaries(
  guests: Guest[],
  extraTables: ExtraTableMeta[] = [],
  deletedTables: number[] = []
): TableSummary[] {
  const map = new Map<number, Guest[]>();
  const extraMap = new Map<number, ExtraTableMeta>();
  const deletedSet = new Set<number>(deletedTables);
  const tableNumbers = new Set<number>();

  for (let num = 2; num <= 17; num++) {
    if (!deletedSet.has(num)) tableNumbers.add(num);
  }

  for (const extra of extraTables) {
    extraMap.set(extra.table_number, extra);
    if (!deletedSet.has(extra.table_number)) {
      tableNumbers.add(extra.table_number);
    }
  }

  for (const guest of guests) {
    // Una mesa con invitados siempre se muestra aunque estuviera marcada como eliminada.
    tableNumbers.add(guest.table_number);
    const list = map.get(guest.table_number) ?? [];
    list.push(guest);
    map.set(guest.table_number, list);
  }

  return Array.from(tableNumbers)
    .sort((a, b) => a - b)
    .map((num) => {
      const tableGuests = (map.get(num) ?? []).sort((a, b) =>
        a.full_name.localeCompare(b.full_name, "es")
      );
      const first = tableGuests[0];
      const extra = extraMap.get(num);
      const checkedInCount = tableGuests.filter((g) => g.checked_in).length;

      return {
        table_number: num,
        table_type: first?.table_type ?? extra?.table_type ?? inferTableType(num),
        group_name: first?.group_name ?? extra?.group_name ?? null,
        guests: tableGuests,
        checked_in_count: checkedInCount,
        total_count: tableGuests.length,
      };
    });
}

export function formatCheckInTime(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString("es-VE", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

// Parsea líneas en formato CSV o tabulado (Nombre, Mesa, Grupo).
export function parseGuestImport(rawText: string): {
  rows: CreateGuestInput[];
  errors: string[];
} {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const rows: CreateGuestInput[] = [];
  const errors: string[] = [];

  lines.forEach((line, idx) => {
    const delimiter = line.includes("\t")
      ? "\t"
      : line.includes(";")
        ? ";"
        : ",";
    const parts = line.split(delimiter).map((part) => part.trim().replace(/^"|"$/g, ""));

    // Omite encabezados comunes de Excel/CSV.
    if (
      idx === 0 &&
      normalizeText(parts[0] ?? "").includes("nombre") &&
      normalizeText(parts[1] ?? "").includes("mesa")
    ) {
      return;
    }

    const fullName = parts[0] ?? "";
    const tableRaw = (parts[1] ?? "").replace(/[^0-9]/g, "");
    const tableNumber = Number.parseInt(tableRaw, 10);
    const groupName = parts[2]?.trim() || null;

    if (!fullName) {
      errors.push(`Línea ${idx + 1}: falta el nombre.`);
      return;
    }

    if (!Number.isInteger(tableNumber) || tableNumber < 2 || tableNumber > 17) {
      errors.push(
        `Línea ${idx + 1} (${fullName}): mesa inválida "${parts[1] ?? ""}" (debe ser entre 2 y 17).`
      );
      return;
    }

    rows.push({
      full_name: fullName,
      table_number: tableNumber,
      table_type: inferTableType(tableNumber),
      group_name: groupName,
    });
  });

  return { rows, errors };
}

function escapeCsvCell(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportGuestsToCsv(guests: Guest[]): string {
  const header = [
    "Nombre",
    "Mesa",
    "Tipo",
    "Grupo",
    "Estado",
    "Hora de llegada",
  ].join(",");

  const body = [...guests]
    .sort((a, b) =>
      a.table_number !== b.table_number
        ? a.table_number - b.table_number
        : a.full_name.localeCompare(b.full_name, "es")
    )
    .map((guest) =>
      [
        escapeCsvCell(guest.full_name),
        `Mesa ${guest.table_number}`,
        escapeCsvCell(guest.table_type),
        escapeCsvCell(guest.group_name ?? ""),
        guest.checked_in ? "Presente" : "Por llegar",
        escapeCsvCell(formatCheckInTime(guest.checked_in_at)),
      ].join(",")
    );

  // Incluye BOM UTF-8 para compatibilidad directa con Excel.
  return `\uFEFF${header}\n${body.join("\n")}`;
}
