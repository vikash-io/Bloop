import { NextRequest, NextResponse } from "next/server";
import {
  createSupabaseServerClient,
  createSupabaseServiceRoleClient,
} from "@/lib/supabase/server";
import { CUSTOMER_ORDER_SELECT_COLUMNS } from "@/lib/orders/server";
import {
  ORDER_STATUS_META,
  isValidUuid,
  type CustomerOrderRecord,
  type OrderStatus,
} from "@/lib/orders/types";

interface CancelOrderRpcRow {
  cancelled: boolean;
  reason: "cancelled" | "not_found" | "not_pending";
  order_id: string | null;
  order_number: string | null;
  status: OrderStatus | null;
  updated_at: string | null;
}

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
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

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { ok: false, error: "Invalid order ID." },
      { status: 400 }
    );
  }

  const serviceClient = createSupabaseServiceRoleClient();
  if (!serviceClient) {
    return NextResponse.json(
      {
        ok: false,
        error: "Order cancellation service is not configured on the server.",
      },
      { status: 503 }
    );
  }

  // Never trust browser-supplied user_id or status; pass verified session user.id only.
  const { data: rpcData, error: rpcError } = await serviceClient.rpc(
    "cancel_customer_order",
    {
      p_order_id: id,
      p_user_id: user.id,
    }
  );

  if (rpcError) {
    return NextResponse.json(
      { ok: false, error: "Unable to cancel this order right now." },
      { status: 502 }
    );
  }

  const rpcRow = (
    Array.isArray(rpcData) ? rpcData[0] : rpcData
  ) as CancelOrderRpcRow | undefined;

  if (!rpcRow) {
    return NextResponse.json(
      { ok: false, error: "Unexpected response from cancellation service." },
      { status: 502 }
    );
  }

  if (rpcRow.reason === "not_found") {
    return NextResponse.json(
      { ok: false, error: "Order not found." },
      { status: 404 }
    );
  }

  if (rpcRow.reason === "not_pending") {
    const currentLabel =
      rpcRow.status && ORDER_STATUS_META[rpcRow.status]
        ? ORDER_STATUS_META[rpcRow.status].label
        : rpcRow.status ?? "updated";

    return NextResponse.json(
      {
        ok: false,
        error: `This order can no longer be cancelled because its status is already "${currentLabel}".`,
        currentStatus: rpcRow.status,
      },
      { status: 409 }
    );
  }

  // Re-fetch through customer's RLS-enforced client (excludes admin_notes).
  const { data: updatedOrder } = await supabase
    .from("orders")
    .select(CUSTOMER_ORDER_SELECT_COLUMNS)
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  return NextResponse.json({
    ok: true,
    order: (updatedOrder as CustomerOrderRecord | null) ?? {
      id: rpcRow.order_id ?? id,
      order_number: rpcRow.order_number ?? "",
      status: "cancelled" as OrderStatus,
      updated_at: rpcRow.updated_at ?? "",
    },
  });
}
