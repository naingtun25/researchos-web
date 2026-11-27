import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  const required = Boolean(process.env.RESEARCHOS_PASSCODE?.trim());
  return NextResponse.json({ passcodeRequired: required });
}

export async function POST(req: NextRequest) {
  const expected = process.env.RESEARCHOS_PASSCODE?.trim();
  if (!expected) {
    return NextResponse.json({ ok: true });
  }
  const body = await req.json().catch(() => ({}));
  const provided = typeof body?.passcode === "string" ? body.passcode.trim() : "";
  if (provided === expected) {
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ ok: false, error: "Invalid passcode" }, { status: 401 });
}
