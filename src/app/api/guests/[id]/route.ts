import { NextResponse } from "next/server";
import { inferTableType } from "@/src/data/initialGuests";
import { deleteGuest, updateGuest } from "@/src/lib/guestRepository";
import type { TableType, UpdateGuestInput } from "@/src/types/guest";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const { id } = await context.params;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Cuerpo JSON inválido." }, { status: 400 });
  }

  const input: UpdateGuestInput = {};

  if (typeof body.full_name === "string") {
    const trimmed = body.full_name.trim();
    if (!trimmed) {
      return NextResponse.json(
        { error: "El nombre no puede estar vacío." },
        { status: 400 }
      );
    }
    input.full_name = trimmed;
  }

  if (body.table_number !== undefined) {
    const tableNumber = Number(body.table_number);
    if (!Number.isInteger(tableNumber) || tableNumber < 1 || tableNumber > 99) {
      return NextResponse.json(
        { error: "El número de mesa debe estar entre 1 y 99." },
        { status: 400 }
      );
    }
    input.table_number = tableNumber;
    input.table_type =
      body.table_type === "Mesón" || body.table_type === "Mesa"
        ? (body.table_type as TableType)
        : inferTableType(tableNumber);
  } else if (body.table_type === "Mesón" || body.table_type === "Mesa") {
    input.table_type = body.table_type;
  }

  if (body.group_name !== undefined) {
    input.group_name =
      typeof body.group_name === "string" ? body.group_name.trim() || null : null;
  }

  if (typeof body.checked_in === "boolean") {
    input.checked_in = body.checked_in;
    input.checked_in_at =
      typeof body.checked_in_at === "string" ? body.checked_in_at : null;
  }

  const { guest, storageMode } = await updateGuest(id, input);

  if (!guest) {
    return NextResponse.json(
      { error: "Invitado no encontrado." },
      { status: 404 }
    );
  }

  return NextResponse.json({ guest, storageMode });
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { id } = await context.params;
  const { deleted, storageMode } = await deleteGuest(id);

  if (!deleted) {
    return NextResponse.json(
      { error: "Invitado no encontrado." },
      { status: 404 }
    );
  }

  return NextResponse.json({ deleted: true, storageMode });
}
