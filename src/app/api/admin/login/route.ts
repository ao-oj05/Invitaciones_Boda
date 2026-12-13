import { NextResponse } from "next/server";
import { clearAdminSession, createAdminSession, isAdmin } from "@/lib/admin-auth";

export async function GET() {
  return NextResponse.json({ authenticated: await isAdmin() });
}

export async function POST(request: Request) {
  const pin = process.env.ADMIN_PIN;
  if (!pin || !process.env.SESSION_SECRET) {
    return NextResponse.json({ error: "Configura ADMIN_PIN y SESSION_SECRET en el entorno." }, { status: 503 });
  }
  const { pin: submitted } = await request.json();
  if (typeof submitted !== "string" || submitted !== pin) {
    return NextResponse.json({ error: "El PIN no es correcto." }, { status: 401 });
  }
  await createAdminSession();
  return NextResponse.json({ authenticated: true });
}

export async function DELETE() {
  await clearAdminSession();
  return NextResponse.json({ authenticated: false });
}
