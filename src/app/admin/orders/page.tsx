import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdminSession } from "@/lib/auth/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { queryAdminOrders } from "@/lib/orders/admin";
import { AdminAccessDenied } from "@/components/admin/AdminAccessDenied";
import { AdminOrdersClient } from "@/components/admin/AdminOrdersClient";

export const metadata: Metadata = {
  title: "Admin Orders | ITZU",
  description: "Server-verified order request management for ITZU administrators.",
};

async function AdminOrdersGate() {
  const result = await requireAdminSession("/admin/orders");

  if (!result.authorized) {
    return (
      <AdminAccessDenied
        email={result.session.user.email}
        role={result.session.profile?.role}
      />
    );
  }

  const supabase = await createSupabaseServerClient();
  const initialData = supabase
    ? await queryAdminOrders(supabase, { sort: "newest", page: 1, pageSize: 15 })
    : {
        orders: [],
        totalCount: 0,
        page: 1,
        pageSize: 15,
        totalPages: 1,
        counts: {
          total: 0,
          pending: 0,
          under_review: 0,
          confirmed: 0,
          processing: 0,
          shipped: 0,
          delivered: 0,
          cancelled: 0,
        },
        error: "Supabase server client unavailable.",
      };

  return (
    <AdminOrdersClient
      adminEmail={result.session.profile?.email || result.session.user.email || ""}
      initialData={initialData}
    />
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F5F1E9] pt-24 text-sm font-medium text-[#555E67]">
          Verifying administrator session...
        </div>
      }
    >
      <AdminOrdersGate />
    </Suspense>
  );
}
