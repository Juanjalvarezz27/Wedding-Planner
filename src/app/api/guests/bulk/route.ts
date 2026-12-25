import { NextResponse } from "next/server";
import { inferTableType } from "@/src/data/initialGuests";
import { isValidAdminPin } from "@/src/lib/adminAuth";
import { bulkImportGuests } from "@/src/lib/guestRepository";
import type { CreateGuestInput, TableType } from "@/src/types/guest";

export async function POST(request: Request) {
  if (!isValidAdminPin(request)) {
    return NextResponse.json(
      { error: "PIN administrativo inválido." },
      { status: 401 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Cuerpo JSON inválido." }, { status: 400 });
  }

  const mode = body.mode === "replace" ? "replace" : "append";
  const rawRows = Array.isArray(body.rows) ? body.rows : [];

  const validRows: CreateGuestInput[] = [];
  for (const item of rawRows) {
    if (typeof item !== "object" || item === null) continue;
    const record = item as Record<string, unknown>;
    const fullName =
      typeof record.full_name === "string" ? record.full_name.trim() : "";
    const tableNumber = Number(record.table_number);
    if (!fullName || !Number.isInteger(tableNumber) || tableNumber < 2 || tableNumber > 17) {
      continue;
    }
    const tableType: TableType =
      record.table_type === "Mesón" || record.table_type === "Mesa"
        ? record.table_type
        : inferTableType(tableNumber);
    validRows.push({
      full_name: fullName,
      table_number: tableNumber,
      table_type: tableType,
      group_name:
        typeof record.group_name === "string"
          ? record.group_name.trim() || null
          : null,
    });
  }

  if (validRows.length === 0) {
    return NextResponse.json(
      { error: "No se encontraron registros válidos para importar." },
      { status: 400 }
    );
  }

  const { guests, storageMode } = await bulkImportGuests(validRows, mode);
  return NextResponse.json({ guests, storageMode, imported: validRows.length });
}
