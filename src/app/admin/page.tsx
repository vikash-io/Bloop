import { Suspense } from "react";
import type { Metadata } from "next";
import { requireAdminSession, type UserProfile } from "@/lib/auth/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { loadAdminProductsAndMedia } from "@/lib/admin/products";
import {
  queryAdminOrderCounts,
  type AdminOrderStatusCounts,
} from "@/lib/orders/admin";
import type { BloopProduct, ProductMediaRow } from "@/data/products";
import { AdminAccessDenied } from "@/components/admin/AdminAccessDenied";
import {
  AdminDashboardClient,
  type AdminSectionId,
  type AdminSupportRow,
} from "@/components/admin/AdminDashboardClient";

export const metadata: Metadata = {
  title: "Admin Operations | ITZU",
  description: "Server-verified operations studio for ITZU.",
};

const VALID_TABS = new Set<AdminSectionId>([
  "overview",
  "products",
  "media",
  "categories",
  "orders",
  "customers",
  "support",
  "homepage",
  "about",
  "settings",
]);

interface AdminPageProps {
  searchParams?: Promise<{ tab?: string }>;
}

async function AdminGate({ searchParams }: AdminPageProps) {
  const sp = searchParams ? await searchParams : undefined;
  const requestedTab = sp?.tab;
  const initialTab: AdminSectionId =
    requestedTab && VALID_TABS.has(requestedTab as AdminSectionId)
      ? (requestedTab as AdminSectionId)
      : "overview";

  const result = await requireAdminSession("/admin");

  if (!result.authorized) {
    return (
      <AdminAccessDenied
        email={result.session.user.email}
        role={result.session.profile?.role}
      />
    );
  }

  const supabase = await createSupabaseServerClient();
  let initialProducts: BloopProduct[] = [];
  let initialMedia: ProductMediaRow[] = [];
  let mediaTableReady = false;
  let initialProfiles: UserProfile[] = result.session.profile
    ? [result.session.profile]
    : [];
  let profilesRlsReadable = false;
  let initialSupportRequests: AdminSupportRow[] = [];
  let supportRlsReadable = false;
  let initialOrderCounts: AdminOrderStatusCounts = {
    total: 0,
    pending: 0,
    under_review: 0,
    confirmed: 0,
    processing: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
  };

  if (supabase) {
    const catalog = await loadAdminProductsAndMedia(supabase);
    initialProducts = catalog.products;
    initialMedia = catalog.media;
    mediaTableReady = catalog.mediaTableReady;

    initialOrderCounts = await queryAdminOrderCounts(supabase);

    const { data: profileRows, error: profileListError } = await supabase
      .from("profiles")
      .select("id, full_name, email, role, created_at, updated_at")
      .order("created_at", { ascending: false });

    if (!profileListError && profileRows && profileRows.length > 0) {
      initialProfiles = profileRows as UserProfile[];
      profilesRlsReadable = profileRows.some(
        (row) => row.id !== result.session.user.id
      );
    }

    const { data: supportRows, error: supportError } = await supabase
      .from("support_requests")
      .select("id, name, email, product_slug, topic, message, created_at")
      .order("created_at", { ascending: false })
      .limit(50);

    if (!supportError && supportRows) {
      initialSupportRequests = supportRows as AdminSupportRow[];
      supportRlsReadable = true;
    }
  }

  if (!result.session.profile) {
    return (
      <main className="min-h-screen bg-[#F5F1E9] pt-36 pb-24 text-[#17212B]">
        <div className="mx-auto max-w-2xl px-6">
          <div className="rounded-3xl border border-[#DDD4C6] bg-white p-8">
            <h1 className="font-display text-2xl font-semibold">
              Profile unavailable
            </h1>
            <p className="mt-2 text-sm text-[#555E67]">
              Unable to load verified admin profile record.
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <AdminDashboardClient
      adminProfile={result.session.profile}
      initialTab={initialTab}
      initialProducts={initialProducts}
      initialMedia={initialMedia}
      mediaTableReady={mediaTableReady}
      initialProfiles={initialProfiles}
      profilesRlsReadable={profilesRlsReadable}
      initialSupportRequests={initialSupportRequests}
      supportRlsReadable={supportRlsReadable}
      initialOrderCounts={initialOrderCounts}
    />
  );
}

export default function AdminPage({ searchParams }: AdminPageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F5F1E9] pt-24 text-sm font-medium text-[#555E67]">
          Verifying administrator session...
        </div>
      }
    >
      <AdminGate searchParams={searchParams} />
    </Suspense>
  );
}
