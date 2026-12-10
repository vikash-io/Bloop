export type ExpressionId = "blinking" | "happy" | "sleeping" | "touch" | "idle";

export interface ExpressionState {
  id: ExpressionId;
  label: string;
  code: string;
  description: string;
  triggerLabel: string;
}

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  durationLabel: string;
  elapsedLabel: string;
  progressPct: number;
  artAccent: string;
}

export interface PhotoFrameItem {
  id: string;
  title: string;
  sourceNote: string;
  palette: [string, string, string];
  motif: "horizon" | "orbit" | "arch";
}

export interface EssentialSpec {
  number: string;
  title: string;
  summary: string;
  detail: string;
}

export const EXPRESSION_STATES: ExpressionState[] = [
  {
    id: "blinking",
    label: "Blinking",
    code: "01 // ATTENTIVE",
    description:
      "Natural rhythmic blinks that keep the device feeling quietly alive beside your workspace.",
    triggerLabel: "Idle cycle",
  },
  {
    id: "happy",
    label: "Happy",
    code: "02 // DELIGHTED",
    description:
      "Warm curved optical arcs when you pick Goofy up or wake the companion display.",
    triggerLabel: "Wake / Greet",
  },
  {
    id: "sleeping",
    label: "Sleeping",
    code: "03 // REST",
    description:
      "Gentle resting eyelids when Goofy settles down into quiet standby.",
    triggerLabel: "Low-power rest",
  },
  {
    id: "touch",
    label: "Touch Reaction",
    code: "04 // RESPONSIVE",
    description:
      "Immediate visual response when tapping directly on the front glass visor.",
    triggerLabel: "Tap display",
  },
  {
    id: "idle",
    label: "Idle Animations",
    code: "05 // AMBIENT",
    description:
      "Subtle glance shifts and ambient animations while carried on your keys or bag.",
    triggerLabel: "Ambient glance",
  },
];

export const MUSIC_TRACKS: MusicTrack[] = [
  {
    id: "m-1",
    title: "Ivory Morning",
    artist: "Kenji Sato",
    album: "Studio Sessions 02",
    durationLabel: "03:34",
    elapsedLabel: "01:42",
    progressPct: 48,
    artAccent: "#E87545",
  },
  {
    id: "m-2",
    title: "Harbour Line",
    artist: "Nora Lin",
    album: "Sand & Salt",
    durationLabel: "03:08",
    elapsedLabel: "02:05",
    progressPct: 66,
    artAccent: "#17212B",
  },
  {
    id: "m-3",
    title: "Keychain Signal",
    artist: "Atelier Mono",
    album: "Frequency 04",
    durationLabel: "04:02",
    elapsedLabel: "01:12",
    progressPct: 30,
    artAccent: "#E8D9C5",
  },
];

export const PHOTO_FRAME_ITEMS: PhotoFrameItem[] = [
  {
    id: "pf-1",
    title: "Warm Horizon",
    sourceNote: "Transferred from phone via Wi-Fi companion sync",
    palette: ["#17212B", "#E87545", "#F5F1E9"],
    motif: "horizon",
  },
  {
    id: "pf-2",
    title: "Sandstone Orbit",
    sourceNote: "Stored locally on Goofy",
    palette: ["#25303C", "#E8D9C5", "#E87545"],
    motif: "orbit",
  },
  {
    id: "pf-3",
    title: "Ivory Arch",
    sourceNote: "Touch screen to advance stored photo",
    palette: ["#17212B", "#68717A", "#F5F1E9"],
    motif: "arch",
  },
];

export const EVERYDAY_ESSENTIALS: EssentialSpec[] = [
  {
    number: "01",
    title: "Clock & Date",
    summary: "Clear everyday timekeeping",
    detail:
      "Switch cleanly to a high-contrast clock and date view whenever Goofy rests on your desk.",
  },
  {
    number: "02",
    title: "Battery & Low-Battery Warning",
    summary: "Percentage readout + alert",
    detail:
      "Check remaining battery percentage at a glance, with a timely low-battery alert before recharge.",
  },
  {
    number: "03",
    title: "Adjustable Display Brightness",
    summary: "Tune for daylight or night",
    detail:
      "Step brightness up for outdoor commutes or dim down softly for evening desks.",
  },
  {
    number: "04",
    title: "Rechargeable Battery",
    summary: "USB-C top-up",
    detail:
      "Built-in rechargeable cell powered via the recessed bottom USB-C charging port.",
  },
  {
    number: "05",
    title: "Wi-Fi & Bluetooth",
    summary: "Dual wireless connection",
    detail:
      "Bluetooth connects to your phone for music controls; Wi-Fi enables transferring photos to Goofy.",
  },
];
