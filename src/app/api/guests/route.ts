import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { getPool } from "@/lib/db";

function makeSlug(name: string) {
  const base = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "invitado";
  return `${base}-${randomBytes(3).toString("hex")}`;
}

export async function GET(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  const search = new URL(request.url).searchParams;
  const status = search.get("status");
  const term = search.get("q")?.trim();
  try {
    const { rows } = await getPool().query(
      `SELECT id, slug, guest_name, assigned_passes, rsvp_status, confirmed_passes, guest_message, guest_names, notes, updated_at
       FROM guests
       WHERE ($1::text IS NULL OR rsvp_status = $1)
       AND ($2::text IS NULL OR guest_name ILIKE '%' || $2 || '%' OR guest_message ILIKE '%' || $2 || '%')
       ORDER BY guest_name`,
      [status && status !== "all" ? status : null, term || null],
    );
    return NextResponse.json(rows);
  } catch (error) {
    console.error("No se pudieron cargar los invitados:", error);
    return NextResponse.json({ error: "No se pudieron cargar los invitados." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  const body = await request.json();
  const name = typeof body.guest_name === "string" ? body.guest_name.trim() : "";
  const passes = Number(body.assigned_passes);
  if (!name || !Number.isInteger(passes) || passes < 1 || passes > 20) {
    return NextResponse.json({ error: "Escribe un nombre y asigna entre 1 y 20 pases." }, { status: 400 });
  }
  try {
    const { rows } = await getPool().query(
      "INSERT INTO guests (slug, guest_name, assigned_passes, notes) VALUES ($1, $2, $3, $4) RETURNING id, slug, guest_name, assigned_passes, rsvp_status, confirmed_passes, guest_message, guest_names, notes, updated_at",
      [makeSlug(name), name, passes, String(body.notes ?? "").slice(0, 2000)],
    );
    return NextResponse.json(rows[0], { status: 201 });
  } catch (error) {
    console.error("No se pudo crear el invitado:", error);
    return NextResponse.json({ error: "No se pudo crear el invitado." }, { status: 500 });
  }
}
