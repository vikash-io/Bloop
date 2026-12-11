"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  EVERYDAY_ESSENTIALS,
  EXPRESSION_STATES,
  ExpressionId,
  MUSIC_TRACKS,
  PHOTO_FRAME_ITEMS,
} from "@/data/goofy";

function VisorEyes({ state }: { state: ExpressionId }) {
  if (state === "happy") {
    return (
      <g>
        <path
          d="M68 122 C76 105, 98 105, 106 122"
          stroke="#E87545"
          strokeWidth="7.5"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M134 122 C142 105, 164 105, 172 122"
          stroke="#E87545"
          strokeWidth="7.5"
          strokeLinecap="round"
          fill="none"
        />
      </g>
    );
  }

  if (state === "sleeping") {
    return (
      <g>
        <path
          d="M70 124 C78 133, 96 133, 104 124"
          stroke="#9CA3AF"
          strokeWidth="5.5"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M136 124 C144 133, 162 133, 170 124"
          stroke="#9CA3AF"
          strokeWidth="5.5"
          strokeLinecap="round"
          fill="none"
        />
      </g>
    );
  }

  if (state === "touch") {
    return (
      <g>
        <rect x="74" y="102" width="24" height="36" rx="12" fill="#E87545" />
        <path
          d="M136 120 C144 106, 162 106, 170 120"
          stroke="#E87545"
          strokeWidth="7.5"
          strokeLinecap="round"
          fill="none"
        />
      </g>
    );
  }

  if (state === "idle") {
    return (
      <g>
        <rect x="82" y="106" width="22" height="30" rx="11" fill="#E8D9C5" />
        <rect x="148" y="106" width="22" height="30" rx="11" fill="#E8D9C5" />
      </g>
    );
  }

  return (
    <g>
      <rect x="76" y="102" width="24" height="36" rx="12" fill="#E87545" />
      <rect x="140" y="102" width="24" height="36" rx="12" fill="#E87545" />
    </g>
  );
}

export function GoofyInteractiveDemos() {
  const shouldReduceMotion = useReducedMotion();
  const [expressionId, setExpressionId] = useState<ExpressionId>("blinking");
  const [tapTick, setTapTick] = useState(0);
  const currentExpression =
    EXPRESSION_STATES.find((e) => e.id === expressionId) ?? EXPRESSION_STATES[0];

  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const track = MUSIC_TRACKS[trackIndex];

  const [photoIndex, setPhotoIndex] = useState(0);
  const [slideshowPlaying, setSlideshowPlaying] = useState(false);
  const currentPhoto = PHOTO_FRAME_ITEMS[photoIndex];

  useEffect(() => {
    if (!slideshowPlaying) return;
    const timer = setInterval(() => {
      setPhotoIndex((i) => (i + 1) % PHOTO_FRAME_ITEMS.length);
    }, 2600);
    return () => clearInterval(timer);
  }, [slideshowPlaying]);

  const [brightness, setBrightness] = useState(85);
  const [lowBatteryDemo, setLowBatteryDemo] = useState(false);
  const [clock, setClock] = useState<{ time: string; date: string }>({
    time: "19:45",
    date: "DEC 09 · WED",
  });

  useEffect(() => {
    const syncClock = () => {
      const now = new Date();
      setClock({
        time: now.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }),
        date: now
          .toLocaleDateString([], {
            month: "short",
            day: "2-digit",
            weekday: "short",
          })
          .toUpperCase(),
      });
    };

    const t = setTimeout(syncClock, 0);
    const interval = setInterval(syncClock, 15000);
    return () => {
      clearTimeout(t);
      clearInterval(interval);
    };
  }, []);

  return (
    <>
      {/* Interactive Expressions */}
      <section
        id="expressions"
        className="border-t border-[#DDD4C6] bg-[#FFFFFF] py-20 sm:py-24"
        aria-labelledby="goofy-expressions-heading"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-6">
              <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.16em] text-[#B84A1E] uppercase">
                01 // Interactive Expressions
              </p>
              <h2
                id="goofy-expressions-heading"
                className="font-editorial mt-2 text-3xl font-bold tracking-[-0.03em] text-[#17212B] sm:text-4xl"
              >
                Expressions that feel alive.
              </h2>
              <p className="prose-pretty mt-4 text-base text-[#555E67]">
                Select a companion state or tap directly on Goofy&apos;s glass visor to
                preview blinking, happy, sleeping, idle, and touch-responsive reactions.
              </p>

              <div className="mt-8 divide-y divide-[#DDD4C6] border-y border-[#DDD4C6]">
                {EXPRESSION_STATES.map((item) => {
                  const selected = item.id === expressionId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        setExpressionId(item.id);
                        setTapTick((t) => t + 1);
                      }}
                      className={`flex min-h-13 w-full items-center justify-between px-3 py-3 text-left transition-colors ${
                        selected
                          ? "bg-[#F5F1E9] text-[#17212B]"
                          : "text-[#555E67] hover:bg-[#F5F1E9]/60 hover:text-[#17212B]"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <span
                          aria-hidden="true"
                          className={`h-2 w-2 rounded-full ${
                            selected ? "bg-[#E87545]" : "bg-[#CBD1D6]"
                          }`}
                        />
                        <span className="text-sm font-semibold text-[#17212B]">
                          {item.label}
                        </span>
                      </span>
                      <span className="font-[family-name:var(--font-mono)] text-xs text-[#68717A]">
                        {item.triggerLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="editorial-frame flex flex-col items-center border border-[#DDD4C6] bg-[#F5F1E9] p-8 sm:p-10">
                <div className="flex w-full items-center justify-between border-b border-[#DDD4C6] pb-3 font-[family-name:var(--font-mono)] text-xs text-[#68717A]">
                  <span>ITZU // GOOFY SIMULATOR</span>
                  <span className="text-[#B84A1E]">{currentExpression.code}</span>
                </div>

                <button
                  key={tapTick}
                  type="button"
                  onClick={() => {
                    setExpressionId((prev) => (prev === "touch" ? "happy" : "touch"));
                    setTapTick((t) => t + 1);
                  }}
                  aria-label={`Goofy visor showing ${currentExpression.label}. Tap to test touch reaction.`}
                  className="animate-pod-respond group my-6 flex flex-col items-center p-2"
                >
                  <svg
                    role="img"
                    aria-label={`Goofy companion pod showing ${currentExpression.label} eyes`}
                    viewBox="0 0 240 280"
                    className="h-64 w-56 drop-shadow-[0_18px_28px_rgba(23,33,43,0.2)]"
                    fill="none"
                  >
                    <defs>
                      <linearGradient id="goofyBodyGrad" x1="38" y1="52" x2="202" y2="262" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#263442" />
                        <stop offset="55%" stopColor="#17212B" />
                        <stop offset="100%" stopColor="#0F171F" />
                      </linearGradient>
                      <linearGradient id="goofyGlassSheen" x1="54" y1="72" x2="186" y2="184" gradientUnits="userSpaceOnUse">
                        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.16" />
                        <stop offset="42%" stopColor="#FFFFFF" stopOpacity="0.03" />
                        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M52 72 L52 38 C52 24, 62 16, 76 16 L108 16 C116 16, 120 22, 114 30 L84 68"
                      stroke="#7C858F"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <rect x="38" y="52" width="164" height="210" rx="42" fill="url(#goofyBodyGrad)" stroke="#2F3E4D" strokeWidth="1.5" />
                    <rect x="202" y="106" width="6" height="32" rx="3" fill="#E87545" />
                    <rect x="54" y="72" width="132" height="112" rx="28" fill="#0B1016" stroke="#283544" strokeWidth="1" />
                    <VisorEyes state={expressionId} />
                    <rect x="54" y="72" width="132" height="112" rx="28" fill="url(#goofyGlassSheen)" />
                  </svg>
                  <span className="mt-2 font-[family-name:var(--font-mono)] text-xs font-medium text-[#B84A1E]">
                    Tap visor to trigger touch reaction
                  </span>
                </button>

                <p aria-live="polite" className="text-center text-sm text-[#555E67]">
                  {currentExpression.description}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bluetooth Music Controls */}
      <section
        id="music"
        className="border-t border-[#DDD4C6] bg-[#E8D9C5] py-20 sm:py-24"
        aria-labelledby="goofy-music-heading"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="order-2 lg:order-1 lg:col-span-6">
              <div className="editorial-frame mx-auto max-w-md border border-[#CDBEAA] bg-[#17212B] p-7 text-[#F5F1E9] sm:p-9">
                <div className="flex items-center justify-between font-[family-name:var(--font-mono)] text-[11px] tracking-[0.14em] text-[#E8D9C5]">
                  <span>BLUETOOTH MUSIC DEMO</span>
                  <span className="text-[#E87545]">{isPlaying ? "PLAYING" : "PAUSED"}</span>
                </div>

                <div className="mt-5 border border-white/12 bg-[#0F161D] p-6">
                  <div className="flex items-center gap-4">
                    <div
                      aria-hidden="true"
                      className="flex h-16 w-16 shrink-0 items-center justify-center border border-white/15 bg-[#17212B]"
                    >
                      <div
                        className="h-8 w-8 rounded-full border-2"
                        style={{
                          borderColor: track.artAccent,
                          backgroundColor: `${track.artAccent}33`,
                        }}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-[family-name:var(--font-mono)] text-[10px] tracking-wider text-[#E8D9C5] uppercase">
                        {track.album}
                      </p>
                      <h3 className="font-editorial mt-0.5 truncate text-xl font-bold text-[#FFFFFF]">
                        {track.title}
                      </h3>
                      <p className="text-sm text-[#CBD1D6]">{track.artist}</p>
                    </div>
                    <div aria-hidden="true" className="flex h-6 items-end gap-1">
                      <span
                        className={`w-1 bg-[#E87545] ${
                          isPlaying ? "h-5 animate-eq-a" : "h-1.5 opacity-40"
                        }`}
                      />
                      <span
                        className={`w-1 bg-[#E87545] ${
                          isPlaying ? "h-6 animate-eq-b" : "h-1.5 opacity-40"
                        }`}
                      />
                      <span
                        className={`w-1 bg-[#E87545] ${
                          isPlaying ? "h-4 animate-eq-c" : "h-1.5 opacity-40"
                        }`}
                      />
                    </div>
                  </div>

                  <div className="mt-6">
                    <div className="h-1.5 w-full bg-white/12">
                      <div
                        className="h-full bg-[#E87545] transition-all duration-300"
                        style={{ width: `${track.progressPct}%` }}
                      />
                    </div>
                    <div className="mt-2 flex justify-between font-[family-name:var(--font-mono)] text-[11px] text-[#E8D9C5]">
                      <span>{track.elapsedLabel}</span>
                      <span>{track.durationLabel}</span>
                    </div>
                  </div>

                  <div className="mt-6 grid grid-cols-3 gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setTrackIndex((i) => (i - 1 + MUSIC_TRACKS.length) % MUSIC_TRACKS.length)
                      }
                      aria-label="Previous track"
                      className="inline-flex min-h-11 items-center justify-center border border-white/20 bg-[#17212B] text-[#FFFFFF] hover:border-[#E87545]"
                    >
                      Prev
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsPlaying((p) => !p)}
                      aria-label={isPlaying ? "Pause track" : "Play track"}
                      className="inline-flex min-h-11 items-center justify-center bg-[#E87545] text-sm font-bold text-[#17212B] hover:opacity-90"
                    >
                      {isPlaying ? "Pause" : "Play"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTrackIndex((i) => (i + 1) % MUSIC_TRACKS.length)}
                      aria-label="Next track"
                      className="inline-flex min-h-11 items-center justify-center border border-white/20 bg-[#17212B] text-[#FFFFFF] hover:border-[#E87545]"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="order-1 lg:order-2 lg:col-span-6">
              <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.16em] text-[#17212B] uppercase">
                02 // Bluetooth Music Controls
              </p>
              <h2
                id="goofy-music-heading"
                className="font-editorial mt-2 text-3xl font-bold tracking-[-0.03em] text-[#17212B] sm:text-4xl"
              >
                Your music, within reach.
              </h2>
              <p className="prose-pretty mt-4 text-base leading-relaxed text-[#17212B]/85">
                Pair Goofy with your phone over Bluetooth for play/pause, next, and
                previous track controls—displaying song title, artist, album artwork, and
                playback progress where supported.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Photo Frame */}
      <section
        id="photos"
        className="border-t border-[#DDD4C6] bg-[#F5F1E9] py-20 sm:py-24"
        aria-labelledby="goofy-photos-heading"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-6">
              <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.16em] text-[#B84A1E] uppercase">
                03 // Photo Frame Functionality
              </p>
              <h2
                id="goofy-photos-heading"
                className="font-editorial mt-2 text-3xl font-bold tracking-[-0.03em] text-[#17212B] sm:text-4xl"
              >
                Keep your moments close.
              </h2>
              <p className="prose-pretty mt-4 text-base leading-relaxed text-[#555E67]">
                Transfer photos from your phone over Wi-Fi to display stored snapshots,
                run a gentle slideshow, or tap directly on Goofy&apos;s display to switch
                photos.
              </p>

              <div className="mt-7 flex flex-wrap gap-2.5">
                {PHOTO_FRAME_ITEMS.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={idx === photoIndex}
                    onClick={() => {
                      setSlideshowPlaying(false);
                      setPhotoIndex(idx);
                    }}
                    className={`min-h-11 border px-4 py-2 text-xs font-semibold transition-colors ${
                      idx === photoIndex
                        ? "border-[#17212B] bg-[#17212B] text-[#FFFFFF]"
                        : "border-[#DDD4C6] bg-[#FFFFFF] text-[#17212B] hover:border-[#E87545]"
                    }`}
                  >
                    {item.title}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setSlideshowPlaying((p) => !p)}
                  className="min-h-11 border border-[#B84A1E] bg-[#F5F1E9] px-4 py-2 font-[family-name:var(--font-mono)] text-xs font-semibold text-[#B84A1E] transition-colors hover:bg-[#E87545] hover:text-[#17212B]"
                >
                  {slideshowPlaying ? "Pause Slideshow" : "Play Slideshow"}
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="editorial-frame flex flex-col items-center border border-[#DDD4C6] bg-[#FFFFFF] p-8">
                <button
                  type="button"
                  onClick={() => setPhotoIndex((i) => (i + 1) % PHOTO_FRAME_ITEMS.length)}
                  aria-label={`Stored photo ${currentPhoto.title}. Touch to advance.`}
                  className="group w-full max-w-[240px] border-2 border-[#17212B] bg-[#17212B] p-2.5 transition-transform duration-200 hover:scale-[1.015]"
                >
                  <div className="relative aspect-[4/4.6] w-full overflow-hidden">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={currentPhoto.id}
                        initial={shouldReduceMotion ? false : { opacity: 0.45, scale: 1.03 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={shouldReduceMotion ? undefined : { opacity: 0.45, scale: 0.98 }}
                        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                        className="h-full w-full"
                      >
                        <svg
                          role="img"
                          aria-label={`Stored photo frame preview: ${currentPhoto.title}`}
                          viewBox="0 0 240 276"
                          className="h-full w-full"
                        >
                          <rect width="240" height="276" fill={currentPhoto.palette[0]} />
                          {currentPhoto.motif === "horizon" && (
                            <>
                              <circle cx="164" cy="84" r="34" fill={currentPhoto.palette[1]} />
                              <path
                                d="M0 185 Q96 138 240 192 L240 276 L0 276 Z"
                                fill={currentPhoto.palette[2]}
                              />
                            </>
                          )}
                          {currentPhoto.motif === "orbit" && (
                            <>
                              <circle
                                cx="120"
                                cy="134"
                                r="56"
                                stroke={currentPhoto.palette[1]}
                                strokeWidth="2"
                                fill="none"
                              />
                              <circle cx="120" cy="134" r="36" fill={currentPhoto.palette[2]} />
                            </>
                          )}
                          {currentPhoto.motif === "arch" && (
                            <>
                              <rect
                                x="44"
                                y="44"
                                width="152"
                                height="232"
                                rx="76"
                                fill={currentPhoto.palette[1]}
                                opacity="0.35"
                              />
                              <rect
                                x="74"
                                y="88"
                                width="92"
                                height="188"
                                rx="46"
                                fill={currentPhoto.palette[2]}
                              />
                            </>
                          )}
                        </svg>
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </button>
                <p className="mt-4 font-editorial text-lg font-bold text-[#17212B]">
                  {currentPhoto.title}
                </p>
                <p className="mt-1 text-xs text-[#68717A]">
                  {currentPhoto.sourceNote} · Touch to change
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Clock, Date, Battery & Connectivity */}
      <section
        id="essentials"
        className="surface-navy bg-[#17212B] py-20 text-[#F5F1E9] sm:py-24"
        aria-labelledby="goofy-essentials-heading"
      >
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <p className="font-[family-name:var(--font-mono)] text-xs font-medium tracking-[0.16em] text-[#E87545] uppercase">
                04 // Clock, Date, Battery &amp; Connectivity
              </p>
              <h2
                id="goofy-essentials-heading"
                className="font-editorial mt-2 text-3xl font-bold tracking-[-0.03em] text-[#FFFFFF] sm:text-4xl"
              >
                Everyday essentials on standby.
              </h2>

              <div
                className="mt-8 border border-[#E8D9C5]/30 bg-[#0F161D] p-7 transition-opacity duration-200"
                style={{ opacity: 0.35 + (brightness / 100) * 0.65 }}
              >
                <div className="flex items-center justify-between font-[family-name:var(--font-mono)] text-xs">
                  <span className="text-[#E87545]">{clock.date}</span>
                  <span className={lowBatteryDemo ? "text-[#FCA5A5]" : "text-[#E8D9C5]"}>
                    BAT {lowBatteryDemo ? "12%" : "84%"}
                  </span>
                </div>
                <p className="font-editorial mt-5 text-5xl font-bold tracking-tight text-[#FFFFFF]">
                  {clock.time}
                </p>
                <p className="mt-4 font-[family-name:var(--font-mono)] text-[11px] text-[#E8D9C5]">
                  {lowBatteryDemo
                    ? "LOW BATTERY WARNING — CONNECT USB-C"
                    : "WI-FI READY · BLUETOOTH PAIRED"}
                </p>
              </div>

              <div className="mt-5 border border-white/15 bg-[#1E2A36] p-5">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="goofy-brightness" className="font-semibold">
                    Adjustable Display Brightness
                  </label>
                  <span className="font-[family-name:var(--font-mono)] text-[#E87545]">
                    {brightness}%
                  </span>
                </div>
                <input
                  id="goofy-brightness"
                  type="range"
                  min={20}
                  max={100}
                  value={brightness}
                  onChange={(e) => setBrightness(Number(e.target.value))}
                  className="mt-2.5 w-full accent-[#E87545]"
                />
                <div className="mt-4 flex items-center justify-between border-t border-white/15 pt-4">
                  <span className="text-xs text-[#E8D9C5]">
                    Test low-battery alert
                  </span>
                  <button
                    type="button"
                    aria-pressed={lowBatteryDemo}
                    onClick={() => setLowBatteryDemo((v) => !v)}
                    className={`min-h-9 border px-3 py-1 text-xs font-semibold ${
                      lowBatteryDemo
                        ? "border-[#FCA5A5] bg-[#B91C1C] text-[#FFFFFF]"
                        : "border-white/25 bg-[#17212B] text-[#FFFFFF]"
                    }`}
                  >
                    {lowBatteryDemo ? "12% Alert Active" : "Simulate 12%"}
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <ol className="divide-y divide-white/15 border-y border-white/15">
                {EVERYDAY_ESSENTIALS.map((item) => (
                  <li
                    key={item.number}
                    className="grid grid-cols-1 gap-2 py-5 sm:grid-cols-12 sm:gap-4"
                  >
                    <span className="font-[family-name:var(--font-mono)] text-xs font-semibold text-[#E87545] sm:col-span-2">
                      {item.number}
                    </span>
                    <div className="sm:col-span-4">
                      <h3 className="font-editorial text-base font-bold text-[#FFFFFF]">
                        {item.title}
                      </h3>
                      <p className="text-xs text-[#E8D9C5]">{item.summary}</p>
                    </div>
                    <p className="text-sm text-[#CBD1D6] sm:col-span-6">{item.detail}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
