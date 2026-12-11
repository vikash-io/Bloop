import type { SupabaseClient } from "@supabase/supabase-js";
import {
  ORDER_STATUSES,
  type CustomerOrderItemRecord,
  type CustomerOrderRecord,
  type OrderStatus,
} from "@/lib/orders/types";

export const ADMIN_ORDER_SELECT_COLUMNS =
  "id, order_number, user_id, customer_name, customer_email, customer_phone, shipping_address_line1, shipping_address_line2, shipping_city, shipping_state, shipping_postal_code, shipping_country, subtotal_amount, total_amount, status, customer_notes, admin_notes, created_at, updated_at";

export interface AdminOrderRecord extends CustomerOrderRecord {
  admin_notes: string;
}

export interface AdminOrderWithItems extends AdminOrderRecord {
  items: CustomerOrderItemRecord[];
}

export interface AdminOrderStatusCounts {
  total: number;
  pending: number;
  under_review: number;
  confirmed: number;
  processing: number;
  shipped: number;
  delivered: number;
  cancelled: number;
}

export interface AdminOrderQueryParams {
  q?: string;
  status?: string;
  from?: string;
  to?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
}

export interface AdminOrderQueryResult {
  orders: AdminOrderRecord[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
  counts: AdminOrderStatusCounts;
  error?: string;
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isOrderStatus(value: unknown): value is OrderStatus {
  return (
    typeof value === "string" &&
    (ORDER_STATUSES as readonly string[]).includes(value)
  );
}

/**
 * Strips PostgREST filter syntax characters so search terms cannot alter `.or(...)` logic.
 */
function sanitizeSearchTerm(raw: string | undefined): string {
  if (!raw) return "";
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .replace(/[,()*%\\]/g, " ")
    .trim()
    .slice(0, 80);
}

export async function queryAdminOrderCounts(
  supabase: SupabaseClient
): Promise<AdminOrderStatusCounts> {
  const emptyCounts: AdminOrderStatusCounts = {
    total: 0,
    pending: 0,
    under_review: 0,
    confirmed: 0,
    processing: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
  };

  const totalPromise = supabase
    .from("orders")
    .select("id", { count: "exact", head: true });

  const statusPromises = ORDER_STATUSES.map((status) =>
    supabase
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("status", status)
  );

  const [totalRes, ...statusResults] = await Promise.all([
    totalPromise,
    ...statusPromises,
  ]);

  if (!totalRes.error && typeof totalRes.count === "number") {
    emptyCounts.total = totalRes.count;
  }

  ORDER_STATUSES.forEach((status, index) => {
    const res = statusResults[index];
    if (!res.error && typeof res.count === "number") {
      emptyCounts[status] = res.count;
    }
  });

  return emptyCounts;
}

export async function queryAdminOrders(
  supabase: SupabaseClient,
  params: AdminOrderQueryParams
): Promise<AdminOrderQueryResult> {
  const pageSize = Math.max(1, Math.min(50, Math.round(params.pageSize ?? 15)));
  const requestedPage = Math.max(1, Math.round(params.page ?? 1));
  const searchTerm = sanitizeSearchTerm(params.q);
  const statusFilter =
    params.status && isOrderStatus(params.status) ? params.status : "all";
  const sortAsc = params.sort === "oldest";
  const fromDate =
    params.from && DATE_PATTERN.test(params.from) ? params.from : "";
  const toDate = params.to && DATE_PATTERN.test(params.to) ? params.to : "";

  const counts = await queryAdminOrderCounts(supabase);

  let countQuery = supabase
    .from("orders")
    .select("id", { count: "exact", head: true });

  if (statusFilter !== "all") {
    countQuery = countQuery.eq("status", statusFilter);
  }
  if (fromDate) {
    countQuery = countQuery.gte("created_at", `${fromDate}T00:00:00.000Z`);
  }
  if (toDate) {
    countQuery = countQuery.lte("created_at", `${toDate}T23:59:59.999Z`);
  }
  if (searchTerm) {
    const pattern = `%${searchTerm}%`;
    countQuery = countQuery.or(
      `order_number.ilike.${pattern},customer_name.ilike.${pattern},customer_email.ilike.${pattern}`
    );
  }

  const { count, error: countError } = await countQuery;

  if (countError) {
    return {
      orders: [],
      totalCount: 0,
      page: 1,
      pageSize,
      totalPages: 1,
      counts,
      error: "Unable to load orders from Supabase.",
    };
  }

  const totalCount = typeof count === "number" ? count : 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const clampedPage = totalCount === 0 ? 1 : Math.min(requestedPage, totalPages);

  if (totalCount === 0) {
    return {
      orders: [],
      totalCount: 0,
      page: 1,
      pageSize,
      totalPages: 1,
      counts,
    };
  }

  let query = supabase
    .from("orders")
    .select(ADMIN_ORDER_SELECT_COLUMNS);

  if (statusFilter !== "all") {
    query = query.eq("status", statusFilter);
  }

  if (fromDate) {
    query = query.gte("created_at", `${fromDate}T00:00:00.000Z`);
  }

  if (toDate) {
    query = query.lte("created_at", `${toDate}T23:59:59.999Z`);
  }

  if (searchTerm) {
    const pattern = `%${searchTerm}%`;
    query = query.or(
      `order_number.ilike.${pattern},customer_name.ilike.${pattern},customer_email.ilike.${pattern}`
    );
  }

  query = query.order("created_at", { ascending: sortAsc });

  const fromOffset = (clampedPage - 1) * pageSize;
  const toOffset = fromOffset + pageSize - 1;
  query = query.range(fromOffset, toOffset);

  const { data, error } = await query;

  if (error) {
    return {
      orders: [],
      totalCount: 0,
      page: 1,
      pageSize,
      totalPages: 1,
      counts,
      error: "Unable to load orders from Supabase.",
    };
  }

  return {
    orders: (data ?? []) as AdminOrderRecord[],
    totalCount,
    page: clampedPage,
    pageSize,
    totalPages,
    counts,
  };
}
