import { NextResponse } from "next/server";
import { inferTableType } from "@/src/data/initialGuests";
import { createGuest, listGuests } from "@/src/lib/guestRepository";
import type { TableType } from "@/src/types/guest";

export async function GET() {
  const { guests, storageMode } = await listGuests();
  return NextResponse.json(
    { guests, storageMode },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Cuerpo JSON inválido." }, { status: 400 });
  }

  const fullName = typeof body.full_name === "string" ? body.full_name.trim() : "";
  const tableNumber = Number(body.table_number);
  const groupName =
    typeof body.group_name === "string" ? body.group_name.trim() || null : null;
  const tableType: TableType =
    body.table_type === "Mesón" || body.table_type === "Mesa"
      ? body.table_type
      : inferTableType(tableNumber);

  if (!fullName) {
    return NextResponse.json(
      { error: "El nombre completo es obligatorio." },
      { status: 400 }
    );
  }

  if (!Number.isInteger(tableNumber) || tableNumber < 1 || tableNumber > 99) {
    return NextResponse.json(
      { error: "El número de mesa debe estar entre 1 y 99." },
      { status: 400 }
    );
  }

  const { guest, storageMode } = await createGuest({
    full_name: fullName,
    table_number: tableNumber,
    table_type: tableType,
    group_name: groupName,
  });

  return NextResponse.json({ guest, storageMode }, { status: 201 });
}
