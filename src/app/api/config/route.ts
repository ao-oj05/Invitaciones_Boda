import { NextResponse } from "next/server";
import { defaultConfig, getPool } from "@/lib/db";
import { isAdmin } from "@/lib/admin-auth";

export async function GET() {
  try {
    const { rows } = await getPool().query("SELECT config FROM wedding_config WHERE id = 1");
    return NextResponse.json(rows[0]?.config ?? defaultConfig);
  } catch (error) {
    console.error("No se pudo cargar la configuración de boda:", error);
    return NextResponse.json({ error: "No se pudo cargar la configuración. Verifica DATABASE_URL y ejecuta database/schema.sql." }, { status: 503 });
  }
}

export async function PUT(request: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  const config = await request.json();
  const fields = [
    "couple_names", "wedding_date", "ceremony_name", "ceremony_address",
    "ceremony_map_url", "reception_name", "reception_address", "reception_map_url",
    "music_url", "welcome_text", "dress_code", "registry_url", "lodging_url",
    "gallery_urls",
  ];
  if (!config || fields.some((field) => !(field in config))) {
    return NextResponse.json({ error: "La configuración está incompleta." }, { status: 400 });
  }
  try {
    const { rows } = await getPool().query(
      "INSERT INTO wedding_config (id, config, updated_at) VALUES (1, $1, NOW()) ON CONFLICT (id) DO UPDATE SET config = EXCLUDED.config, updated_at = NOW() RETURNING config",
      [config],
    );
    return NextResponse.json(rows[0].config);
  } catch (error) {
    console.error("No se pudo guardar la configuración:", error);
    return NextResponse.json({ error: "No se pudo guardar la configuración." }, { status: 500 });
  }
}
