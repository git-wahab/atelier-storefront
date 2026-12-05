import { NextResponse } from "next/server";

/**
 * Receives the contact form while no API is configured, during design work.
 *
 * With `NEXT_PUBLIC_API_URL` set the form posts straight to the admin's
 * `POST /contact` instead, which stores the message on its Messages screen
 * and emails the staff — see `sendContactMessage` in `lib/api.ts`. This route
 * only validates the fields and logs them on the server.
 */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    // `null`, a bare number and a bare string are all valid JSON but carry no
    // fields. Reject them here instead of throwing on property access below.
    if (parsed === null || typeof parsed !== "object") throw new Error("not an object");
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request" }, { status: 400 });
  }

  const name = String(body.name ?? "").trim();
  const email = String(body.email ?? "").trim();
  const message = String(body.message ?? "").trim();

  if (!name || !email.includes("@") || !message) {
    return NextResponse.json({ ok: false, error: "Missing fields" }, { status: 400 });
  }

  console.log("[contact]", { name, email, topic: body.topic, order: body.order, message });

  return NextResponse.json({ ok: true });
}
