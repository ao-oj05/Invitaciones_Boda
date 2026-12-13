import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { getPool } from "@/lib/db";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  const { id } = await params;
  const body = await request.json();
  const name = typeof body.guest_name === "string" ? body.guest_name.trim() : "";
  const passes = Number(body.assigned_passes);
  if (!name || !Number.isInteger(passes) || passes < 1 || passes > 20) {
    return NextResponse.json({ error: "Escribe un nombre y asigna entre 1 y 20 pases." }, { status: 400 });
  }
  try {
    const { rows } = await getPool().query(
      `UPDATE guests SET guest_name = $1, assigned_passes = $2, notes = $3, updated_at = NOW()
       WHERE id = $4 AND $2 >= confirmed_passes
       RETURNING id, slug, guest_name, assigned_passes, rsvp_status, confirmed_passes, guest_message, guest_names, notes, updated_at`,
      [name, passes, String(body.notes ?? "").slice(0, 2000), id],
    );
    if (!rows[0]) return NextResponse.json({ error: "Invitado no encontrado o no puedes reducir sus pases por debajo de los confirmados." }, { status: 404 });
    return NextResponse.json(rows[0]);
  } catch (error) {
    console.error("No se pudo actualizar el invitado:", error);
    return NextResponse.json({ error: "No se pudo actualizar el invitado." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  const { id } = await params;
  try {
    const { rowCount } = await getPool().query("DELETE FROM guests WHERE id = $1", [id]);
    if (!rowCount) return NextResponse.json({ error: "Invitado no encontrado." }, { status: 404 });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("No se pudo eliminar el invitado:", error);
    return NextResponse.json({ error: "No se pudo eliminar el invitado." }, { status: 500 });
  }
}
