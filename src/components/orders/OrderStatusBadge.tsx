import React from "react";
import { ORDER_STATUS_META, type OrderStatus } from "@/lib/orders/types";

const STATUS_STYLE_MAP: Record<OrderStatus, string> = {
  pending: "border-[#B84A1E]/40 bg-[#E87545]/10 text-[#B84A1E]",
  under_review: "border-[#17212B]/30 bg-[#E8D9C5]/70 text-[#17212B]",
  confirmed: "border-[#15803D]/35 bg-[#15803D]/10 text-[#15803D]",
  processing: "border-[#17212B]/30 bg-[#17212B]/5 text-[#17212B]",
  shipped: "border-[#0369A1]/35 bg-[#0369A1]/10 text-[#0369A1]",
  delivered: "border-[#15803D]/40 bg-[#15803D]/15 text-[#15803D]",
  cancelled: "border-[#B91C1C]/35 bg-[#B91C1C]/10 text-[#B91C1C]",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const meta = ORDER_STATUS_META[status] ?? {
    label: status,
    description: "",
  };
  const style =
    STATUS_STYLE_MAP[status] ??
    "border-[#DDD4C6] bg-[#F5F1E9] text-[#17212B]";

  return (
    <span
      className={`inline-flex items-center border px-2.5 py-1 font-[family-name:var(--font-mono)] text-[11px] font-semibold tracking-wider uppercase ${style}`}
    >
      {meta.label}
    </span>
  );
}
