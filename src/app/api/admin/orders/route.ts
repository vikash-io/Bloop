import { NextRequest, NextResponse } from "next/server";
import { verifyAdminApiSession } from "@/lib/auth/server";
import { queryAdminOrders } from "@/lib/orders/admin";

export async function GET(request: NextRequest) {
  const auth = await verifyAdminApiSession();
  if (!auth.authorized) {
    return NextResponse.json(
      { ok: false, error: auth.error },
      { status: auth.status }
    );
  }

  const sp = request.nextUrl.searchParams;
  const pageNum = Number(sp.get("page") ?? "1");
  const pageSizeNum = Number(sp.get("pageSize") ?? "15");

  const result = await queryAdminOrders(auth.supabase, {
    q: sp.get("q") ?? "",
    status: sp.get("status") ?? "all",
    from: sp.get("from") ?? "",
    to: sp.get("to") ?? "",
    sort: sp.get("sort") ?? "newest",
    page: Number.isFinite(pageNum) ? pageNum : 1,
    pageSize: Number.isFinite(pageSizeNum) ? pageSizeNum : 15,
  });

  if (result.error) {
    return NextResponse.json(
      { ok: false, error: result.error },
      { status: 502 }
    );
  }

  return NextResponse.json({
    ok: true,
    orders: result.orders,
    totalCount: result.totalCount,
    page: result.page,
    pageSize: result.pageSize,
    totalPages: result.totalPages,
    counts: result.counts,
  });
}
