"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  deriveProductSlug,
  formatInrPrice,
  sortProductMediaRows,
  type BloopProduct,
  type BloopProductVariant,
  type ProductFeatureHighlight,
  type ProductMediaRow,
  type ProductSpecRow,
} from "@/data/products";
import {
  ProductStorefrontPreview,
  type PreviewGalleryItem,
} from "@/components/admin/ProductStorefrontPreview";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif",
]);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

interface QueuedUploadItem {
  id: string;
  file: File;
  previewUrl: string;
  altText: string;
  isPrimary: boolean;
}

interface LocalDraftPayload {
  savedAt: string;
  name: string;
  priceInput: string;
  slug: string;
  skuPrefix: string;
  category: string;
  tagline: string;
  shortDescription: string;
  fullDescription: string;
  highlights: string[];
  availabilityStatus: "Available" | "Coming Soon" | "Pre-Order";
  features: ProductFeatureHighlight[];
  specifications: ProductSpecRow[];
  inTheBox: string[];
  additionalInformation: string;
  variants: BloopProductVariant[];
}

interface ProductEditorClientProps {
  mode: "create" | "edit";
  initialProduct?: BloopProduct;
  initialMedia?: ProductMediaRow[];
  mediaTableReady: boolean;
  justCreated?: boolean;
}

function uploadSingleMediaViaXhr(
  formData: FormData,
  onProgress: (pct: number) => void
): Promise<{
  status: number;
  body: {
    ok?: boolean;
    media?: ProductMediaRow;
    error?: string;
    replaced?: boolean;
  };
}> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/media");

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.min(95, Math.round((event.loaded / event.total) * 100)));
      }
    };

    xhr.onload = () => {
      onProgress(100);
      try {
        const parsed = JSON.parse(xhr.responseText) as {
          ok?: boolean;
          media?: ProductMediaRow;
          error?: string;
          replaced?: boolean;
        };
        resolve({ status: xhr.status, body: parsed });
      } catch {
        reject(new Error("Invalid server response from /api/admin/media."));
      }
    };

    xhr.onerror = () => reject(new Error("Network error during upload."));
    xhr.send(formData);
  });
}

function buildSerializableSnapshot(fields: {
  name: string;
  priceInput: string;
  slug: string;
  skuPrefix: string;
  category: string;
  tagline: string;
  shortDescription: string;
  fullDescription: string;
  highlights: string[];
  availabilityStatus: "Available" | "Coming Soon" | "Pre-Order";
  features: ProductFeatureHighlight[];
  specifications: ProductSpecRow[];
  inTheBox: string[];
  additionalInformation: string;
  variants: BloopProductVariant[];
}): string {
  return JSON.stringify(fields);
}

export function ProductEditorClient({
  mode,
  initialProduct,
  initialMedia = [],
  mediaTableReady: initialMediaTableReady,
  justCreated = false,
}: ProductEditorClientProps) {
  const router = useRouter();
  const draftStorageKey = `bloop_admin_product_draft_${initialProduct?.id ?? "new"}`;

  // Core + storefront product fields persisted directly to `public.products`
  const [name, setName] = useState(initialProduct?.name ?? "");
  const [priceInput, setPriceInput] = useState(
    initialProduct ? String(initialProduct.price) : ""
  );
  const [slugInput, setSlugInput] = useState(initialProduct?.slug ?? "");
  const [skuInput, setSkuInput] = useState(initialProduct?.skuPrefix ?? "");
  const [category, setCategory] = useState(
    initialProduct?.category ?? "ITZU Hardware"
  );
  const [tagline, setTagline] = useState(
    initialProduct?.tagline ?? "ITZU Hardware Edition"
  );
  const [shortDescription, setShortDescription] = useState(
    initialProduct?.shortDescription ?? ""
  );
  const [fullDescription, setFullDescription] = useState(
    initialProduct?.fullDescription ?? ""
  );
  const [highlights, setHighlights] = useState<string[]>(
    initialProduct?.highlights && initialProduct.highlights.length > 0
      ? initialProduct.highlights
      : []
  );
  const [availabilityStatus, setAvailabilityStatus] = useState<
    "Available" | "Coming Soon" | "Pre-Order"
  >(initialProduct?.availabilityStatus ?? "Available");
  const [features, setFeatures] = useState<ProductFeatureHighlight[]>(
    initialProduct?.features && initialProduct.features.length > 0
      ? initialProduct.features
      : [{ index: "01", title: "", summary: "" }]
  );
  const [specifications, setSpecifications] = useState<ProductSpecRow[]>(
    initialProduct?.specifications && initialProduct.specifications.length > 0
      ? initialProduct.specifications
      : [
          { label: "Brand / Maker", value: "ITZU" },
          { label: "Category", value: "ITZU Hardware" },
        ]
  );
  const [inTheBox, setInTheBox] = useState<string[]>(
    initialProduct?.inTheBox && initialProduct.inTheBox.length > 0
      ? initialProduct.inTheBox
      : ["Hardware unit", "Quick-start guide"]
  );
  const [additionalInformation, setAdditionalInformation] = useState(
    initialProduct?.additionalInformation ?? ""
  );
  const [variants, setVariants] = useState<BloopProductVariant[]>(
    initialProduct?.variants && initialProduct.variants.length > 0
      ? initialProduct.variants
      : [
          {
            id: "standard",
            name: "Standard Edition",
            shortName: "Standard",
            tone: "warm",
            finishNote: "Standard studio enclosure finish",
            swatchHex: "#17212B",
            alt: "Standard Edition finish",
          },
        ]
  );

  // Media state (live Supabase rows in edit mode; pre-upload queue in create mode)
  const [mediaTableReady, setMediaTableReady] = useState(
    initialMediaTableReady
  );
  const [liveMedia, setLiveMedia] = useState<ProductMediaRow[]>(() =>
    sortProductMediaRows(initialMedia)
  );
  const [queuedFiles, setQueuedFiles] = useState<QueuedUploadItem[]>([]);
  const [altDrafts, setAltDrafts] = useState<Record<string, string>>({});

  // Baseline snapshot for accurate dirty tracking across ALL fields
  const [savedSnapshot, setSavedSnapshot] = useState(() =>
    buildSerializableSnapshot({
      name: initialProduct?.name ?? "",
      priceInput: initialProduct ? String(initialProduct.price) : "",
      slug: initialProduct?.slug ?? "",
      skuPrefix: initialProduct?.skuPrefix ?? "",
      category: initialProduct?.category ?? "ITZU Hardware",
      tagline: initialProduct?.tagline ?? "ITZU Hardware Edition",
      shortDescription: initialProduct?.shortDescription ?? "",
      fullDescription: initialProduct?.fullDescription ?? "",
      highlights:
        initialProduct?.highlights && initialProduct.highlights.length > 0
          ? initialProduct.highlights
          : [],
      availabilityStatus: initialProduct?.availabilityStatus ?? "Available",
      features:
        initialProduct?.features && initialProduct.features.length > 0
          ? initialProduct.features
          : [{ index: "01", title: "", summary: "" }],
      specifications:
        initialProduct?.specifications && initialProduct.specifications.length > 0
          ? initialProduct.specifications
          : [
              { label: "Brand / Maker", value: "ITZU" },
              { label: "Category", value: "ITZU Hardware" },
            ],
      inTheBox:
        initialProduct?.inTheBox && initialProduct.inTheBox.length > 0
          ? initialProduct.inTheBox
          : ["Hardware unit", "Quick-start guide"],
      additionalInformation: initialProduct?.additionalInformation ?? "",
      variants:
        initialProduct?.variants && initialProduct.variants.length > 0
          ? initialProduct.variants
          : [
              {
                id: "standard",
                name: "Standard Edition",
                shortName: "Standard",
                tone: "warm",
                finishNote: "Standard studio enclosure finish",
                swatchHex: "#17212B",
                alt: "Standard Edition finish",
              },
            ],
    })
  );

  // UI & Async states
  const [mobilePane, setMobilePane] = useState<"editor" | "preview">("editor");
  const [expandedPreview, setExpandedPreview] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [uploadingStatus, setUploadingStatus] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [busyMediaId, setBusyMediaId] = useState<string | null>(null);
  const [confirmDeleteMediaId, setConfirmDeleteMediaId] = useState<
    string | null
  >(null);
  const [savingProduct, setSavingProduct] = useState(false);
  const [deletingProduct, setDeletingProduct] = useState(false);
  const [confirmDeleteProduct, setConfirmDeleteProduct] = useState(false);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [availableDraft, setAvailableDraft] =
    useState<LocalDraftPayload | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(
    justCreated
      ? "Product published to Supabase and ready on the storefront."
      : null
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    price?: string;
  }>({});

  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const [replaceMediaId, setReplaceMediaId] = useState<string | null>(null);
  const queuedUrlsRef = useRef<string[]>([]);

  const nameId = useId();
  const slugId = useId();
  const skuId = useId();
  const priceId = useId();
  const categoryId = useId();
  const taglineId = useId();
  const shortDescId = useId();
  const fullDescId = useId();
  const additionalInfoId = useId();
  const statusId = useId();

  useEffect(() => {
    queuedUrlsRef.current = queuedFiles.map((q) => q.previewUrl);
  }, [queuedFiles]);

  useEffect(() => {
    return () => {
      for (const url of queuedUrlsRef.current) {
        URL.revokeObjectURL(url);
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(draftStorageKey);
        if (!raw || cancelled) return;
        const parsed = JSON.parse(raw) as LocalDraftPayload;
        if (parsed && typeof parsed.name === "string") {
          setAvailableDraft(parsed);
        }
      } catch {
        // Ignore invalid localStorage draft
      }
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [draftStorageKey]);

  const currentSnapshot = useMemo(
    () =>
      buildSerializableSnapshot({
        name,
        priceInput,
        slug: slugInput,
        skuPrefix: skuInput,
        category,
        tagline,
        shortDescription,
        fullDescription,
        highlights,
        availabilityStatus,
        features,
        specifications,
        inTheBox,
        additionalInformation,
        variants,
      }),
    [
      name,
      priceInput,
      slugInput,
      skuInput,
      category,
      tagline,
      shortDescription,
      fullDescription,
      highlights,
      availabilityStatus,
      features,
      specifications,
      inTheBox,
      additionalInformation,
      variants,
    ]
  );

  const isDirty = queuedFiles.length > 0 || currentSnapshot !== savedSnapshot;

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  const parsedPrice = useMemo(() => {
    if (!priceInput.trim()) return 0;
    const n = Number(priceInput);
    return Number.isFinite(n) && n >= 0 ? Math.round(n) : 0;
  }, [priceInput]);

  const derivedSlug = useMemo(
    () => deriveProductSlug(name || "product", slugInput),
    [name, slugInput]
  );

  const derivedSku =
    skuInput.trim() ||
    initialProduct?.skuPrefix ||
    `BLP-${derivedSlug.slice(0, 3).toUpperCase() || "PRD"}`;

  // Gallery items powering Live Storefront Preview
  const previewGallery = useMemo<PreviewGalleryItem[]>(() => {
    if (mode === "create") {
      return queuedFiles.map((item, idx) => ({
        id: item.id,
        url: item.previewUrl,
        alt: item.altText || `${name || "Product"} view ${idx + 1}`,
        label: item.altText || `Studio View ${String(idx + 1).padStart(2, "0")}`,
        isPrimary: item.isPrimary,
      }));
    }

    if (liveMedia.length > 0) {
      return sortProductMediaRows(liveMedia).map((item, idx) => ({
        id: item.id,
        url: item.public_url,
        alt: item.alt_text || `${name || "Product"} image ${idx + 1}`,
        label:
          item.alt_text || `Studio View ${String(idx + 1).padStart(2, "0")}`,
        isPrimary: item.is_primary,
      }));
    }

    if (initialProduct?.gallery && initialProduct.gallery.length > 0) {
      return initialProduct.gallery.map((angle, idx) => ({
        id: angle.id,
        url: angle.image,
        alt: angle.alt,
        label: angle.label,
        isPrimary: idx === 0,
      }));
    }

    return [];
  }, [mode, queuedFiles, liveMedia, initialProduct, name]);

  // --- Local Draft Helpers ---
  const handleSaveLocalDraft = () => {
    const payload: LocalDraftPayload = {
      savedAt: new Date().toISOString(),
      name,
      priceInput,
      slug: slugInput,
      skuPrefix: skuInput,
      category,
      tagline,
      shortDescription,
      fullDescription,
      highlights,
      availabilityStatus,
      features,
      specifications,
      inTheBox,
      additionalInformation,
      variants,
    };
    try {
      window.localStorage.setItem(draftStorageKey, JSON.stringify(payload));
      setAvailableDraft(payload);
      setStatusMessage(
        "Saved draft locally in this browser. Publish / Update when ready to sync Supabase."
      );
      setErrorMessage(null);
    } catch {
      setErrorMessage("Unable to save local browser draft.");
    }
  };

  const handleRestoreDraft = () => {
    if (!availableDraft) return;
    setName(availableDraft.name);
    setPriceInput(availableDraft.priceInput);
    setSlugInput(availableDraft.slug ?? "");
    setSkuInput(availableDraft.skuPrefix ?? "");
    setCategory(availableDraft.category);
    setTagline(availableDraft.tagline);
    setShortDescription(availableDraft.shortDescription);
    setFullDescription(availableDraft.fullDescription ?? "");
    setHighlights(availableDraft.highlights ?? []);
    setAvailabilityStatus(availableDraft.availabilityStatus);
    setFeatures(availableDraft.features);
    setSpecifications(availableDraft.specifications);
    setInTheBox(availableDraft.inTheBox);
    setAdditionalInformation(availableDraft.additionalInformation ?? "");
    if (Array.isArray(availableDraft.variants) && availableDraft.variants.length > 0) {
      setVariants(availableDraft.variants);
    }
    setStatusMessage("Restored local browser draft into editor.");
  };

  const handleDiscardDraft = () => {
    try {
      window.localStorage.removeItem(draftStorageKey);
    } catch {
      // Ignore storage errors
    }
    setAvailableDraft(null);
    setStatusMessage("Discarded local browser draft.");
  };

  // --- Image Validation & Upload Handlers ---
  const validateIncomingFiles = (
    fileList: FileList | File[]
  ): { valid: File[]; rejected: string[] } => {
    const valid: File[] = [];
    const rejected: string[] = [];
    for (const file of Array.from(fileList)) {
      if (!ALLOWED_MIME_TYPES.has(file.type)) {
        rejected.push(`${file.name} (unsupported format)`);
        continue;
      }
      if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
        rejected.push(`${file.name} (exceeds 5 MB)`);
        continue;
      }
      valid.push(file);
    }
    return { valid, rejected };
  };

  const uploadBatchForExistingProduct = async (
    targetProductId: string,
    files: File[]
  ) => {
    let workingMedia = [...liveMedia];
    const errors: string[] = [];

    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      const viewNumber = String(workingMedia.length + 1).padStart(2, "0");
      setUploadingStatus(
        `Uploading ${i + 1} of ${files.length}: ${file.name}`
      );
      setUploadProgress(5);

      const formData = new FormData();
      formData.append("file", file);
      formData.append("productId", targetProductId);
      formData.append("altText", `${name.trim() || "Product"} — view ${viewNumber}`);
      formData.append(
        "isPrimary",
        String(workingMedia.length === 0 && i === 0)
      );

      try {
        const res = await uploadSingleMediaViaXhr(formData, setUploadProgress);
        if (
          res.status < 200 ||
          res.status >= 300 ||
          !res.body.ok ||
          !res.body.media
        ) {
          errors.push(`${file.name}: ${res.body.error ?? "Upload failed"}`);
        } else {
          setMediaTableReady(true);
          const uploaded = res.body.media;
          workingMedia = sortProductMediaRows([
            ...workingMedia.map((row) =>
              uploaded.is_primary ? { ...row, is_primary: false } : row
            ),
            uploaded,
          ]);
          setLiveMedia(workingMedia);
        }
      } catch (err) {
        errors.push(
          `${file.name}: ${err instanceof Error ? err.message : "Upload error"}`
        );
      }
    }

    setUploadingStatus(null);
    setUploadProgress(0);

    if (errors.length > 0) {
      setErrorMessage(errors.join(" · "));
    } else if (files.length > 0) {
      setStatusMessage(
        `Uploaded ${files.length} image${files.length > 1 ? "s" : ""} to Supabase Storage.`
      );
      router.refresh();
    }
  };

  const handleFilesSelected = async (fileList: FileList | File[]) => {
    setErrorMessage(null);
    setStatusMessage(null);

    const { valid, rejected } = validateIncomingFiles(fileList);
    if (rejected.length > 0) {
      setErrorMessage(
        `Skipped invalid file(s): ${rejected.join(", ")}. Allowed: JPEG, PNG, WebP, AVIF up to 5 MB.`
      );
    }
    if (valid.length === 0) return;

    if (mode === "create") {
      setQueuedFiles((prev) => {
        const hasPrimary = prev.some((item) => item.isPrimary);
        const additions: QueuedUploadItem[] = valid.map((file, idx) => ({
          id: crypto.randomUUID(),
          file,
          previewUrl: URL.createObjectURL(file),
          altText: `${name.trim() || "Product"} — view ${String(prev.length + idx + 1).padStart(2, "0")}`,
          isPrimary: !hasPrimary && idx === 0,
        }));
        return [...prev, ...additions];
      });
      setStatusMessage(
        `Queued ${valid.length} image${valid.length > 1 ? "s" : ""}. They will upload automatically when you publish.`
      );
      return;
    }

    if (initialProduct?.id) {
      await uploadBatchForExistingProduct(initialProduct.id, valid);
    }
  };

  const handleReplaceFileChosen = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    const targetId = replaceMediaId;
    setReplaceMediaId(null);
    if (!file || !targetId || !initialProduct?.id) return;

    const { valid, rejected } = validateIncomingFiles([file]);
    if (rejected.length > 0 || valid.length === 0) {
      setErrorMessage(
        rejected[0] ?? "Select a valid JPEG, PNG, WebP, or AVIF image under 5 MB."
      );
      return;
    }

    setUploadingStatus(`Replacing image with ${file.name}`);
    setUploadProgress(5);
    setErrorMessage(null);
    setStatusMessage(null);

    const existingRow = liveMedia.find((m) => m.id === targetId);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("productId", initialProduct.id);
    formData.append("replaceMediaId", targetId);
    if (existingRow) {
      formData.append("altText", existingRow.alt_text);
      formData.append("isPrimary", String(existingRow.is_primary));
    }

    try {
      const res = await uploadSingleMediaViaXhr(formData, setUploadProgress);
      if (
        res.status < 200 ||
        res.status >= 300 ||
        !res.body.ok ||
        !res.body.media
      ) {
        setErrorMessage(res.body.error ?? "Could not replace image.");
        return;
      }
      const replaced = res.body.media;
      setLiveMedia((prev) =>
        sortProductMediaRows(
          prev.map((row) => (row.id === replaced.id ? replaced : row))
        )
      );
      setStatusMessage("Image replaced cleanly in Supabase Storage.");
      router.refresh();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to replace image."
      );
    } finally {
      setUploadingStatus(null);
      setUploadProgress(0);
    }
  };

  // --- Queued Image Controls (Create mode) ---
  const handleSetQueuedPrimary = (id: string) => {
    setQueuedFiles((prev) =>
      prev.map((item) => ({ ...item, isPrimary: item.id === id }))
    );
  };

  const handleMoveQueued = (index: number, direction: -1 | 1) => {
    const swap = index + direction;
    if (swap < 0 || swap >= queuedFiles.length) return;
    setQueuedFiles((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(swap, 0, moved);
      return next;
    });
  };

  const handleRemoveQueued = (id: string) => {
    setQueuedFiles((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      const remaining = prev.filter((item) => item.id !== id);
      if (remaining.length > 0 && !remaining.some((item) => item.isPrimary)) {
        remaining[0] = { ...remaining[0], isPrimary: true };
      }
      return remaining;
    });
  };

  // --- Live Media Controls (Edit mode) ---
  const handlePatchLiveMedia = async (
    item: ProductMediaRow,
    patch: { altText?: string; isPrimary?: boolean },
    successText: string
  ) => {
    setBusyMediaId(item.id);
    setErrorMessage(null);
    setStatusMessage(null);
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
        setErrorMessage(data.error ?? "Failed to update media.");
        return;
      }
      const updated = data.media;
      setLiveMedia((prev) =>
        sortProductMediaRows(
          prev.map((row) => {
            if (row.id === updated.id) return updated;
            if (updated.is_primary) return { ...row, is_primary: false };
            return row;
          })
        )
      );
      setStatusMessage(successText);
      router.refresh();
    } catch {
      setErrorMessage("Network error while updating media.");
    } finally {
      setBusyMediaId(null);
    }
  };

  const handleReorderLiveMedia = async (
    index: number,
    direction: -1 | 1
  ) => {
    if (!initialProduct?.id) return;
    const sorted = sortProductMediaRows(liveMedia);
    const swap = index + direction;
    if (swap < 0 || swap >= sorted.length) return;

    const reordered = [...sorted];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(swap, 0, moved);
    const orderedIds = reordered.map((row) => row.id);

    setBusyMediaId(moved.id);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const response = await fetch("/api/admin/media", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: initialProduct.id, orderedIds }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        media?: ProductMediaRow[];
        error?: string;
      };
      if (!response.ok || !data.ok || !data.media) {
        setErrorMessage(data.error ?? "Failed to save gallery order.");
        return;
      }
      setLiveMedia(
        sortProductMediaRows(
          data.media.filter((row) => row.product_id === initialProduct.id)
        )
      );
      setStatusMessage("Gallery display order updated.");
      router.refresh();
    } catch {
      setErrorMessage("Network error while reordering gallery.");
    } finally {
      setBusyMediaId(null);
    }
  };

  const handleDeleteLiveMedia = async (item: ProductMediaRow) => {
    if (!initialProduct?.id) return;
    setBusyMediaId(item.id);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const response = await fetch(
        `/api/admin/media?id=${encodeURIComponent(item.id)}`,
        { method: "DELETE" }
      );
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        warning?: string;
      };
      if (!response.ok || !data.ok) {
        setErrorMessage(data.error ?? "Failed to delete media.");
        return;
      }
      setConfirmDeleteMediaId(null);

      const refreshRes = await fetch(
        `/api/admin/media?productId=${encodeURIComponent(initialProduct.id)}`
      );
      const refreshData = (await refreshRes.json()) as {
        ok?: boolean;
        media?: ProductMediaRow[];
      };
      if (refreshRes.ok && refreshData.ok && refreshData.media) {
        setLiveMedia(sortProductMediaRows(refreshData.media));
      } else {
        setLiveMedia((prev) => prev.filter((row) => row.id !== item.id));
      }

      setStatusMessage(
        data.warning ?? "Deleted image from Supabase Storage and product_media."
      );
      router.refresh();
    } catch {
      setErrorMessage("Network error while deleting image.");
    } finally {
      setBusyMediaId(null);
    }
  };

  // --- Save / Publish Product ---
  const validateRequiredFields = (): {
    cleanName: string;
    numericPrice: number;
  } | null => {
    const cleanName = name.replace(/[\u0000-\u001F\u007F]/g, "").trim();
    const rawPrice = priceInput.trim();
    const numPrice = rawPrice === "" ? Number.NaN : Number(rawPrice);

    const nextErrors: { name?: string; price?: string } = {};
    if (!cleanName || cleanName.length > 140) {
      nextErrors.name = "Product name must be between 1 and 140 characters.";
    }
    if (!Number.isFinite(numPrice) || numPrice < 0 || numPrice > 10_000_000) {
      nextErrors.price = "Enter a valid non-negative price in INR.";
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setErrorMessage("Fix the highlighted required fields before publishing.");
      return null;
    }

    return { cleanName, numericPrice: Math.round(numPrice) };
  };

  const buildPayloadBody = (cleanName: string, numericPrice: number) => ({
    name: cleanName,
    price: numericPrice,
    slug: slugInput.trim() || deriveProductSlug(cleanName),
    skuPrefix: skuInput.trim() || derivedSku,
    category: category.trim() || "ITZU Hardware",
    availabilityStatus,
    tagline: tagline.trim() || "ITZU Hardware Edition",
    shortDescription: shortDescription.trim(),
    fullDescription: fullDescription.trim(),
    highlights: highlights.map((h) => h.trim()).filter(Boolean),
    features: features
      .map((f, idx) => ({
        index: f.index.trim() || String(idx + 1).padStart(2, "0"),
        title: f.title.trim(),
        summary: f.summary.trim(),
      }))
      .filter((f) => f.title || f.summary),
    inTheBox: inTheBox.map((line) => line.trim()).filter(Boolean),
    specifications: specifications
      .map((s) => ({ label: s.label.trim(), value: s.value.trim() }))
      .filter((s) => s.label || s.value),
    additionalInformation: additionalInformation.trim(),
    variants: variants
      .map((v, idx) => ({
        ...v,
        id:
          v.id.trim() ||
          `finish-${idx + 1}`,
        name: v.name.trim(),
        shortName: v.shortName.trim() || v.name.trim(),
        finishNote: v.finishNote.trim(),
        alt: v.alt.trim() || `${cleanName} in ${v.name.trim()}`,
      }))
      .filter((v) => v.name),
  });

  const handlePublishOrUpdate = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setStatusMessage(null);
    setErrorMessage(null);

    const validated = validateRequiredFields();
    if (!validated) return;

    const payload = buildPayloadBody(
      validated.cleanName,
      validated.numericPrice
    );
    setSavingProduct(true);

    try {
      if (mode === "create") {
        const createRes = await fetch("/api/admin/products", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const createData = (await createRes.json()) as {
          ok?: boolean;
          product?: BloopProduct;
          error?: string;
        };

        if (!createRes.ok || !createData.ok || !createData.product) {
          setErrorMessage(createData.error ?? "Failed to create product.");
          return;
        }

        const createdId = createData.product.id;
        const uploadedIds: string[] = [];
        const uploadErrors: string[] = [];

        if (queuedFiles.length > 0) {
          for (let i = 0; i < queuedFiles.length; i += 1) {
            const item = queuedFiles[i];
            setUploadingStatus(
              `Uploading image ${i + 1} of ${queuedFiles.length}...`
            );
            setUploadProgress(5);

            const formData = new FormData();
            formData.append("file", item.file);
            formData.append("productId", createdId);
            formData.append("altText", item.altText.trim());
            formData.append("isPrimary", String(item.isPrimary));

            try {
              const upRes = await uploadSingleMediaViaXhr(
                formData,
                setUploadProgress
              );
              if (
                upRes.status >= 200 &&
                upRes.status < 300 &&
                upRes.body.ok &&
                upRes.body.media
              ) {
                uploadedIds.push(upRes.body.media.id);
              } else {
                uploadErrors.push(
                  `${item.file.name}: ${upRes.body.error ?? "Upload failed"}`
                );
              }
            } catch (err) {
              uploadErrors.push(
                `${item.file.name}: ${err instanceof Error ? err.message : "Upload error"}`
              );
            }
          }

          if (uploadedIds.length > 1) {
            await fetch("/api/admin/media", {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                productId: createdId,
                orderedIds: uploadedIds,
              }),
            });
          }
        }

        setUploadingStatus(null);
        setUploadProgress(0);
        for (const q of queuedFiles) {
          URL.revokeObjectURL(q.previewUrl);
        }
        setQueuedFiles([]);
        setSavedSnapshot(currentSnapshot);
        try {
          window.localStorage.removeItem(draftStorageKey);
        } catch {
          // Ignore
        }

        if (uploadErrors.length > 0) {
          setErrorMessage(
            `Product created, but some images failed: ${uploadErrors.join(" · ")}`
          );
        }

        router.replace(`/admin/products/${createdId}?created=1`);
        router.refresh();
        return;
      }

      if (!initialProduct?.id) return;

      const patchRes = await fetch("/api/admin/products", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: initialProduct.id,
          ...payload,
        }),
      });
      const patchData = (await patchRes.json()) as {
        ok?: boolean;
        product?: BloopProduct;
        error?: string;
      };

      if (!patchRes.ok || !patchData.ok || !patchData.product) {
        setErrorMessage(patchData.error ?? "Failed to update product.");
        return;
      }

      const saved = patchData.product;
      setName(saved.name);
      setPriceInput(String(saved.price));
      setSlugInput(saved.slug);
      setSkuInput(saved.skuPrefix);
      setCategory(saved.category);
      setTagline(saved.tagline);
      setShortDescription(saved.shortDescription);
      setFullDescription(saved.fullDescription);
      setHighlights(saved.highlights);
      setAvailabilityStatus(saved.availabilityStatus);
      setFeatures(
        saved.features.length > 0
          ? saved.features
          : [{ index: "01", title: "", summary: "" }]
      );
      setSpecifications(saved.specifications);
      setInTheBox(saved.inTheBox);
      setAdditionalInformation(saved.additionalInformation);
      setVariants(saved.variants);

      setSavedSnapshot(
        buildSerializableSnapshot({
          name: saved.name,
          priceInput: String(saved.price),
          slug: saved.slug,
          skuPrefix: saved.skuPrefix,
          category: saved.category,
          tagline: saved.tagline,
          shortDescription: saved.shortDescription,
          fullDescription: saved.fullDescription,
          highlights: saved.highlights,
          availabilityStatus: saved.availabilityStatus,
          features:
            saved.features.length > 0
              ? saved.features
              : [{ index: "01", title: "", summary: "" }],
          specifications: saved.specifications,
          inTheBox: saved.inTheBox,
          additionalInformation: saved.additionalInformation,
          variants: saved.variants,
        })
      );

      try {
        window.localStorage.removeItem(draftStorageKey);
      } catch {
        // Ignore
      }
      setStatusMessage(
        `Saved all fields for "${saved.name}" directly to Supabase public.products.`
      );
      router.refresh();
    } catch {
      setErrorMessage("Network error while saving product.");
    } finally {
      setSavingProduct(false);
    }
  };

  const handleDeleteProduct = async () => {
    if (!initialProduct?.id) return;
    setDeletingProduct(true);
    setErrorMessage(null);
    try {
      const response = await fetch(
        `/api/admin/products?id=${encodeURIComponent(initialProduct.id)}`,
        { method: "DELETE" }
      );
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        setErrorMessage(data.error ?? "Could not delete product.");
        return;
      }
      try {
        window.localStorage.removeItem(draftStorageKey);
      } catch {
        // Ignore
      }
      router.push("/admin?tab=products");
      router.refresh();
    } catch {
      setErrorMessage("Network error while deleting product.");
    } finally {
      setDeletingProduct(false);
    }
  };

  const handleBackNavigation = () => {
    if (isDirty) {
      setShowLeaveConfirm(true);
      return;
    }
    router.push("/admin?tab=products");
  };

  // Image choices available for Finishes / Variants selector
  const variantImageOptions = useMemo(() => {
    return previewGallery.map((g, idx) => ({
      url: g.url,
      label: g.isPrimary
        ? `Primary — ${g.label}`
        : `Image ${idx + 1} — ${g.label}`,
    }));
  }, [previewGallery]);

  return (
    <div className="min-h-screen bg-[#F5F1E9] pt-24 pb-24 text-[#17212B]">
      {/* Hidden input for replacing an individual existing image */}
      <input
        ref={replaceInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        onChange={(e) => void handleReplaceFileChosen(e)}
        className="hidden"
      />

      {/* Sticky Studio Action Bar */}
      <div className="sticky top-16 z-30 border-y border-[#DDD4C6] bg-[#F5F1E9]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-6 py-4 md:flex-row md:items-center md:justify-between md:px-10">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleBackNavigation}
              className="inline-flex h-10 items-center gap-2 border border-[#DDD4C6] bg-[#FFFFFF] px-4 text-xs font-semibold uppercase tracking-[0.12em] text-[#17212B] transition-colors hover:border-[#17212B]"
            >
              ← Back to Products
            </button>

            <div>
              <p className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[0.18em] text-[#B84A1E]">
                {mode === "create"
                  ? "New Product Studio"
                  : `Editing // ${derivedSku}`}
              </p>
              <h1 className="font-editorial text-xl font-bold tracking-[-0.02em] text-[#17212B] sm:text-2xl">
                {name.trim() || "Untitled ITZU Product"}
              </h1>
            </div>

            {isDirty ? (
              <span className="border border-[#B84A1E]/40 bg-[#E87545]/15 px-2.5 py-1 font-[family-name:var(--font-mono)] text-[10px] font-semibold uppercase tracking-[0.12em] text-[#B84A1E]">
                Unsaved changes
              </span>
            ) : mode === "edit" ? (
              <span className="border border-emerald-700/25 bg-emerald-50 px-2.5 py-1 font-[family-name:var(--font-mono)] text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-900">
                Synced with Supabase
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {mode === "edit" && (
              <Link
                href={`/products/${derivedSlug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center border border-[#DDD4C6] bg-[#FFFFFF] px-4 text-xs font-semibold uppercase tracking-[0.12em] text-[#17212B] hover:border-[#17212B]"
              >
                Open Live Page ↗
              </Link>
            )}

            <button
              type="button"
              onClick={handleSaveLocalDraft}
              className="inline-flex h-10 items-center border border-[#17212B]/25 bg-[#FFFFFF] px-4 text-xs font-semibold uppercase tracking-[0.12em] text-[#17212B] hover:bg-[#E8D9C5]/45"
            >
              Save Local Draft
            </button>

            <button
              type="button"
              onClick={() => setExpandedPreview((prev) => !prev)}
              className="hidden h-10 items-center border border-[#DDD4C6] bg-[#FFFFFF] px-4 text-xs font-semibold uppercase tracking-[0.12em] text-[#17212B] hover:border-[#17212B] xl:inline-flex"
            >
              {expandedPreview
                ? "Split Editor & Preview"
                : "Full Storefront Preview"}
            </button>

            <button
              type="submit"
              form="bloop-product-editor-form"
              disabled={savingProduct}
              className="inline-flex h-10 items-center justify-center bg-[#E87545] px-6 text-xs font-bold uppercase tracking-[0.12em] text-[#17212B] transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {savingProduct
                ? mode === "create"
                  ? "Publishing..."
                  : "Updating..."
                : mode === "create"
                  ? "Publish Product"
                  : "Update Product"}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <div className="mx-auto mt-8 max-w-[1440px] px-6 md:px-10">
        {showLeaveConfirm && (
          <div
            role="alertdialog"
            aria-label="Unsaved changes confirmation"
            className="mb-6 flex flex-col justify-between gap-4 border border-[#B84A1E] bg-[#FFFFFF] p-5 sm:flex-row sm:items-center"
          >
            <div>
              <p className="font-semibold text-[#17212B]">
                You have unsaved changes or queued uploads.
              </p>
              <p className="mt-1 text-xs text-[#555E67]">
                Leaving now will discard unsaved edits unless you save a local
                draft or publish first.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowLeaveConfirm(false)}
                className="inline-flex h-9 items-center border border-[#DDD4C6] bg-[#FFFFFF] px-4 text-xs font-semibold text-[#17212B]"
              >
                Stay in Editor
              </button>
              <button
                type="button"
                onClick={() => router.push("/admin?tab=products")}
                className="inline-flex h-9 items-center bg-[#B84A1E] px-4 text-xs font-semibold text-[#FFFFFF]"
              >
                Leave Without Saving
              </button>
            </div>
          </div>
        )}

        {availableDraft && (
          <div className="mb-6 flex flex-col justify-between gap-3 border border-[#DDD4C6] bg-[#FFFFFF] px-5 py-4 sm:flex-row sm:items-center">
            <p className="text-xs text-[#555E67]">
              A local browser draft saved at{" "}
              <strong className="text-[#17212B]">
                {new Date(availableDraft.savedAt).toLocaleString("en-IN", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </strong>{" "}
              is available for this editor.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleRestoreDraft}
                className="h-8 border border-[#17212B] px-3 text-xs font-semibold text-[#17212B] hover:bg-[#17212B] hover:text-[#FFFFFF]"
              >
                Restore Draft
              </button>
              <button
                type="button"
                onClick={handleDiscardDraft}
                className="h-8 border border-[#DDD4C6] px-3 text-xs text-[#555E67] hover:text-[#B84A1E]"
              >
                Discard
              </button>
            </div>
          </div>
        )}

        {statusMessage && (
          <div
            role="status"
            className="mb-6 border border-emerald-700/25 bg-emerald-50 px-5 py-3.5 text-sm text-emerald-950"
          >
            {statusMessage}
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="mb-6 border border-[#B84A1E]/40 bg-[#E87545]/10 px-5 py-3.5 text-sm font-medium text-[#B84A1E]"
          >
            {errorMessage}
          </div>
        )}

        {/* Mobile / Tablet View Switcher */}
        <div className="mb-6 flex gap-2 xl:hidden">
          <button
            type="button"
            onClick={() => setMobilePane("editor")}
            className={`h-10 flex-1 border text-xs font-semibold uppercase tracking-[0.14em] ${
              mobilePane === "editor"
                ? "border-[#17212B] bg-[#17212B] text-[#FFFFFF]"
                : "border-[#DDD4C6] bg-[#FFFFFF] text-[#555E67]"
            }`}
          >
            Product Editor
          </button>
          <button
            type="button"
            onClick={() => setMobilePane("preview")}
            className={`h-10 flex-1 border text-xs font-semibold uppercase tracking-[0.14em] ${
              mobilePane === "preview"
                ? "border-[#17212B] bg-[#17212B] text-[#FFFFFF]"
                : "border-[#DDD4C6] bg-[#FFFFFF] text-[#555E67]"
            }`}
          >
            Storefront Preview
          </button>
        </div>

        <div
          className={`grid gap-8 ${
            expandedPreview ? "grid-cols-1" : "xl:grid-cols-12 xl:items-start"
          }`}
        >
          {/* Left Column: Structured 8-Section Full-Page Form */}
          <form
            id="bloop-product-editor-form"
            onSubmit={handlePublishOrUpdate}
            noValidate
            className={`space-y-8 ${
              expandedPreview
                ? "hidden"
                : mobilePane === "preview"
                  ? "hidden xl:col-span-7 xl:block"
                  : "xl:col-span-7"
            }`}
          >
            {/* 01 // Product Images */}
            <section className="border border-[#DDD4C6] bg-[#FFFFFF] p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#DDD4C6] pb-5">
                <div>
                  <p className="font-[family-name:var(--font-mono)] text-xs font-semibold tracking-[0.16em] text-[#B84A1E] uppercase">
                    01 // Product Images
                  </p>
                  <h2 className="font-editorial mt-1 text-2xl font-bold text-[#17212B]">
                    Unlimited Gallery &amp; Primary Render
                  </h2>
                  <p className="mt-1 text-sm text-[#555E67]">
                    Upload any number of gallery angles (no fixed cap). Each image&#39;s alt text
                    also powers its storefront thumbnail label &amp; gallery caption.
                  </p>
                </div>
                {!mediaTableReady && mode === "edit" && (
                  <span className="border border-[#B84A1E]/40 bg-[#E87545]/10 px-3 py-1 font-[family-name:var(--font-mono)] text-[10px] font-semibold uppercase text-[#B84A1E]">
                    Migration pending
                  </span>
                )}
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  if (e.dataTransfer.files?.length) {
                    void handleFilesSelected(e.dataTransfer.files);
                  }
                }}
                className={`mt-6 border-2 border-dashed p-6 text-center transition-colors sm:p-8 ${
                  dragActive
                    ? "border-[#E87545] bg-[#E87545]/10"
                    : "border-[#C7BEB0] bg-[#F5F1E9]/55"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={(e) => {
                    if (e.target.files?.length) {
                      void handleFilesSelected(e.target.files);
                    }
                    e.target.value = "";
                  }}
                  className="hidden"
                />
                <p className="font-editorial text-lg font-bold text-[#17212B]">
                  Drop product images here
                </p>
                <p className="mt-1 text-xs text-[#555E67]">
                  JPEG, PNG, WebP, or AVIF · Up to 5 MB per file · Unlimited gallery count
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={Boolean(uploadingStatus)}
                  className="mt-4 inline-flex min-h-10 items-center justify-center bg-[#17212B] px-5 text-xs font-semibold uppercase tracking-[0.14em] text-[#FFFFFF] transition-colors hover:bg-[#E87545] hover:text-[#17212B] disabled:opacity-50"
                >
                  Choose Image Files
                </button>

                {uploadingStatus && (
                  <div
                    aria-live="polite"
                    className="mx-auto mt-5 max-w-md space-y-1.5 text-left"
                  >
                    <div className="h-2 w-full overflow-hidden bg-[#E8D9C5]">
                      <div
                        className="h-full bg-[#E87545] transition-all duration-150"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                    <p className="font-[family-name:var(--font-mono)] text-[11px] text-[#555E67]">
                      {uploadingStatus} ({uploadProgress}%)
                    </p>
                  </div>
                )}
              </div>

              {mode === "create" && queuedFiles.length > 0 && (
                <div className="mt-6 space-y-4">
                  <p className="font-[family-name:var(--font-mono)] text-xs font-semibold uppercase text-[#555E67]">
                    Queued Gallery Images ({queuedFiles.length}) — Uploaded when published
                  </p>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {queuedFiles.map((item, idx) => (
                      <div
                        key={item.id}
                        className="flex flex-col gap-3 border border-[#DDD4C6] bg-[#F5F1E9]/45 p-4"
                      >
                        <div className="flex gap-3">
                          <div className="h-20 w-20 shrink-0 overflow-hidden border border-[#DDD4C6] bg-[#FFFFFF]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={item.previewUrl}
                              alt={item.altText || item.file.name}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {item.isPrimary ? (
                                <span className="bg-[#17212B] px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px] font-semibold uppercase text-[#FFFFFF]">
                                  Primary
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleSetQueuedPrimary(item.id)}
                                  className="border border-[#17212B]/25 bg-[#FFFFFF] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#17212B] hover:border-[#E87545]"
                                >
                                  Set Primary
                                </button>
                              )}
                              <span className="font-[family-name:var(--font-mono)] text-[10px] text-[#68717A]">
                                #{idx + 1} · {Math.round(item.file.size / 1024)} KB
                              </span>
                            </div>
                            <p className="truncate font-[family-name:var(--font-mono)] text-[11px] text-[#555E67]">
                              {item.file.name}
                            </p>
                          </div>
                        </div>

                        <input
                          type="text"
                          value={item.altText}
                          maxLength={300}
                          onChange={(e) =>
                            setQueuedFiles((prev) =>
                              prev.map((q) =>
                                q.id === item.id
                                  ? { ...q, altText: e.target.value }
                                  : q
                              )
                            )
                          }
                          placeholder="Label / Alt text (e.g. Front View)"
                          className="h-9 w-full border border-[#DDD4C6] bg-[#FFFFFF] px-3 text-xs text-[#17212B]"
                        />

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveQueued(idx, -1)}
                              className="h-8 border border-[#DDD4C6] bg-[#FFFFFF] px-2.5 text-xs font-semibold text-[#17212B] disabled:opacity-40"
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              disabled={idx === queuedFiles.length - 1}
                              onClick={() => handleMoveQueued(idx, 1)}
                              className="h-8 border border-[#DDD4C6] bg-[#FFFFFF] px-2.5 text-xs font-semibold text-[#17212B] disabled:opacity-40"
                            >
                              ↓
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveQueued(item.id)}
                            className="h-8 border border-[#B84A1E]/30 bg-[#FFFFFF] px-3 text-xs font-semibold text-[#B84A1E] hover:bg-[#E87545]/10"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {mode === "edit" && (
                <div className="mt-6 space-y-4">
                  <p className="font-[family-name:var(--font-mono)] text-xs font-semibold uppercase text-[#555E67]">
                    Saved Supabase Media ({liveMedia.length})
                  </p>
                  {liveMedia.length === 0 ? (
                    <div className="border border-dashed border-[#DDD4C6] bg-[#F5F1E9]/45 p-6 text-center text-xs text-[#555E67]">
                      No images uploaded to{" "}
                      <code className="font-mono">public.product_media</code>{" "}
                      for this product yet.
                    </div>
                  ) : (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {liveMedia.map((item, idx) => {
                        const isBusy = busyMediaId === item.id;
                        const altValue =
                          altDrafts[item.id] !== undefined
                            ? altDrafts[item.id]
                            : item.alt_text;

                        return (
                          <div
                            key={item.id}
                            className="flex flex-col gap-3 border border-[#DDD4C6] bg-[#F5F1E9]/45 p-4"
                          >
                            <div className="flex gap-3">
                              <div className="h-20 w-20 shrink-0 overflow-hidden border border-[#DDD4C6] bg-[#FFFFFF]">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={item.public_url}
                                  alt={item.alt_text || "Product media"}
                                  className="h-full w-full object-cover"
                                />
                              </div>
                              <div className="min-w-0 flex-1 space-y-1.5">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {item.is_primary ? (
                                    <span className="bg-[#17212B] px-2 py-0.5 font-[family-name:var(--font-mono)] text-[10px] font-semibold uppercase text-[#FFFFFF]">
                                      Primary
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() =>
                                        void handlePatchLiveMedia(
                                          item,
                                          { isPrimary: true },
                                          "Updated primary product image."
                                        )
                                      }
                                      className="border border-[#17212B]/25 bg-[#FFFFFF] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#17212B] hover:border-[#E87545]"
                                    >
                                      Set Primary
                                    </button>
                                  )}
                                  <span className="font-[family-name:var(--font-mono)] text-[10px] text-[#68717A]">
                                    Order #{item.display_order + 1}
                                  </span>
                                </div>
                                <p className="truncate font-[family-name:var(--font-mono)] text-[10px] text-[#68717A]">
                                  {item.storage_path}
                                </p>
                              </div>
                            </div>

                            <div className="flex gap-2">
                              <input
                                type="text"
                                aria-label="Edit image caption and alt text"
                                maxLength={300}
                                value={altValue}
                                onChange={(e) =>
                                  setAltDrafts((prev) => ({
                                    ...prev,
                                    [item.id]: e.target.value,
                                  }))
                                }
                                placeholder="Label / Alt text..."
                                className="h-8 flex-1 border border-[#DDD4C6] bg-[#FFFFFF] px-2.5 text-xs text-[#17212B]"
                              />
                              <button
                                type="button"
                                disabled={isBusy || altValue === item.alt_text}
                                onClick={() =>
                                  void handlePatchLiveMedia(
                                    item,
                                    { altText: altValue },
                                    "Saved image alt text."
                                  )
                                }
                                className="h-8 border border-[#17212B]/25 bg-[#FFFFFF] px-2.5 text-xs font-semibold text-[#17212B] disabled:opacity-40"
                              >
                                Save
                              </button>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#DDD4C6] pt-2.5">
                              <div className="flex gap-1.5">
                                <button
                                  type="button"
                                  disabled={isBusy || idx === 0}
                                  onClick={() =>
                                    void handleReorderLiveMedia(idx, -1)
                                  }
                                  className="h-8 border border-[#DDD4C6] bg-[#FFFFFF] px-2.5 text-xs font-semibold text-[#17212B] disabled:opacity-40"
                                >
                                  ↑
                                </button>
                                <button
                                  type="button"
                                  disabled={
                                    isBusy || idx === liveMedia.length - 1
                                  }
                                  onClick={() =>
                                    void handleReorderLiveMedia(idx, 1)
                                  }
                                  className="h-8 border border-[#DDD4C6] bg-[#FFFFFF] px-2.5 text-xs font-semibold text-[#17212B] disabled:opacity-40"
                                >
                                  ↓
                                </button>
                              </div>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => {
                                    setReplaceMediaId(item.id);
                                    replaceInputRef.current?.click();
                                  }}
                                  className="h-8 border border-[#17212B]/25 bg-[#FFFFFF] px-2.5 text-xs font-semibold text-[#17212B]"
                                >
                                  Replace
                                </button>

                                {confirmDeleteMediaId === item.id ? (
                                  <>
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() =>
                                        void handleDeleteLiveMedia(item)
                                      }
                                      className="h-8 bg-[#B84A1E] px-2.5 text-xs font-semibold text-[#FFFFFF]"
                                    >
                                      Confirm
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() =>
                                        setConfirmDeleteMediaId(null)
                                      }
                                      className="h-8 border border-[#DDD4C6] bg-[#FFFFFF] px-2 text-xs text-[#555E67]"
                                    >
                                      Cancel
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() =>
                                      setConfirmDeleteMediaId(item.id)
                                    }
                                    className="h-8 border border-[#B84A1E]/30 bg-[#FFFFFF] px-2.5 text-xs font-semibold text-[#B84A1E]"
                                  >
                                    Delete
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* 02 // Basic Information */}
            <section className="border border-[#DDD4C6] bg-[#FFFFFF] p-6 sm:p-8">
              <div className="flex items-center justify-between gap-2 border-b border-[#DDD4C6] pb-4">
                <div>
                  <p className="font-[family-name:var(--font-mono)] text-xs font-semibold tracking-[0.16em] text-[#B84A1E] uppercase">
                    02 // Basic Information
                  </p>
                  <h2 className="font-editorial mt-1 text-2xl font-bold text-[#17212B]">
                    Identity &amp; Storefront Positioning
                  </h2>
                </div>
                <span className="font-[family-name:var(--font-mono)] text-[10px] uppercase text-[#15803D]">
                  Persisted in public.products
                </span>
              </div>

              <div className="mt-6 space-y-5">
                <div>
                  <label
                    htmlFor={nameId}
                    className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#17212B]"
                  >
                    Product Name *
                  </label>
                  <input
                    id={nameId}
                    type="text"
                    required
                    maxLength={140}
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (fieldErrors.name) {
                        setFieldErrors((prev) => ({ ...prev, name: undefined }));
                      }
                    }}
                    placeholder="e.g. Goofy Companion"
                    className="mt-2 h-12 w-full border border-[#C7BEB0] bg-[#F5F1E9]/50 px-4 text-sm text-[#17212B] outline-none focus:border-[#17212B]"
                  />
                  {fieldErrors.name && (
                    <p className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                      {fieldErrors.name}
                    </p>
                  )}
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor={slugId}
                      className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#555E67]"
                    >
                      Storefront URL Slug
                    </label>
                    <input
                      id={slugId}
                      type="text"
                      maxLength={140}
                      value={slugInput}
                      onChange={(e) => setSlugInput(e.target.value)}
                      placeholder={derivedSlug}
                      className="mt-2 h-11 w-full border border-[#DDD4C6] bg-[#F5F1E9]/40 px-4 font-[family-name:var(--font-mono)] text-xs text-[#17212B] outline-none focus:border-[#17212B]"
                    />
                    <p className="mt-1 font-[family-name:var(--font-mono)] text-[10px] text-[#68717A]">
                      Route: /products/{derivedSlug}
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor={skuId}
                      className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#555E67]"
                    >
                      SKU Prefix
                    </label>
                    <input
                      id={skuId}
                      type="text"
                      maxLength={32}
                      value={skuInput}
                      onChange={(e) => setSkuInput(e.target.value)}
                      placeholder={derivedSku}
                      className="mt-2 h-11 w-full border border-[#DDD4C6] bg-[#F5F1E9]/40 px-4 font-[family-name:var(--font-mono)] text-xs text-[#17212B] outline-none focus:border-[#17212B]"
                    />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor={categoryId}
                      className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#555E67]"
                    >
                      Category
                    </label>
                    <input
                      id={categoryId}
                      type="text"
                      maxLength={80}
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      placeholder="e.g. Smart Companions"
                      className="mt-2 h-11 w-full border border-[#DDD4C6] bg-[#F5F1E9]/40 px-4 text-sm text-[#17212B] outline-none focus:border-[#17212B]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor={taglineId}
                      className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#555E67]"
                    >
                      Product Tagline
                    </label>
                    <input
                      id={taglineId}
                      type="text"
                      maxLength={200}
                      value={tagline}
                      onChange={(e) => setTagline(e.target.value)}
                      placeholder="e.g. A little device. A lot of personality."
                      className="mt-2 h-11 w-full border border-[#DDD4C6] bg-[#F5F1E9]/40 px-4 text-sm text-[#17212B] outline-none focus:border-[#17212B]"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* 03 // Product Descriptions, Highlights & Box Contents */}
            <section className="border border-[#DDD4C6] bg-[#FFFFFF] p-6 sm:p-8">
              <div className="flex items-center justify-between gap-2 border-b border-[#DDD4C6] pb-4">
                <div>
                  <p className="font-[family-name:var(--font-mono)] text-xs font-semibold tracking-[0.16em] text-[#B84A1E] uppercase">
                    03 // Descriptions &amp; Highlights
                  </p>
                  <h2 className="font-editorial mt-1 text-2xl font-bold text-[#17212B]">
                    Short Copy, Full Overview &amp; Highlights
                  </h2>
                </div>
                <span className="font-[family-name:var(--font-mono)] text-[10px] uppercase text-[#15803D]">
                  Persisted in public.products
                </span>
              </div>

              <div className="mt-6 space-y-6">
                <div>
                  <label
                    htmlFor={shortDescId}
                    className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#555E67]"
                  >
                    Short Description (Hero &amp; Product Cards)
                  </label>
                  <textarea
                    id={shortDescId}
                    rows={3}
                    maxLength={600}
                    value={shortDescription}
                    onChange={(e) => setShortDescription(e.target.value)}
                    placeholder="Concise introduction shown in the hero section, /products, and /shop..."
                    className="mt-2 w-full border border-[#DDD4C6] bg-[#F5F1E9]/40 p-4 text-sm leading-relaxed text-[#17212B] outline-none focus:border-[#17212B]"
                  />
                </div>

                <div>
                  <label
                    htmlFor={fullDescId}
                    className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#555E67]"
                  >
                    Full Description (Editorial Overview Section)
                  </label>
                  <textarea
                    id={fullDescId}
                    rows={5}
                    maxLength={4000}
                    value={fullDescription}
                    onChange={(e) => setFullDescription(e.target.value)}
                    placeholder="Detailed narrative explaining materials, ergonomics, everyday workflows, and companion design..."
                    className="mt-2 w-full border border-[#DDD4C6] bg-[#F5F1E9]/40 p-4 text-sm leading-relaxed text-[#17212B] outline-none focus:border-[#17212B]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#555E67]">
                      Product Highlights
                    </span>
                    <button
                      type="button"
                      onClick={() => setHighlights((prev) => [...prev, ""])}
                      className="border border-[#DDD4C6] px-3 py-1 text-xs font-semibold text-[#17212B] hover:border-[#17212B]"
                    >
                      + Add Highlight
                    </button>
                  </div>
                  <div className="mt-3 space-y-2">
                    {highlights.length === 0 ? (
                      <p className="text-xs text-[#68717A]">
                        No highlights added yet. Add concise bullet highlights displayed alongside the full overview.
                      </p>
                    ) : (
                      highlights.map((line, idx) => (
                        <div key={idx} className="flex gap-2">
                          <input
                            type="text"
                            maxLength={240}
                            value={line}
                            onChange={(e) =>
                              setHighlights((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? e.target.value : item
                                )
                              )
                            }
                            placeholder={`Highlight #${idx + 1}`}
                            className="h-10 flex-1 border border-[#DDD4C6] bg-[#F5F1E9]/40 px-3 text-sm text-[#17212B]"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setHighlights((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                            className="h-10 border border-[#DDD4C6] px-3 text-xs text-[#555E67] hover:text-[#B84A1E]"
                          >
                            Remove
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#555E67]">
                      Included in the Box
                    </span>
                    <button
                      type="button"
                      onClick={() => setInTheBox((prev) => [...prev, ""])}
                      className="border border-[#DDD4C6] px-3 py-1 text-xs font-semibold text-[#17212B] hover:border-[#17212B]"
                    >
                      + Add Item
                    </button>
                  </div>
                  <div className="mt-3 space-y-2">
                    {inTheBox.map((line, idx) => (
                      <div key={idx} className="flex gap-2">
                        <input
                          type="text"
                          maxLength={200}
                          value={line}
                          onChange={(e) =>
                            setInTheBox((prev) =>
                              prev.map((item, i) =>
                                i === idx ? e.target.value : item
                              )
                            )
                          }
                          placeholder="e.g. USB-C charging cable"
                          className="h-10 flex-1 border border-[#DDD4C6] bg-[#F5F1E9]/40 px-3 text-sm text-[#17212B]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setInTheBox((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="h-10 border border-[#DDD4C6] px-3 text-xs text-[#555E67] hover:text-[#B84A1E]"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* 04 // Pricing */}
            <section className="border border-[#DDD4C6] bg-[#FFFFFF] p-6 sm:p-8">
              <div className="flex items-center justify-between gap-2 border-b border-[#DDD4C6] pb-4">
                <div>
                  <p className="font-[family-name:var(--font-mono)] text-xs font-semibold tracking-[0.16em] text-[#B84A1E] uppercase">
                    04 // Pricing
                  </p>
                  <h2 className="font-editorial mt-1 text-2xl font-bold text-[#17212B]">
                    Catalogue Price (INR)
                  </h2>
                </div>
                <span className="font-[family-name:var(--font-mono)] text-[10px] uppercase text-[#15803D]">
                  Saved to public.products.price
                </span>
              </div>

              <div className="mt-6 grid gap-5 sm:grid-cols-2 sm:items-end">
                <div>
                  <label
                    htmlFor={priceId}
                    className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#17212B]"
                  >
                    Price in INR (₹) *
                  </label>
                  <input
                    id={priceId}
                    type="number"
                    required
                    min={0}
                    step={1}
                    value={priceInput}
                    onChange={(e) => {
                      setPriceInput(e.target.value);
                      if (fieldErrors.price) {
                        setFieldErrors((prev) => ({
                          ...prev,
                          price: undefined,
                        }));
                      }
                    }}
                    placeholder="2500"
                    className="mt-2 h-12 w-full border border-[#C7BEB0] bg-[#F5F1E9]/50 px-4 font-[family-name:var(--font-mono)] text-sm text-[#17212B] outline-none focus:border-[#17212B]"
                  />
                  {fieldErrors.price && (
                    <p className="mt-1.5 text-xs font-medium text-[#B91C1C]">
                      {fieldErrors.price}
                    </p>
                  )}
                </div>

                <div className="border border-[#DDD4C6] bg-[#F5F1E9]/50 p-4">
                  <p className="font-[family-name:var(--font-mono)] text-[10px] uppercase text-[#68717A]">
                    Formatted Storefront Display
                  </p>
                  <p className="font-editorial mt-1 text-2xl font-bold text-[#17212B]">
                    {formatInrPrice(parsedPrice)}
                  </p>
                </div>
              </div>
            </section>

            {/* 05 // Features */}
            <section className="border border-[#DDD4C6] bg-[#FFFFFF] p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DDD4C6] pb-4">
                <div>
                  <p className="font-[family-name:var(--font-mono)] text-xs font-semibold tracking-[0.16em] text-[#B84A1E] uppercase">
                    05 // Features
                  </p>
                  <h2 className="font-editorial mt-1 text-2xl font-bold text-[#17212B]">
                    Capabilities &amp; Feature Cards
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setFeatures((prev) => [
                      ...prev,
                      {
                        index: String(prev.length + 1).padStart(2, "0"),
                        title: "",
                        summary: "",
                      },
                    ])
                  }
                  className="border border-[#17212B] px-3.5 py-1.5 text-xs font-semibold text-[#17212B] hover:bg-[#17212B] hover:text-[#FFFFFF]"
                >
                  + Add Feature
                </button>
              </div>

              <div className="mt-6 space-y-4">
                {features.map((feature, idx) => (
                  <div
                    key={idx}
                    className="space-y-3 border border-[#DDD4C6] bg-[#F5F1E9]/35 p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-[family-name:var(--font-mono)] text-xs font-semibold text-[#B84A1E]">
                        FEATURE {String(idx + 1).padStart(2, "0")}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setFeatures((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                        className="text-xs text-[#555E67] hover:text-[#B84A1E]"
                      >
                        Remove
                      </button>
                    </div>
                    <input
                      type="text"
                      maxLength={120}
                      value={feature.title}
                      onChange={(e) =>
                        setFeatures((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, title: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Feature title (e.g. Bluetooth Music Controller)"
                      className="h-10 w-full border border-[#DDD4C6] bg-[#FFFFFF] px-3 text-sm text-[#17212B]"
                    />
                    <textarea
                      rows={2}
                      maxLength={400}
                      value={feature.summary}
                      onChange={(e) =>
                        setFeatures((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? { ...item, summary: e.target.value }
                              : item
                          )
                        )
                      }
                      placeholder="Concise capability summary..."
                      className="w-full border border-[#DDD4C6] bg-[#FFFFFF] p-3 text-xs leading-relaxed text-[#17212B]"
                    />
                  </div>
                ))}
              </div>
            </section>

            {/* 06 // Finishes & Variants */}
            <section className="border border-[#DDD4C6] bg-[#FFFFFF] p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DDD4C6] pb-4">
                <div>
                  <p className="font-[family-name:var(--font-mono)] text-xs font-semibold tracking-[0.16em] text-[#B84A1E] uppercase">
                    06 // Finishes &amp; Variants
                  </p>
                  <h2 className="font-editorial mt-1 text-2xl font-bold text-[#17212B]">
                    Hardware Finishes &amp; Swatches
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setVariants((prev) => [
                      ...prev,
                      {
                        id: `finish-${prev.length + 1}`,
                        name: "",
                        shortName: "",
                        tone: "warm",
                        finishNote: "",
                        swatchHex: "#17212B",
                        alt: "",
                      },
                    ])
                  }
                  className="border border-[#17212B] px-3.5 py-1.5 text-xs font-semibold text-[#17212B] hover:bg-[#17212B] hover:text-[#FFFFFF]"
                >
                  + Add Finish
                </button>
              </div>

              <div className="mt-6 space-y-4">
                {variants.map((variant, idx) => (
                  <div
                    key={`${variant.id}-${idx}`}
                    className="space-y-3 border border-[#DDD4C6] bg-[#F5F1E9]/35 p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-[family-name:var(--font-mono)] text-xs font-semibold text-[#B84A1E]">
                        FINISH {String(idx + 1).padStart(2, "0")}
                      </span>
                      {variants.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setVariants((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="text-xs text-[#555E67] hover:text-[#B84A1E]"
                        >
                          Remove
                        </button>
                      )}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <input
                        type="text"
                        maxLength={100}
                        value={variant.name}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, name: e.target.value } : item
                            )
                          )
                        }
                        placeholder="Finish full name (e.g. Deep Navy & Burnt Orange)"
                        className="h-10 border border-[#DDD4C6] bg-[#FFFFFF] px-3 text-xs text-[#17212B]"
                      />
                      <input
                        type="text"
                        maxLength={40}
                        value={variant.shortName}
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, shortName: e.target.value }
                                : item
                            )
                          )
                        }
                        placeholder="Button label (e.g. Navy Orange)"
                        className="h-10 border border-[#DDD4C6] bg-[#FFFFFF] px-3 text-xs text-[#17212B]"
                      />
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="flex items-center gap-2 border border-[#DDD4C6] bg-[#FFFFFF] px-2.5">
                        <input
                          type="color"
                          aria-label="Finish swatch color"
                          value={variant.swatchHex}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, swatchHex: e.target.value }
                                  : item
                              )
                            )
                          }
                          className="h-7 w-8 cursor-pointer border-0 bg-transparent p-0"
                        />
                        <input
                          type="text"
                          value={variant.swatchHex}
                          maxLength={16}
                          onChange={(e) =>
                            setVariants((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, swatchHex: e.target.value }
                                  : item
                              )
                            )
                          }
                          className="h-9 w-full font-[family-name:var(--font-mono)] text-xs text-[#17212B] outline-none"
                        />
                      </div>

                      <select
                        value={variant.tone}
                        aria-label="Finish palette tone"
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? {
                                    ...item,
                                    tone: e.target.value as
                                      | "warm"
                                      | "dark"
                                      | "cool",
                                  }
                                : item
                            )
                          )
                        }
                        className="h-10 border border-[#DDD4C6] bg-[#FFFFFF] px-3 text-xs text-[#17212B]"
                      >
                        <option value="warm">Tone: Warm</option>
                        <option value="dark">Tone: Dark</option>
                        <option value="cool">Tone: Cool</option>
                      </select>

                      <select
                        value={variant.image ?? ""}
                        aria-label="Linked finish image"
                        onChange={(e) =>
                          setVariants((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? {
                                    ...item,
                                    image: e.target.value || undefined,
                                  }
                                : item
                            )
                          )
                        }
                        className="h-10 border border-[#DDD4C6] bg-[#FFFFFF] px-3 text-xs text-[#17212B]"
                      >
                        <option value="">Default (Primary image)</option>
                        {variantImageOptions.map((opt, optIdx) => (
                          <option key={`${opt.url}-${optIdx}`} value={opt.url}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <input
                      type="text"
                      maxLength={240}
                      value={variant.finishNote}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? { ...item, finishNote: e.target.value }
                              : item
                          )
                        )
                      }
                      placeholder="Finish material note (e.g. Anodized matte chassis with brushed hardware)"
                      className="h-10 w-full border border-[#DDD4C6] bg-[#FFFFFF] px-3 text-xs text-[#17212B]"
                    />
                  </div>
                ))}
              </div>
            </section>

            {/* 07 // Technical Specifications & Additional Information */}
            <section className="border border-[#DDD4C6] bg-[#FFFFFF] p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DDD4C6] pb-4">
                <div>
                  <p className="font-[family-name:var(--font-mono)] text-xs font-semibold tracking-[0.16em] text-[#B84A1E] uppercase">
                    07 // Specifications &amp; Additional Info
                  </p>
                  <h2 className="font-editorial mt-1 text-2xl font-bold text-[#17212B]">
                    Hardware Spec Table &amp; Notes
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSpecifications((prev) => [
                      ...prev,
                      { label: "", value: "" },
                    ])
                  }
                  className="border border-[#17212B] px-3.5 py-1.5 text-xs font-semibold text-[#17212B] hover:bg-[#17212B] hover:text-[#FFFFFF]"
                >
                  + Add Specification
                </button>
              </div>

              <div className="mt-6 space-y-6">
                <div className="space-y-3">
                  {specifications.map((spec, idx) => (
                    <div
                      key={idx}
                      className="grid gap-2 sm:grid-cols-[1fr_1.4fr_auto]"
                    >
                      <input
                        type="text"
                        maxLength={120}
                        value={spec.label}
                        onChange={(e) =>
                          setSpecifications((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, label: e.target.value } : item
                            )
                          )
                        }
                        placeholder="Label (e.g. Connectivity)"
                        className="h-10 border border-[#DDD4C6] bg-[#F5F1E9]/40 px-3 text-xs font-semibold text-[#17212B]"
                      />
                      <input
                        type="text"
                        maxLength={300}
                        value={spec.value}
                        onChange={(e) =>
                          setSpecifications((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, value: e.target.value } : item
                            )
                          )
                        }
                        placeholder="Value (e.g. Wi-Fi and Bluetooth)"
                        className="h-10 border border-[#DDD4C6] bg-[#F5F1E9]/40 px-3 text-xs text-[#17212B]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setSpecifications((prev) =>
                            prev.filter((_, i) => i !== idx)
                          )
                        }
                        className="h-10 border border-[#DDD4C6] bg-[#FFFFFF] px-3 text-xs text-[#555E67] hover:text-[#B84A1E]"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>

                <div className="border-t border-[#DDD4C6] pt-5">
                  <label
                    htmlFor={additionalInfoId}
                    className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#555E67]"
                  >
                    Additional Information
                  </label>
                  <textarea
                    id={additionalInfoId}
                    rows={3}
                    maxLength={2000}
                    value={additionalInformation}
                    onChange={(e) => setAdditionalInformation(e.target.value)}
                    placeholder="Development stage notes, warranty guidance, shipping disclosures, or care instructions..."
                    className="mt-2 w-full border border-[#DDD4C6] bg-[#F5F1E9]/40 p-4 text-sm leading-relaxed text-[#17212B] outline-none focus:border-[#17212B]"
                  />
                </div>
              </div>
            </section>

            {/* 08 // Product Status & Publishing */}
            <section className="border border-[#DDD4C6] bg-[#FFFFFF] p-6 sm:p-8">
              <div className="border-b border-[#DDD4C6] pb-4">
                <p className="font-[family-name:var(--font-mono)] text-xs font-semibold tracking-[0.16em] text-[#B84A1E] uppercase">
                  08 // Product Status &amp; Publishing
                </p>
                <h2 className="font-editorial mt-1 text-2xl font-bold text-[#17212B]">
                  Publication Controls
                </h2>
              </div>

              <div className="mt-6 space-y-5">
                <div className="max-w-xs">
                  <label
                    htmlFor={statusId}
                    className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#555E67]"
                  >
                    Storefront Availability Status
                  </label>
                  <select
                    id={statusId}
                    value={availabilityStatus}
                    onChange={(e) =>
                      setAvailabilityStatus(
                        e.target.value as
                          | "Available"
                          | "Coming Soon"
                          | "Pre-Order"
                      )
                    }
                    className="mt-2 h-11 w-full border border-[#DDD4C6] bg-[#F5F1E9]/40 px-3 text-sm text-[#17212B]"
                  >
                    <option value="Available">Available</option>
                    <option value="Coming Soon">Coming Soon</option>
                    <option value="Pre-Order">Pre-Order</option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#DDD4C6] pt-6">
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="submit"
                      disabled={savingProduct}
                      className="inline-flex min-h-12 items-center justify-center bg-[#E87545] px-7 text-sm font-bold text-[#17212B] transition-opacity hover:opacity-90 disabled:opacity-50"
                    >
                      {savingProduct
                        ? mode === "create"
                          ? "Publishing Product..."
                          : "Saving Changes..."
                        : mode === "create"
                          ? "Publish Product to Storefront"
                          : "Save & Update Product"}
                    </button>

                    <button
                      type="button"
                      onClick={handleSaveLocalDraft}
                      className="inline-flex min-h-12 items-center justify-center border border-[#17212B] bg-[#FFFFFF] px-6 text-sm font-semibold text-[#17212B] hover:bg-[#17212B] hover:text-[#FFFFFF]"
                    >
                      Save Local Draft
                    </button>
                  </div>

                  {mode === "edit" && (
                    <div>
                      {confirmDeleteProduct ? (
                        <div className="flex flex-wrap items-center gap-2 border border-[#B84A1E] bg-[#E87545]/10 px-4 py-2">
                          <span className="text-xs font-medium text-[#17212B]">
                            Delete product &amp; {liveMedia.length} Storage image(s)?
                          </span>
                          <button
                            type="button"
                            disabled={deletingProduct}
                            onClick={() => void handleDeleteProduct()}
                            className="h-8 bg-[#B84A1E] px-3 text-xs font-semibold text-[#FFFFFF]"
                          >
                            {deletingProduct ? "Deleting..." : "Confirm Delete"}
                          </button>
                          <button
                            type="button"
                            disabled={deletingProduct}
                            onClick={() => setConfirmDeleteProduct(false)}
                            className="h-8 border border-[#DDD4C6] bg-[#FFFFFF] px-3 text-xs text-[#555E67]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteProduct(true)}
                          className="inline-flex min-h-11 items-center border border-[#B84A1E]/40 bg-[#FFFFFF] px-5 text-xs font-semibold uppercase tracking-[0.12em] text-[#B84A1E] hover:bg-[#E87545]/10"
                        >
                          Delete Product
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </section>
          </form>

          {/* Right Column: Sticky Live Storefront Preview */}
          <aside
            className={
              expandedPreview
                ? "block"
                : mobilePane === "editor"
                  ? "hidden xl:sticky xl:top-36 xl:col-span-5 xl:block"
                  : "block xl:sticky xl:top-36 xl:col-span-5"
            }
          >
            <ProductStorefrontPreview
              name={name}
              slug={derivedSlug}
              skuPrefix={derivedSku}
              category={category}
              tagline={tagline}
              shortDescription={shortDescription}
              fullDescription={fullDescription}
              highlights={highlights}
              price={parsedPrice}
              availabilityStatus={availabilityStatus}
              gallery={previewGallery}
              variants={variants}
              features={features}
              specifications={specifications}
              inTheBox={inTheBox}
              additionalInformation={additionalInformation}
            />
          </aside>
        </div>
      </div>
    </div>
  );
}
