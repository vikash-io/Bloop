import { NextRequest, NextResponse } from "next/server";
import {
  createSupabaseServerClient,
  createSupabaseServiceRoleClient,
} from "@/lib/supabase/server";
import { parseOrderSubmissionPayload } from "@/lib/orders/types";
import {
  CUSTOMER_ORDER_SELECT_COLUMNS,
  ORDER_ITEM_SELECT_COLUMNS,
  checkSharedOrderRateLimit,
  resolveOrderItemsFromCatalog,
} from "@/lib/orders/server";
import type {
  CustomerOrderItemRecord,
  CustomerOrderRecord,
} from "@/lib/orders/types";

interface CreateOrderRpcRow {
  order_id: string;
  order_number: string;
  status: string;
  subtotal_amount: number | string;
  total_amount: number | string;
  created_at: string;
  created: boolean;
}

export async function GET() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { ok: false, error: "Supabase client unavailable." },
      { status: 500 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { ok: false, error: "Authentication required." },
      { status: 401 }
    );
  }

  const { data: orderRows, error: ordersError } = await supabase
    .from("orders")
    .select(CUSTOMER_ORDER_SELECT_COLUMNS)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (ordersError) {
    return NextResponse.json(
      { ok: false, error: "Unable to load your orders right now." },
      { status: 502 }
    );
  }

  const orders = (orderRows ?? []) as CustomerOrderRecord[];
  if (orders.length === 0) {
    return NextResponse.json({ ok: true, orders: [] });
  }

  const orderIds = orders.map((order) => order.id);
  const { data: itemRows, error: itemsError } = await supabase
    .from("order_items")
    .select(ORDER_ITEM_SELECT_COLUMNS)
    .in("order_id", orderIds)
    .order("created_at", { ascending: true });

  if (itemsError) {
    return NextResponse.json(
      { ok: false, error: "Unable to load order items right now." },
      { status: 502 }
    );
  }

  const itemsByOrderId = new Map<string, CustomerOrderItemRecord[]>();
  for (const row of (itemRows ?? []) as CustomerOrderItemRecord[]) {
    const existing = itemsByOrderId.get(row.order_id) ?? [];
    existing.push(row);
    itemsByOrderId.set(row.order_id, existing);
  }

  const enrichedOrders = orders.map((order) => ({
    ...order,
    items: itemsByOrderId.get(order.id) ?? [],
  }));

  return NextResponse.json({ ok: true, orders: enrichedOrders });
}

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { ok: false, error: "Supabase client unavailable." },
      { status: 500 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { ok: false, error: "Authentication required." },
      { status: 401 }
    );
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, email")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile) {
    return NextResponse.json(
      { ok: false, error: "Customer profile record not found." },
      { status: 400 }
    );
  }

  const lockedAccountEmail = (user.email ?? profile.email ?? "").trim();

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = parseOrderSubmissionPayload(rawBody, lockedAccountEmail);
  if (!parsed.ok) {
    return NextResponse.json(
      { ok: false, error: parsed.error },
      { status: 400 }
    );
  }

  const submission = parsed.data;

  // Shared Postgres-backed rate limit & early idempotency check
  const rateCheck = await checkSharedOrderRateLimit(
    supabase,
    user.id,
    submission.idempotencyKey
  );

  if (rateCheck.kind === "error") {
    return NextResponse.json(
      { ok: false, error: rateCheck.error },
      { status: 502 }
    );
  }

  if (rateCheck.kind === "idempotent_hit") {
    const { data: itemRows } = await supabase
      .from("order_items")
      .select(ORDER_ITEM_SELECT_COLUMNS)
      .eq("order_id", rateCheck.existingOrder.id)
      .order("created_at", { ascending: true });

    return NextResponse.json(
      {
        ok: true,
        created: false,
        order: {
          ...rateCheck.existingOrder,
          items: (itemRows ?? []) as CustomerOrderItemRecord[],
        },
      },
      { status: 200 }
    );
  }

  if (rateCheck.kind === "rate_limited") {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Order request limit reached (maximum 5 requests per 10 minutes). Please wait before submitting another order.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateCheck.retryAfterSeconds),
        },
      }
    );
  }

  // Server-authoritative product, availability, and variant validation
  const catalogResult = await resolveOrderItemsFromCatalog(
    supabase,
    submission.items
  );

  if (!catalogResult.ok) {
    return NextResponse.json(
      { ok: false, error: catalogResult.error },
      { status: catalogResult.status }
    );
  }

  const serviceClient = createSupabaseServiceRoleClient();
  if (!serviceClient) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Order submission service is not configured on the server yet.",
      },
      { status: 503 }
    );
  }

  const { data: rpcData, error: rpcError } = await serviceClient.rpc(
    "create_order_request",
    {
      p_user_id: user.id,
      p_idempotency_key: submission.idempotencyKey,
      p_customer_name: submission.customerName,
      p_customer_email: submission.customerEmail,
      p_customer_phone: submission.customerPhone,
      p_shipping_address_line1: submission.shippingAddressLine1,
      p_shipping_address_line2: submission.shippingAddressLine2,
      p_shipping_city: submission.shippingCity,
      p_shipping_state: submission.shippingState,
      p_shipping_postal_code: submission.shippingPostalCode,
      p_shipping_country: submission.shippingCountry,
      p_customer_notes: submission.customerNotes,
      p_items: catalogResult.items,
    }
  );

  if (rpcError) {
    if (rpcError.code === "P0002") {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Order request limit reached (maximum 5 requests per 10 minutes). Please wait before submitting another order.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": "600",
          },
        }
      );
    }

    const isCustomValidationError = rpcError.code === "22023";
    const isConstraintError =
      rpcError.code === "23514" || rpcError.code === "23503";

    return NextResponse.json(
      {
        ok: false,
        error: isCustomValidationError
          ? rpcError.message
          : isConstraintError
            ? "Invalid order details. Please check your contact and delivery fields."
            : "Unable to submit order request right now.",
      },
      { status: isCustomValidationError || isConstraintError ? 400 : 502 }
    );
  }

  const rpcRow = (
    Array.isArray(rpcData) ? rpcData[0] : rpcData
  ) as CreateOrderRpcRow | undefined;

  if (!rpcRow?.order_id) {
    return NextResponse.json(
      { ok: false, error: "Order creation returned an unexpected response." },
      { status: 502 }
    );
  }

  // Re-fetch created order & items through the customer's RLS-enforced client (excludes admin_notes)
  const { data: orderRow } = await supabase
    .from("orders")
    .select(CUSTOMER_ORDER_SELECT_COLUMNS)
    .eq("id", rpcRow.order_id)
    .eq("user_id", user.id)
    .maybeSingle();

  const { data: itemRows } = await supabase
    .from("order_items")
    .select(ORDER_ITEM_SELECT_COLUMNS)
    .eq("order_id", rpcRow.order_id)
    .order("created_at", { ascending: true });

  const responseOrder = orderRow
    ? {
        ...(orderRow as CustomerOrderRecord),
        items: (itemRows ?? []) as CustomerOrderItemRecord[],
      }
    : {
        id: rpcRow.order_id,
        order_number: rpcRow.order_number,
        status: rpcRow.status,
        subtotal_amount: rpcRow.subtotal_amount,
        total_amount: rpcRow.total_amount,
        created_at: rpcRow.created_at,
        items: (itemRows ?? []) as CustomerOrderItemRecord[],
      };

  return NextResponse.json(
    {
      ok: true,
      created: Boolean(rpcRow.created),
      order: responseOrder,
    },
    { status: rpcRow.created ? 201 : 200 }
  );
}
