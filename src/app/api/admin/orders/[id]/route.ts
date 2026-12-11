import { NextRequest, NextResponse } from "next/server";
import { verifyAdminApiSession } from "@/lib/auth/server";
import {
  ADMIN_ORDER_SELECT_COLUMNS,
  isOrderStatus,
  type AdminOrderRecord,
} from "@/lib/orders/admin";
import { ORDER_ITEM_SELECT_COLUMNS } from "@/lib/orders/server";
import {
  isValidUuid,
  type CustomerOrderItemRecord,
} from "@/lib/orders/types";

interface AdminOrderPatchBody {
  status?: unknown;
  adminNotes?: unknown;
  expectedUpdatedAt?: unknown;
}

function normalizeNotesWithoutTruncating(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, "")
    .trim();
}

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAdminApiSession();
  if (!auth.authorized) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status }
    );
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { ok: false, error: "Invalid order ID." },
      { status: 400 }
    );
  }

  const { data: orderRow, error: orderError } = await auth.supabase
    .from("orders")
    .select(ADMIN_ORDER_SELECT_COLUMNS)
    .eq("id", id)
    .maybeSingle();

  if (orderError) {
    return NextResponse.json(
      { ok: false, error: "Unable to load order details." },
      { status: 502 }
    );
  }

  if (!orderRow) {
    return NextResponse.json(
      { ok: false, error: "Order not found." },
      { status: 404 }
    );
  }

  const { data: itemRows, error: itemsError } = await auth.supabase
    .from("order_items")
    .select(ORDER_ITEM_SELECT_COLUMNS)
    .eq("order_id", id)
    .order("created_at", { ascending: true });

  if (itemsError) {
    return NextResponse.json(
      { ok: false, error: "Unable to load order items." },
      { status: 502 }
    );
  }

  return NextResponse.json({
    ok: true,
    order: {
      ...(orderRow as AdminOrderRecord),
      items: (itemRows ?? []) as CustomerOrderItemRecord[],
    },
  });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await verifyAdminApiSession();
  if (!auth.authorized) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status }
    );
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { ok: false, error: "Invalid order ID." },
      { status: 400 }
    );
  }

  let body: AdminOrderPatchBody;
  try {
    body = (await request.json()) as AdminOrderPatchBody;
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  if (!isOrderStatus(body.status)) {
    return NextResponse.json(
      { ok: false, error: "Invalid order status value." },
      { status: 400 }
    );
  }

  const expectedUpdatedAt =
    typeof body.expectedUpdatedAt === "string"
      ? body.expectedUpdatedAt.trim()
      : "";
  if (!expectedUpdatedAt || Number.isNaN(Date.parse(expectedUpdatedAt))) {
    return NextResponse.json(
      {
        ok: false,
        error: "A valid expectedUpdatedAt timestamp is required.",
      },
      { status: 400 }
    );
  }

  let nextAdminNotes: string | undefined;
  if (body.adminNotes !== undefined) {
    if (typeof body.adminNotes !== "string") {
      return NextResponse.json(
        { ok: false, error: "Admin notes must be a string." },
        { status: 400 }
      );
    }

    const normalized = normalizeNotesWithoutTruncating(body.adminNotes);
    if (normalized.length > 1000) {
      return NextResponse.json(
        {
          ok: false,
          error: "Internal admin notes must be 1,000 characters or fewer.",
        },
        { status: 400 }
      );
    }
    nextAdminNotes = normalized;
  }

  const updatePayload: { status: string; admin_notes?: string } = {
    status: body.status,
  };
  if (nextAdminNotes !== undefined) {
    updatePayload.admin_notes = nextAdminNotes;
  }

  // Only update permitted columns: status and (when provided) admin_notes.
  // Optimistic lock checks updated_at; set_orders_updated_at trigger bumps it on commit.
  const { data: updatedRow, error: updateError } = await auth.supabase
    .from("orders")
    .update(updatePayload)
    .eq("id", id)
    .eq("updated_at", expectedUpdatedAt)
    .select(ADMIN_ORDER_SELECT_COLUMNS)
    .maybeSingle();

  if (updateError) {
    return NextResponse.json(
      { ok: false, error: "Unable to update order right now." },
      { status: 502 }
    );
  }

  if (!updatedRow) {
    const { data: existingRow, error: lookupError } = await auth.supabase
      .from("orders")
      .select("id")
      .eq("id", id)
      .maybeSingle();

    if (lookupError) {
      return NextResponse.json(
        { ok: false, error: "Unable to verify order state." },
        { status: 502 }
      );
    }

    if (existingRow) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "This order was modified by another admin. Please refresh to load the latest state before saving.",
        },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { ok: false, error: "Order not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    ok: true,
    order: updatedRow as AdminOrderRecord,
  });
}
