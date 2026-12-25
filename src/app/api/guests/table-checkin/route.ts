import { NextResponse } from "next/server";
import { checkInTable } from "@/src/lib/guestRepository";

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Cuerpo JSON inválido." }, { status: 400 });
  }

  const tableNumber = Number(body.table_number);
  const checkedIn = typeof body.checked_in === "boolean" ? body.checked_in : true;

  if (!Number.isInteger(tableNumber) || tableNumber < 1 || tableNumber > 99) {
    return NextResponse.json(
      { error: "El número de mesa debe estar entre 1 y 99." },
      { status: 400 }
    );
  }

  const { guests, storageMode } = await checkInTable(tableNumber, checkedIn);
  return NextResponse.json({ guests, storageMode });
}
