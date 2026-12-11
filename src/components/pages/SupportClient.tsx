"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { BLOOP_FAQS } from "@/data/bloop";
import { useCatalog } from "@/components/products/CatalogProvider";

export function SupportClient() {
  const { products } = useCatalog();
  const [faqScope, setFaqScope] = useState<string>("all");
  const [openFaqId, setOpenFaqId] = useState<string>(BLOOP_FAQS[0].id);

  const nameId = useId();
  const emailId = useId();
  const productSelectId = useId();
  const topicId = useId();
  const msgId = useId();
  const nameErrorId = useId();
  const emailErrorId = useId();
  const msgErrorId = useId();

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const msgRef = useRef<HTMLTextAreaElement>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [selectedProduct, setSelectedProduct] = useState("general");
  const [topic, setTopic] = useState("General Enquiry");
  const [message, setMessage] = useState("");
  const [nameInvalid, setNameInvalid] = useState(false);
  const [emailInvalid, setEmailInvalid] = useState(false);
  const [messageInvalid, setMessageInvalid] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [persistedToDb, setPersistedToDb] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [dbStatus, setDbStatus] = useState<"checking" | "connected" | "offline">(
    "checking"
  );

  useEffect(() => {
    let active = true;
    fetch("/api/health/supabase")
      .then((res) => res.json() as Promise<{ connected?: boolean }>)
      .then((data) => {
        if (!active) return;
        setDbStatus(data.connected ? "connected" : "offline");
      })
      .catch(() => {
        if (active) setDbStatus("offline");
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredFaqs = useMemo(() => {
    if (faqScope === "all") return BLOOP_FAQS;
    return BLOOP_FAQS.filter((f) => f.productSlug === faqScope);
  }, [faqScope]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    const isNameEmpty = !name.trim();
    const emailInput = emailRef.current;
    const isEmailBad = !emailInput || !emailInput.checkValidity();
    const isMsgEmpty = !message.trim();

    setNameInvalid(isNameEmpty);
    setEmailInvalid(isEmailBad);
    setMessageInvalid(isMsgEmpty);

    if (isNameEmpty) {
      nameRef.current?.focus();
      return;
    }
    if (isEmailBad) {
      emailInput?.focus();
      return;
    }
    if (isMsgEmpty) {
      msgRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          productSlug: selectedProduct,
          topic,
          message: message.trim(),
        }),
      });
      const result = (await response.json()) as {
        ok?: boolean;
        persisted?: boolean;
        error?: string;
      };

      if (!response.ok || !result.ok) {
        setSubmitError(
          result.error ?? "Unable to submit right now. Please try again."
        );
        return;
      }

      setPersistedToDb(Boolean(result.persisted));
      setSubmitted(true);
    } catch {
      setSubmitError("Network error while reaching ITZU Support.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F5F1E9] text-[#17212B]">
      <section className="border-b border-[#DDD4C6] py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.18em] text-[#B84A1E] uppercase">
            ITZU Support
          </p>
          <h1
            id="main-heading"
            className="font-editorial mt-2 text-4xl font-bold tracking-[-0.035em] text-[#17212B] sm:text-5xl"
          >
            Company &amp; Product Support
          </h1>
          <p className="prose-pretty mt-3 max-w-xl text-base text-[#555E67]">
            General ITZU enquiries, product-specific help, setup guidance, FAQs, and
            direct contact requests.
          </p>
        </div>
      </section>

      {/* General & Product-Specific Guides */}
      <section className="border-b border-[#DDD4C6] bg-[#FFFFFF] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            <div className="border border-[#DDD4C6] bg-[#F5F1E9] p-7">
              <p className="font-[family-name:var(--font-mono)] text-xs font-semibold text-[#B84A1E]">
                01 // GENERAL ENQUIRIES
              </p>
              <h2 className="font-editorial mt-3 text-2xl font-bold text-[#17212B]">
                ITZU Company &amp; Store
              </h2>
              <p className="prose-pretty mt-3 text-sm leading-relaxed text-[#555E67]">
                Questions about upcoming ITZU hardware, retail launch timelines, or
                general company information.
              </p>
            </div>

            <div className="border border-[#DDD4C6] bg-[#F5F1E9] p-7">
              <p className="font-[family-name:var(--font-mono)] text-xs font-semibold text-[#B84A1E]">
                02 // CONNECTIVITY
              </p>
              <h2 className="font-editorial mt-3 text-2xl font-bold text-[#17212B]">
                GOOFY Bluetooth &amp; Wi-Fi
              </h2>
              <p className="prose-pretty mt-3 text-sm leading-relaxed text-[#555E67]">
                Bluetooth handles music play/pause, skip, and track info; Wi-Fi transfers
                photos from your phone onto GOOFY&apos;s photo frame.
              </p>
            </div>

            <div className="border border-[#DDD4C6] bg-[#F5F1E9] p-7">
              <p className="font-[family-name:var(--font-mono)] text-xs font-semibold text-[#B84A1E]">
                03 // CHARGING &amp; POWER
              </p>
              <h2 className="font-editorial mt-3 text-2xl font-bold text-[#17212B]">
                USB-C &amp; Battery Alerts
              </h2>
              <p className="prose-pretty mt-3 text-sm leading-relaxed text-[#555E67]">
                Recharge via the bottom USB-C port. Battery percentage and low-battery
                warnings appear directly on the display.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQs + Contact Form with Product Selection */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start">
            {/* Filterable FAQs */}
            <div className="lg:col-span-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.16em] text-[#B84A1E] uppercase">
                    FAQs
                  </p>
                  <h2 className="font-editorial mt-2 text-3xl font-bold text-[#17212B]">
                    Answers by topic
                  </h2>
                </div>

                <div
                  role="group"
                  aria-label="Filter FAQs by product"
                  className="flex border border-[#DDD4C6] bg-[#FFFFFF]"
                >
                  <button
                    type="button"
                    aria-pressed={faqScope === "all"}
                    onClick={() => setFaqScope("all")}
                    className={`px-3 py-2 text-xs font-semibold ${
                      faqScope === "all"
                        ? "bg-[#17212B] text-[#FFFFFF]"
                        : "text-[#555E67]"
                    }`}
                  >
                    All
                  </button>
                  <button
                    type="button"
                    aria-pressed={faqScope === "general"}
                    onClick={() => setFaqScope("general")}
                    className={`px-3 py-2 text-xs font-semibold ${
                      faqScope === "general"
                        ? "bg-[#17212B] text-[#FFFFFF]"
                        : "text-[#555E67]"
                    }`}
                  >
                    ITZU
                  </button>
                  {products.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      aria-pressed={faqScope === p.slug}
                      onClick={() => setFaqScope(p.slug)}
                      className={`px-3 py-2 text-xs font-semibold ${
                        faqScope === p.slug
                          ? "bg-[#17212B] text-[#FFFFFF]"
                          : "text-[#555E67]"
                      }`}
                    >
                      {p.slug === "goofy" ? "GOOFY" : p.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-8 divide-y divide-[#DDD4C6] border-y border-[#DDD4C6] bg-[#FFFFFF]">
                {filteredFaqs.map((faq) => {
                  const expanded = openFaqId === faq.id;
                  return (
                    <div key={faq.id} className="px-5 py-4">
                      <button
                        type="button"
                        aria-expanded={expanded}
                        onClick={() => setOpenFaqId(expanded ? "" : faq.id)}
                        className="flex min-h-11 w-full items-center justify-between gap-4 text-left"
                      >
                        <div>
                          <span className="block font-[family-name:var(--font-mono)] text-[10px] tracking-wider text-[#B84A1E]">
                            {faq.category}
                          </span>
                          <span className="mt-0.5 block text-sm font-semibold text-[#17212B] sm:text-base">
                            {faq.question}
                          </span>
                        </div>
                        <span
                          aria-hidden="true"
                          className="font-[family-name:var(--font-mono)] text-base font-bold text-[#B84A1E]"
                        >
                          {expanded ? "−" : "+"}
                        </span>
                      </button>
                      {expanded && (
                        <p className="prose-pretty mt-3 text-sm leading-relaxed text-[#555E67]">
                          {faq.answer}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Contact Form with Product Selection */}
            <div
              id="contact"
              className="border border-[#DDD4C6] bg-[#FFFFFF] p-6 sm:p-9 lg:col-span-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.16em] text-[#B84A1E] uppercase">
                  Contact Form
                </p>
                {dbStatus !== "checking" && (
                  <span
                    className={`inline-flex items-center gap-1.5 border px-2.5 py-0.5 font-[family-name:var(--font-mono)] text-[10px] font-medium tracking-[0.1em] uppercase ${
                      dbStatus === "connected"
                        ? "border-[#15803D]/30 bg-[#15803D]/5 text-[#15803D]"
                        : "border-[#DDD4C6] bg-[#F5F1E9] text-[#68717A]"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`h-1.5 w-1.5 rounded-full ${
                        dbStatus === "connected" ? "bg-[#15803D]" : "bg-[#68717A]"
                      }`}
                    />
                    {dbStatus === "connected"
                      ? "Supabase Queue Connected"
                      : "Preview Mode"}
                  </span>
                )}
              </div>
              <h2 className="font-editorial mt-2 text-2xl font-bold text-[#17212B]">
                Reach ITZU Support
              </h2>

              {submitted ? (
                <div className="mt-6 border border-[#17212B] bg-[#F5F1E9] p-6">
                  <p className="font-[family-name:var(--font-mono)] text-xs font-semibold text-[#B84A1E] uppercase">
                    {persistedToDb ? "Saved to ITZU Support" : "Connected · Preview Logged"}
                  </p>
                  <p className="mt-2 text-base font-semibold text-[#17212B]">
                    Thanks, {name}. Your {topic} request ({selectedProduct.toUpperCase()})
                    has been noted.
                  </p>
                  <p className="mt-2 text-sm text-[#555E67]">
                    {persistedToDb
                      ? "Your enquiry has been stored securely via Supabase."
                      : "Supabase is connected, but the public.support_requests table is not created yet. Run supabase/schema.sql in your Supabase SQL Editor to store submissions."}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setPersistedToDb(false);
                      setSubmitError(null);
                      setName("");
                      setEmail("");
                      setMessage("");
                      setNameInvalid(false);
                      setEmailInvalid(false);
                      setMessageInvalid(false);
                    }}
                    className="mt-5 inline-flex min-h-10 items-center justify-center border border-[#17212B] px-5 text-xs font-semibold text-[#17212B] hover:bg-[#17212B] hover:text-[#FFFFFF]"
                  >
                    Submit another request
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
                  <div>
                    <label
                      htmlFor={productSelectId}
                      className="block text-sm font-semibold text-[#17212B]"
                    >
                      Product / Scope
                    </label>
                    <select
                      id={productSelectId}
                      value={selectedProduct}
                      onChange={(e) => setSelectedProduct(e.target.value)}
                      className="mt-2 min-h-11 w-full border border-[#C7BEB0] bg-[#F5F1E9] px-4 text-sm text-[#17212B]"
                    >
                      <option value="general">General ITZU Enquiry</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.slug}>
                          {p.name} ({p.category})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor={topicId}
                      className="block text-sm font-semibold text-[#17212B]"
                    >
                      Topic
                    </label>
                    <select
                      id={topicId}
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className="mt-2 min-h-11 w-full border border-[#C7BEB0] bg-[#F5F1E9] px-4 text-sm text-[#17212B]"
                    >
                      <option>General Enquiry</option>
                      <option>Setup &amp; Pairing</option>
                      <option>Bluetooth Music Controls</option>
                      <option>Wi-Fi Photo Frame</option>
                      <option>USB-C Charging &amp; Battery</option>
                    </select>
                  </div>

                  <div className="field-group">
                    <label
                      htmlFor={nameId}
                      className="block text-sm font-semibold text-[#17212B]"
                    >
                      Your name
                    </label>
                    <input
                      ref={nameRef}
                      id={nameId}
                      type="text"
                      required
                      autoComplete="name"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (nameInvalid && e.target.value.trim()) setNameInvalid(false);
                      }}
                      aria-invalid={nameInvalid}
                      aria-describedby={nameInvalid ? nameErrorId : undefined}
                      placeholder="Alex Verma"
                      className={`field-input mt-2 min-h-11 w-full border border-[#C7BEB0] bg-[#F5F1E9] px-4 text-sm text-[#17212B] placeholder:text-[#68717A] ${
                        nameInvalid ? "user-invalid-fallback" : ""
                      }`}
                    />
                    <p
                      id={nameErrorId}
                      className="field-error mt-1.5 text-xs font-medium text-[#B91C1C]"
                    >
                      Please enter your name.
                    </p>
                  </div>

                  <div className="field-group">
                    <label
                      htmlFor={emailId}
                      className="block text-sm font-semibold text-[#17212B]"
                    >
                      Email address
                    </label>
                    <input
                      ref={emailRef}
                      id={emailId}
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (emailInvalid && e.target.validity.valid) setEmailInvalid(false);
                      }}
                      aria-invalid={emailInvalid}
                      aria-describedby={emailInvalid ? emailErrorId : undefined}
                      placeholder="you@example.com"
                      className={`field-input mt-2 min-h-11 w-full border border-[#C7BEB0] bg-[#F5F1E9] px-4 text-sm text-[#17212B] placeholder:text-[#68717A] ${
                        emailInvalid ? "user-invalid-fallback" : ""
                      }`}
                    />
                    <p
                      id={emailErrorId}
                      className="field-error mt-1.5 text-xs font-medium text-[#B91C1C]"
                    >
                      Enter a valid email address (you@example.com).
                    </p>
                  </div>

                  <div className="field-group">
                    <label
                      htmlFor={msgId}
                      className="block text-sm font-semibold text-[#17212B]"
                    >
                      Message
                    </label>
                    <textarea
                      ref={msgRef}
                      id={msgId}
                      rows={4}
                      required
                      value={message}
                      onChange={(e) => {
                        setMessage(e.target.value);
                        if (messageInvalid && e.target.value.trim()) {
                          setMessageInvalid(false);
                        }
                      }}
                      aria-invalid={messageInvalid}
                      aria-describedby={messageInvalid ? msgErrorId : undefined}
                      placeholder="Tell us what you need help with..."
                      className={`field-input mt-2 w-full border border-[#C7BEB0] bg-[#F5F1E9] p-4 text-sm text-[#17212B] placeholder:text-[#68717A] ${
                        messageInvalid ? "user-invalid-fallback" : ""
                      }`}
                    />
                    <p
                      id={msgErrorId}
                      className="field-error mt-1.5 text-xs font-medium text-[#B91C1C]"
                    >
                      Please write a brief message before submitting.
                    </p>
                  </div>

                  {submitError && (
                    <p
                      role="alert"
                      className="border border-[#B91C1C]/30 bg-[#B91C1C]/5 px-3 py-2 text-xs font-medium text-[#B91C1C]"
                    >
                      {submitError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex min-h-12 w-full items-center justify-center bg-[#E87545] px-6 text-sm font-bold text-[#17212B] hover:opacity-90 disabled:opacity-60"
                  >
                    {submitting ? "Sending Request..." : "Submit Support Request"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
