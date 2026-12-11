import { NextRequest, NextResponse } from "next/server";
import { createSupabasePublicClient } from "@/lib/supabase/server";

interface SupportPayload {
  name?: unknown;
  email?: unknown;
  productSlug?: unknown;
  topic?: unknown;
  message?: unknown;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: NextRequest) {
  let body: SupportPayload;
  try {
    body = (await request.json()) as SupportPayload;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const productSlug =
    typeof body.productSlug === "string" && body.productSlug.trim()
      ? body.productSlug.trim().slice(0, 64)
      : "general";
  const topic =
    typeof body.topic === "string" && body.topic.trim()
      ? body.topic.trim().slice(0, 120)
      : "General Enquiry";
  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (!name || name.length > 120) {
    return NextResponse.json(
      { ok: false, error: "Please provide a valid name (1–120 characters)." },
      { status: 400 }
    );
  }
  if (!email || email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return NextResponse.json(
      { ok: false, error: "Please provide a valid email address." },
      { status: 400 }
    );
  }
  if (!message || message.length > 2000) {
    return NextResponse.json(
      { ok: false, error: "Please provide a valid message (1–2000 characters)." },
      { status: 400 }
    );
  }

  const supabase = createSupabasePublicClient();
  if (!supabase) {
    return NextResponse.json(
      { ok: false, error: "Supabase client is not configured." },
      { status: 500 }
    );
  }

  const { error } = await supabase.from("support_requests").insert({
    name,
    email,
    product_slug: productSlug,
    topic,
    message,
  });

  if (error) {
    if (error.code === "PGRST205" || error.code === "42P01") {
      return NextResponse.json({
        ok: true,
        persisted: false,
        reason: "TABLE_NOT_CREATED",
      });
    }

    return NextResponse.json(
      {
        ok: false,
        error: "Unable to save support request to Supabase right now.",
      },
      { status: 502 }
    );
  }

  return NextResponse.json({ ok: true, persisted: true }, { status: 201 });
}
