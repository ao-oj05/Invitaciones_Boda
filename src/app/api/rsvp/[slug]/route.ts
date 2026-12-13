import { NextResponse } from "next/server";
import { getPool } from "@/lib/db";

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const body = await request.json();
  if (typeof body.attending !== "boolean" || !Number.isInteger(body.confirmed_passes)) {
    return NextResponse.json({ error: "Completa tu confirmación para continuar." }, { status: 400 });
  }
  const confirmedPasses = body.attending ? body.confirmed_passes : 0;
  if (confirmedPasses < 0 || confirmedPasses > 20) {
    return NextResponse.json({ error: "La cantidad de asistentes no es válida." }, { status: 400 });
  }
  try {
    const { rows } = await getPool().query(
      `UPDATE guests SET rsvp_status = $1, confirmed_passes = $2, guest_names = $3,
       guest_message = $4, updated_at = NOW()
       WHERE slug = $5 AND assigned_passes >= $2
       RETURNING id, slug, guest_name, assigned_passes, rsvp_status, confirmed_passes, guest_message, guest_names, updated_at`,
      [
        body.attending ? "attending" : "declined",
        confirmedPasses,
        String(body.guest_names ?? "").slice(0, 1000),
        String(body.guest_message ?? "").slice(0, 2000),
        slug,
      ],
    );
    if (!rows[0]) return NextResponse.json({ error: "No encontramos la invitación o el número de pases supera los asignados." }, { status: 404 });
    return NextResponse.json({ guest: rows[0], message: "¡Gracias! Tu respuesta quedó registrada." });
  } catch (error) {
    console.error("No se pudo guardar el RSVP:", error);
    return NextResponse.json({ error: "No pudimos guardar tu respuesta. Intenta de nuevo." }, { status: 500 });
  }
}
