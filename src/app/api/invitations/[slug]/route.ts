import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    const { rows } = await getPool().query(
      "SELECT id, slug, guest_name, assigned_passes, rsvp_status, confirmed_passes, guest_message, guest_names, updated_at FROM guests WHERE slug = $1",
      [slug],
    );
    if (!rows[0]) return NextResponse.json({ error: "No encontramos esta invitación. Revisa que el enlace sea correcto." }, { status: 404 });
    return NextResponse.json(rows[0]);
  } catch (error) {
    console.error("No se pudo cargar el invitado:", error);
    return NextResponse.json({ error: "No se pudo consultar la invitación. Verifica la conexión con PostgreSQL." }, { status: 503 });
  }
}
