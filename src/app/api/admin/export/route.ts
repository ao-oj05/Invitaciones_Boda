import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { getPool } from "@/lib/db";

function csvCell(value: unknown) {
  const text = String(value ?? "");
  const safe = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  try {
    const { rows } = await getPool().query(
      "SELECT guest_name, assigned_passes, rsvp_status, confirmed_passes, guest_names, guest_message, notes, slug FROM guests ORDER BY guest_name",
    );
    const data = [
      ["Invitado", "Pases asignados", "Estado", "Pases confirmados", "Nombres", "Mensaje", "Notas", "Enlace"],
      ...rows.map((row) => [row.guest_name, row.assigned_passes, row.rsvp_status, row.confirmed_passes, row.guest_names, row.guest_message, row.notes, `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/i/${row.slug}`]),
    ].map((line) => line.map(csvCell).join(",")).join("\r\n");
    return new NextResponse(`\uFEFF${data}`, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="invitados-boda.csv"',
      },
    });
  } catch (error) {
    console.error("No se pudo exportar la lista:", error);
    return NextResponse.json({ error: "No se pudo exportar la lista de invitados." }, { status: 500 });
  }
}
