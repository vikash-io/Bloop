"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  type BloopProduct,
  type ProductMediaRow,
  sortProductMediaRows,
} from "@/data/products";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
]);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

interface AdminMediaManagerProps {
  products: BloopProduct[];
  initialMedia: ProductMediaRow[];
  initialTableReady: boolean;
  onMediaSync?: (nextMedia: ProductMediaRow[]) => void;
}

export function AdminMediaManager({
  products,
  initialMedia,
  initialTableReady,
  onMediaSync,
}: AdminMediaManagerProps) {
  const [mediaItems, setMediaItems] = useState<ProductMediaRow[]>(() =>
    sortProductMediaRows(initialMedia)
  );
  const [tableReady, setTableReady] = useState(initialTableReady);
  const [loadingList, setLoadingList] = useState(false);

  // Filter & upload/replace form state
  const [filterProductId, setFilterProductId] = useState<string>("all");
  const [selectedProductId, setSelectedProductId] = useState<string>(
    products[0]?.id ?? ""
  );
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const selectedFile = selectedFiles[0] ?? null;
  const [altText, setAltText] = useState("");
  const [isPrimary, setIsPrimary] = useState(false);
  const [replaceTarget, setReplaceTarget] = useState<ProductMediaRow | null>(
    null
  );

  // Upload & mutation state
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [altDrafts, setAltDrafts] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const productSelectId = useId();
  const fileInputId = useId();
  const altInputId = useId();
  const primaryCheckboxId = useId();

  // Keep selectedProductId valid if product list updates
  const effectiveProductId =
    products.some((p) => p.id === selectedProductId)
      ? selectedProductId
      : (products[0]?.id ?? "");

  // Clean up object URLs on preview change or unmount
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const productNameById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const product of products) {
      map[product.id] = product.name;
    }
    return map;
  }, [products]);

  const commitMediaList = (nextRows: ProductMediaRow[]) => {
    const sorted = sortProductMediaRows(nextRows);
    setMediaItems(sorted);
    onMediaSync?.(sorted);
  };

  const handleRefreshMedia = async () => {
    setLoadingList(true);
    setErrorMessage(null);
    try {
      const response = await fetch("/api/admin/media", { method: "GET" });
      const data = (await response.json()) as {
        ok?: boolean;
        tableReady?: boolean;
        media?: ProductMediaRow[];
        error?: string;
      };
      if (!response.ok || !data.ok) {
        setErrorMessage(data.error ?? "Failed to sync media list.");
        return;
      }
      setTableReady(Boolean(data.tableReady));
      commitMediaList(data.media ?? []);
      setNotice("Media metadata synced with Supabase.");
    } catch {
      setErrorMessage("Network error while syncing media metadata.");
    } finally {
      setLoadingList(false);
    }
  };

  const resetFileSelection = () => {
    setSelectedFiles([]);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMessage(null);
    setNotice(null);
    const rawFiles = Array.from(event.target.files ?? []);
    if (rawFiles.length === 0) {
      resetFileSelection();
      return;
    }

    const candidates = replaceTarget ? [rawFiles[0]] : rawFiles;
    const valid: File[] = [];
    const errors: string[] = [];

    for (const file of candidates) {
      if (!ALLOWED_MIME_TYPES.has(file.type)) {
        errors.push(`${file.name} (unsupported type)`);
        continue;
      }
      if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
        errors.push(`${file.name} (exceeds 5 MB)`);
        continue;
      }
      valid.push(file);
    }

    if (errors.length > 0) {
      setErrorMessage(
        `Skipped invalid file(s): ${errors.join(", ")}. Allowed: JPEG, PNG, WebP, AVIF up to 5 MB.`
      );
    }

    if (valid.length === 0) {
      resetFileSelection();
      return;
    }

    setSelectedFiles(valid);
    setPreviewUrl(URL.createObjectURL(valid[0]));
  };

  const startReplace = (item: ProductMediaRow) => {
    setReplaceTarget(item);
    setSelectedProductId(item.product_id);
    setAltText(item.alt_text);
    setIsPrimary(item.is_primary);
    setErrorMessage(null);
    setNotice(null);
    resetFileSelection();
    fileInputRef.current?.focus();
  };

  const cancelReplace = () => {
    setReplaceTarget(null);
    setAltText("");
    setIsPrimary(false);
    resetFileSelection();
  };

  const handleUploadSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setNotice(null);
    setErrorMessage(null);

    if (!effectiveProductId) {
      setErrorMessage("Create or select a product before uploading media.");
      return;
    }
    if (selectedFiles.length === 0) {
      setErrorMessage("Choose one or more image files to upload.");
      return;
    }

    setUploading(true);
    setUploadProgress(5);

    try {
      let workingMedia = [...mediaItems];
      let uploadedCount = 0;
      const uploadErrors: string[] = [];

      for (let i = 0; i < selectedFiles.length; i += 1) {
        const currentFile = selectedFiles[i];
        const formData = new FormData();
        formData.append("file", currentFile);
        formData.append("productId", effectiveProductId);
        formData.append(
          "altText",
          selectedFiles.length > 1 && altText.trim()
            ? `${altText.trim()} (${i + 1})`
            : altText.trim()
        );
        formData.append(
          "isPrimary",
          String(replaceTarget ? isPrimary : isPrimary && i === 0)
        );
        if (replaceTarget && i === 0) {
          formData.append("replaceMediaId", replaceTarget.id);
        }

        setUploadProgress(5);
        const result = await new Promise<{
          status: number;
          body: {
            ok?: boolean;
            media?: ProductMediaRow;
            error?: string;
            replaced?: boolean;
          };
        }>((resolve, reject) => {
          const xhr = new XMLHttpRequest();
          xhr.open("POST", "/api/admin/media");

          xhr.upload.onprogress = (progressEvent) => {
            if (progressEvent.lengthComputable && progressEvent.total > 0) {
              const pct = Math.min(
                95,
                Math.round((progressEvent.loaded / progressEvent.total) * 100)
              );
              setUploadProgress(pct);
            }
          };

          xhr.onload = () => {
            setUploadProgress(100);
            try {
              const parsed = JSON.parse(xhr.responseText) as {
                ok?: boolean;
                media?: ProductMediaRow;
                error?: string;
                replaced?: boolean;
              };
              resolve({ status: xhr.status, body: parsed });
            } catch {
              reject(new Error("Invalid JSON response from media upload API."));
            }
          };

          xhr.onerror = () => {
            reject(new Error("Network error during upload."));
          };

          xhr.send(formData);
        });

        if (
          result.status < 200 ||
          result.status >= 300 ||
          !result.body.ok ||
          !result.body.media
        ) {
          uploadErrors.push(
            `${currentFile.name}: ${result.body.error ?? "Upload failed."}`
          );
          continue;
        }

        const saved = result.body.media;
        setTableReady(true);
        uploadedCount += 1;

        workingMedia = replaceTarget
          ? workingMedia.map((item) => {
              if (item.id === saved.id) return saved;
              if (saved.is_primary && item.product_id === saved.product_id) {
                return { ...item, is_primary: false };
              }
              return item;
            })
          : [
              ...workingMedia.map((item) =>
                saved.is_primary && item.product_id === saved.product_id
                  ? { ...item, is_primary: false }
                  : item
              ),
              saved,
            ];
      }

      if (uploadedCount > 0) {
        commitMediaList(workingMedia);
        setNotice(
          replaceTarget
            ? "Product image replaced and synced to Supabase Storage."
            : `Uploaded ${uploadedCount} image${uploadedCount > 1 ? "s" : ""} to Supabase Storage.`
        );
        setReplaceTarget(null);
        setAltText("");
        setIsPrimary(false);
        resetFileSelection();
      }

      if (uploadErrors.length > 0) {
        setErrorMessage(uploadErrors.join(" · "));
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Upload failed unexpectedly."
      );
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handlePatchMedia = async (
    item: ProductMediaRow,
    patch: { productId?: string; altText?: string; isPrimary?: boolean },
    successText: string
  ) => {
    setBusyId(item.id);
    setErrorMessage(null);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/media", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, ...patch }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        media?: ProductMediaRow;
        error?: string;
      };
      if (!response.ok || !data.ok || !data.media) {
        setErrorMessage(data.error ?? "Could not update media metadata.");
        return;
      }

      const updatedItem = data.media;
      const next = mediaItems.map((row) => {
        if (row.id === updatedItem.id) return updatedItem;
        if (updatedItem.is_primary && row.product_id === updatedItem.product_id) {
          return { ...row, is_primary: false };
        }
        return row;
      });
      commitMediaList(next);
      setNotice(successText);
    } catch {
      setErrorMessage("Network error while updating media.");
    } finally {
      setBusyId(null);
    }
  };

  const handleReorder = async (item: ProductMediaRow, direction: -1 | 1) => {
    const productGallery = sortProductMediaRows(
      mediaItems.filter((row) => row.product_id === item.product_id)
    );
    const currentIndex = productGallery.findIndex((row) => row.id === item.id);
    const swapIndex = currentIndex + direction;
    if (
      currentIndex < 0 ||
      swapIndex < 0 ||
      swapIndex >= productGallery.length
    ) {
      return;
    }

    const reordered = [...productGallery];
    const [moved] = reordered.splice(currentIndex, 1);
    reordered.splice(swapIndex, 0, moved);
    const orderedIds = reordered.map((row) => row.id);

    setBusyId(item.id);
    setErrorMessage(null);
    setNotice(null);
    try {
      const response = await fetch("/api/admin/media", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: item.product_id, orderedIds }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        media?: ProductMediaRow[];
        error?: string;
      };
      if (!response.ok || !data.ok || !data.media) {
        setErrorMessage(data.error ?? "Could not save gallery order.");
        return;
      }
      commitMediaList(data.media);
      setNotice("Gallery display order updated.");
    } catch {
      setErrorMessage("Network error while updating gallery order.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: ProductMediaRow) => {
    setBusyId(item.id);
    setErrorMessage(null);
    setNotice(null);
    try {
      const response = await fetch(
        `/api/admin/media?id=${encodeURIComponent(item.id)}`,
        { method: "DELETE" }
      );
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        setErrorMessage(data.error ?? "Could not delete media item.");
        return;
      }
      setConfirmDeleteId(null);
      await handleRefreshMedia();
      setNotice("Deleted image from Storage and product_media.");
    } catch {
      setErrorMessage("Network error while deleting media.");
    } finally {
      setBusyId(null);
    }
  };

  const visibleMedia = useMemo(() => {
    const filtered =
      filterProductId === "all"
        ? mediaItems
        : mediaItems.filter((item) => item.product_id === filterProductId);
    return sortProductMediaRows(filtered);
  }, [mediaItems, filterProductId]);

  const galleryPositions = useMemo(() => {
    const grouped: Record<string, string[]> = {};
    for (const row of mediaItems) {
      if (!grouped[row.product_id]) grouped[row.product_id] = [];
      grouped[row.product_id].push(row.id);
    }
    return grouped;
  }, [mediaItems]);

  return (
    <div className="space-y-6">
      {!tableReady && (
        <div
          role="status"
          className="rounded-3xl border border-[#B84A1E]/35 bg-[#E87545]/10 p-6 text-sm text-[#17212B]"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B84A1E]">
            Database &amp; Storage Setup Required
          </p>
          <p className="mt-2 leading-relaxed text-[#555E67]">
            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs text-[#17212B]">
              public.product_media
            </code>{" "}
            and bucket{" "}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs text-[#17212B]">
              product-media
            </code>{" "}
            are not active in Supabase yet. Review and apply{" "}
            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-xs text-[#17212B]">
              supabase/phase2_product_media.sql
            </code>{" "}
            before uploading files. Existing Goofy Companion local renders remain active until replaced.
          </p>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-700/20 bg-emerald-50 px-5 py-3.5 text-sm text-emerald-950"
        >
          {notice}
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-2xl border border-[#B84A1E]/30 bg-[#E87545]/10 px-5 py-3.5 text-sm font-medium text-[#B84A1E]"
        >
          {errorMessage}
        </div>
      )}

      {/* Upload / Replace Card */}
      <div className="rounded-3xl border border-[#DDD4C6] bg-white p-7">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B84A1E]">
              {replaceTarget ? "Replace Existing Asset" : "Supabase Storage Upload"}
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-[#17212B]">
              {replaceTarget
                ? `Replace image for ${productNameById[replaceTarget.product_id] ?? "Product"}`
                : "Upload Product Image"}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {replaceTarget && (
              <button
                type="button"
                onClick={cancelReplace}
                className="inline-flex h-10 items-center rounded-full border border-[#DDD4C6] px-4 text-xs font-semibold uppercase tracking-[0.12em] text-[#555E67] hover:border-[#17212B] hover:text-[#17212B]"
              >
                Cancel Replace
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleRefreshMedia()}
              disabled={loadingList}
              className="inline-flex h-10 items-center rounded-full border border-[#17212B]/15 px-4 text-xs font-semibold uppercase tracking-[0.14em] text-[#17212B] transition-colors hover:bg-[#F5F1E9] disabled:opacity-60"
            >
              {loadingList ? "Syncing..." : "Sync Media"}
            </button>
          </div>
        </div>

        <form onSubmit={handleUploadSubmit} className="mt-6 space-y-5">
          <div className="grid gap-5 lg:grid-cols-[1fr_220px]">
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor={productSelectId}
                    className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#555E67]"
                  >
                    Assign to Product
                  </label>
                  <select
                    id={productSelectId}
                    value={effectiveProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="mt-2 h-12 w-full rounded-xl border border-[#DDD4C6] bg-[#F5F1E9]/40 px-3.5 text-sm text-[#17212B] outline-none focus:border-[#17212B]"
                  >
                    {products.length === 0 ? (
                      <option value="">No products available</option>
                    ) : (
                      products.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor={altInputId}
                    className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#555E67]"
                  >
                    Alt Text / Caption
                  </label>
                  <input
                    id={altInputId}
                    type="text"
                    maxLength={300}
                    value={altText}
                    onChange={(e) => setAltText(e.target.value)}
                    placeholder="e.g. Front studio angle on warm ivory"
                    className="mt-2 h-12 w-full rounded-xl border border-[#DDD4C6] bg-[#F5F1E9]/40 px-4 text-sm text-[#17212B] outline-none focus:border-[#17212B]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor={fileInputId}
                  className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#555E67]"
                >
                  Image File (JPEG, PNG, WebP, AVIF · Max 5 MB)
                </label>
                <input
                  ref={fileInputRef}
                  id={fileInputId}
                  type="file"
                  multiple={!replaceTarget}
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={handleFileChange}
                  className="mt-2 block w-full rounded-xl border border-dashed border-[#C7BEB0] bg-[#F5F1E9]/40 px-4 py-3 text-xs text-[#17212B] file:mr-4 file:rounded-full file:border-0 file:bg-[#17212B] file:px-4 file:py-2 file:text-xs file:font-semibold file:uppercase file:tracking-[0.12em] file:text-white hover:file:bg-[#B84A1E]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <label
                  htmlFor={primaryCheckboxId}
                  className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#17212B]"
                >
                  <input
                    id={primaryCheckboxId}
                    type="checkbox"
                    checked={isPrimary}
                    onChange={(e) => setIsPrimary(e.target.checked)}
                    className="h-4 w-4 accent-[#B84A1E]"
                  />
                  Set as primary product image
                </label>

                <button
                  type="submit"
                  disabled={uploading || !selectedFile || !effectiveProductId}
                  className="inline-flex h-11 items-center justify-center rounded-full bg-[#17212B] px-6 text-xs font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-[#B84A1E] disabled:opacity-50"
                >
                  {uploading
                    ? `Uploading ${uploadProgress}%`
                    : replaceTarget
                      ? "Upload Replacement"
                      : selectedFiles.length > 1
                        ? `Upload ${selectedFiles.length} Images`
                        : "Upload Image"}
                </button>
              </div>

              {uploading && (
                <div aria-live="polite" className="space-y-1.5">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#E8D9C5]">
                    <div
                      className="h-full bg-[#E87545] transition-all duration-150"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <p className="font-mono text-[11px] text-[#555E67]">
                    Uploading to bucket product-media... {uploadProgress}%
                  </p>
                </div>
              )}
            </div>

            {/* Live Pre-Upload Preview Box */}
            <div className="flex flex-col">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#555E67]">
                Preview
              </span>
              <div className="mt-2 flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl border border-[#DDD4C6] bg-[#F5F1E9]/60">
                {previewUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewUrl}
                    alt={altText || "Selected upload preview"}
                    className="h-full w-full object-cover"
                  />
                ) : replaceTarget ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={replaceTarget.public_url}
                    alt={replaceTarget.alt_text || "Current image"}
                    className="h-full w-full object-cover opacity-75"
                  />
                ) : (
                  <p className="px-4 text-center font-mono text-[11px] text-[#68717A]">
                    Select a file to preview before upload
                  </p>
                )}
              </div>
              {selectedFile && (
                <p className="mt-2 truncate font-mono text-[11px] text-[#555E67]">
                  {selectedFiles.length > 1
                    ? `${selectedFiles.length} images selected (${selectedFile.name}, ...)`
                    : `${selectedFile.name} (${Math.round(selectedFile.size / 1024)} KB)`}
                </p>
              )}
            </div>
          </div>
        </form>
      </div>

      {/* Uploaded Media Library */}
      <div className="rounded-3xl border border-[#DDD4C6] bg-white p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B84A1E]">
              Live Gallery Assets
            </p>
            <h3 className="mt-1 font-display text-2xl font-semibold text-[#17212B]">
              Uploaded Product Media ({visibleMedia.length})
            </h3>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setFilterProductId("all")}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                filterProductId === "all"
                  ? "border-[#17212B] bg-[#17212B] text-white"
                  : "border-[#DDD4C6] bg-[#F5F1E9]/60 text-[#555E67] hover:text-[#17212B]"
              }`}
            >
              All ({mediaItems.length})
            </button>
            {products.map((product) => {
              const count = mediaItems.filter(
                (item) => item.product_id === product.id
              ).length;
              return (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => setFilterProductId(product.id)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    filterProductId === product.id
                      ? "border-[#17212B] bg-[#17212B] text-white"
                      : "border-[#DDD4C6] bg-[#F5F1E9]/60 text-[#555E67] hover:text-[#17212B]"
                  }`}
                >
                  {product.name} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {visibleMedia.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-[#DDD4C6] bg-[#F5F1E9]/45 p-8 text-center text-sm text-[#555E67]">
            No uploaded images in <code className="font-mono">public.product_media</code>{" "}
            for this filter yet. Existing Goofy Companion local studio renders remain active on the storefront until uploaded replacements are verified.
          </div>
        ) : (
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {visibleMedia.map((item) => {
              const siblings = galleryPositions[item.product_id] ?? [];
              const posIndex = siblings.indexOf(item.id);
              const isBusy = busyId === item.id;
              const altValue =
                altDrafts[item.id] !== undefined
                  ? altDrafts[item.id]
                  : item.alt_text;

              return (
                <article
                  key={item.id}
                  className="flex flex-col gap-4 rounded-2xl border border-[#DDD4C6] bg-[#F5F1E9]/35 p-5"
                >
                  <div className="flex gap-4">
                    <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-[#DDD4C6] bg-white">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.public_url}
                        alt={item.alt_text || "Product media thumbnail"}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-lg font-semibold text-[#17212B]">
                          {productNameById[item.product_id] ?? "Assigned Product"}
                        </span>
                        {item.is_primary && (
                          <span className="rounded-full bg-[#17212B] px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
                            Primary
                          </span>
                        )}
                        <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[10px] text-[#555E67]">
                          Order #{item.display_order + 1}
                        </span>
                      </div>

                      <p className="truncate font-mono text-[11px] text-[#68717A]">
                        {item.storage_path}
                      </p>

                      <div className="flex flex-wrap gap-2 pt-1">
                        <select
                          aria-label="Reassign product"
                          value={item.product_id}
                          disabled={isBusy}
                          onChange={(e) =>
                            void handlePatchMedia(
                              item,
                              { productId: e.target.value },
                              "Updated product assignment."
                            )
                          }
                          className="h-8 rounded-lg border border-[#DDD4C6] bg-white px-2 text-xs text-[#17212B]"
                        >
                          {products.map((product) => (
                            <option key={product.id} value={product.id}>
                              {product.name}
                            </option>
                          ))}
                        </select>

                        {!item.is_primary && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void handlePatchMedia(
                                item,
                                { isPrimary: true },
                                "Updated primary product image."
                              )
                            }
                            className="h-8 rounded-lg border border-[#17212B]/20 bg-white px-3 text-xs font-semibold text-[#17212B] hover:bg-[#E8D9C5]/50 disabled:opacity-50"
                          >
                            Set Primary
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Alt text quick update */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      aria-label="Edit image alt text"
                      maxLength={300}
                      value={altValue}
                      onChange={(e) =>
                        setAltDrafts((prev) => ({
                          ...prev,
                          [item.id]: e.target.value,
                        }))
                      }
                      placeholder="Alt text..."
                      className="h-9 flex-1 rounded-xl border border-[#DDD4C6] bg-white px-3 text-xs text-[#17212B]"
                    />
                    <button
                      type="button"
                      disabled={isBusy || altValue === item.alt_text}
                      onClick={() =>
                        void handlePatchMedia(
                          item,
                          { altText: altValue },
                          "Saved image alt text."
                        )
                      }
                      className="h-9 rounded-xl border border-[#17212B]/20 bg-white px-3 text-xs font-semibold text-[#17212B] hover:bg-[#E8D9C5]/40 disabled:opacity-40"
                    >
                      Save Alt
                    </button>
                  </div>

                  {/* Order, Replace & Delete controls */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DDD4C6] pt-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy || posIndex <= 0}
                        onClick={() => void handleReorder(item, -1)}
                        className="h-8 rounded-lg border border-[#DDD4C6] bg-white px-2.5 text-xs font-semibold text-[#17212B] disabled:opacity-40"
                      >
                        Move Up
                      </button>
                      <button
                        type="button"
                        disabled={
                          isBusy ||
                          posIndex < 0 ||
                          posIndex >= siblings.length - 1
                        }
                        onClick={() => void handleReorder(item, 1)}
                        className="h-8 rounded-lg border border-[#DDD4C6] bg-white px-2.5 text-xs font-semibold text-[#17212B] disabled:opacity-40"
                      >
                        Move Down
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => startReplace(item)}
                        className="h-8 rounded-lg border border-[#17212B]/20 bg-white px-3 text-xs font-semibold text-[#17212B] hover:bg-[#E8D9C5]/40"
                      >
                        Replace
                      </button>

                      {confirmDeleteId === item.id ? (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDelete(item)}
                            className="h-8 rounded-lg bg-[#B84A1E] px-3 text-xs font-semibold text-white"
                          >
                            {isBusy ? "Deleting..." : "Confirm Delete"}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(null)}
                            className="h-8 rounded-lg border border-[#DDD4C6] bg-white px-2.5 text-xs text-[#555E67]"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="h-8 rounded-lg border border-[#B84A1E]/30 bg-white px-3 text-xs font-semibold text-[#B84A1E] hover:bg-[#E87545]/10"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Preserved Baseline Renders */}
      <div className="rounded-3xl border border-[#DDD4C6] bg-white p-7">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#555E67]">
          Fallback Studio Assets (Preserved)
        </p>
        <p className="mt-1 text-sm text-[#555E67]">
          Products without rows in <code className="font-mono text-xs">public.product_media</code>{" "}
          keep their baseline studio paths cleanly.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((product) => {
            const uploadedCount = mediaItems.filter(
              (item) => item.product_id === product.id
            ).length;
            return (
              <div
                key={product.id}
                className="rounded-2xl border border-[#DDD4C6] bg-[#F5F1E9]/45 p-4"
              >
                <p className="font-display text-base font-semibold text-[#17212B]">
                  {product.name}
                </p>
                <p className="mt-1 text-xs text-[#555E67]">
                  Active Source:{" "}
                  <strong className="text-[#17212B]">
                    {uploadedCount > 0
                      ? `${uploadedCount} Supabase media asset(s)`
                      : "Baseline local studio renders"}
                  </strong>
                </p>
                <p className="mt-1 truncate font-mono text-[11px] text-[#68717A]">
                  {product.heroImage ?? "No baseline asset"}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
