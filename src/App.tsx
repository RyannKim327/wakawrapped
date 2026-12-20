import { useEffect, useMemo, useRef, useState } from "react";
import "./App.css";
import type { WrappedData } from "./types";
import {
  buildWrappedFromUnknown,
  fetchWakaTimeWrapped,
  parseWakaTimeJson,
} from "./lib/wakatime";
import {
  formatDate,
  formatDuration,
  formatShortDuration,
  percent,
} from "./lib/format";

type LoadState =
  | { status: "idle" }
  | { status: "loading"; message: string }
  | { status: "error"; message: string }
  | { status: "ready"; data: WrappedData };

type ShareCardStyle = "current" | "compact";

type CardThemeId =
  | "default"
  | "catppuccin-latte"
  | "catppuccin-frappe"
  | "catppuccin-macchiato"
  | "catppuccin-mocha"
  | "rose-pine"
  | "rose-pine-moon"
  | "rose-pine-dawn"
  | "tokyo-night"
  | "tokyo-night-storm"
  | "tokyo-night-day";

type CardTheme = {
  id: CardThemeId;
  name: string;
  group: string;
  light: boolean;
  bg: string;
  surface: string;
  text: string;
  muted: string;
  ink: string;
  accent: string;
  day: string;
  project: string;
  ai: string;
  border: string;
};

const CARD_THEMES: CardTheme[] = [
  {
    id: "default",
    name: "WakaWrapped",
    group: "Built-in",
    light: false,
    bg: "#121214",
    surface: "#222225",
    text: "#F5F5ED",
    muted: "#B6B6B6",
    ink: "#151515",
    accent: "#D9F875",
    day: "#FFB4D8",
    project: "#FFC68D",
    ai: "#A0E6E0",
    border: "rgba(255,255,255,0.10)",
  },
  {
    id: "catppuccin-latte",
    name: "Catppuccin Latte",
    group: "Catppuccin",
    light: true,
    bg: "#eff1f5",
    surface: "#dce0e8",
    text: "#4c4f69",
    muted: "#6c6f85",
    ink: "#4c4f69",
    accent: "#40a02b",
    day: "#ea76cb",
    project: "#fe640b",
    ai: "#179299",
    border: "rgba(76,79,105,0.18)",
  },
  {
    id: "catppuccin-frappe",
    name: "Catppuccin Frappé",
    group: "Catppuccin",
    light: false,
    bg: "#303446",
    surface: "#414559",
    text: "#c6d0f5",
    muted: "#a5adce",
    ink: "#232634",
    accent: "#a6d189",
    day: "#f4b8e4",
    project: "#ef9f76",
    ai: "#81c8be",
    border: "rgba(198,208,245,0.14)",
  },
  {
    id: "catppuccin-macchiato",
    name: "Catppuccin Macchiato",
    group: "Catppuccin",
    light: false,
    bg: "#24273a",
    surface: "#363a4f",
    text: "#cad3f5",
    muted: "#a5adcb",
    ink: "#181926",
    accent: "#a6da95",
    day: "#f5bde6",
    project: "#f5a97f",
    ai: "#8bd5ca",
    border: "rgba(202,211,245,0.14)",
  },
  {
    id: "catppuccin-mocha",
    name: "Catppuccin Mocha",
    group: "Catppuccin",
    light: false,
    bg: "#1e1e2e",
    surface: "#313244",
    text: "#cdd6f4",
    muted: "#a6adc8",
    ink: "#11111b",
    accent: "#a6e3a1",
    day: "#f5c2e7",
    project: "#fab387",
    ai: "#94e2d5",
    border: "rgba(205,214,244,0.14)",
  },
  {
    id: "rose-pine",
    name: "Rosé Pine",
    group: "Rosé Pine",
    light: false,
    bg: "#191724",
    surface: "#26233a",
    text: "#e0def4",
    muted: "#908caa",
    ink: "#191724",
    accent: "#9ccfd8",
    day: "#eb6f92",
    project: "#f6c177",
    ai: "#c4a7e7",
    border: "rgba(224,222,244,0.12)",
  },
  {
    id: "rose-pine-moon",
    name: "Rosé Pine Moon",
    group: "Rosé Pine",
    light: false,
    bg: "#232136",
    surface: "#393552",
    text: "#e0def4",
    muted: "#908caa",
    ink: "#232136",
    accent: "#9ccfd8",
    day: "#ea9a97",
    project: "#f6c177",
    ai: "#c4a7e7",
    border: "rgba(224,222,244,0.12)",
  },
  {
    id: "rose-pine-dawn",
    name: "Rosé Pine Dawn",
    group: "Rosé Pine",
    light: true,
    bg: "#faf4ed",
    surface: "#f2e9e1",
    text: "#575279",
    muted: "#797593",
    ink: "#575279",
    accent: "#56949f",
    day: "#b4637a",
    project: "#ea9d34",
    ai: "#907aa9",
    border: "rgba(87,82,121,0.16)",
  },
  {
    id: "tokyo-night",
    name: "Tokyo Night",
    group: "Tokyo Night",
    light: false,
    bg: "#1a1b26",
    surface: "#24283b",
    text: "#c0caf5",
    muted: "#9aa5ce",
    ink: "#1a1b26",
    accent: "#9ece6a",
    day: "#bb9af7",
    project: "#ff9e64",
    ai: "#7dcfff",
    border: "rgba(192,202,245,0.12)",
  },
  {
    id: "tokyo-night-storm",
    name: "Tokyo Night Storm",
    group: "Tokyo Night",
    light: false,
    bg: "#24283b",
    surface: "#2f3549",
    text: "#c0caf5",
    muted: "#a9b1d6",
    ink: "#1a1b26",
    accent: "#9ece6a",
    day: "#bb9af7",
    project: "#ff9e64",
    ai: "#7dcfff",
    border: "rgba(192,202,245,0.14)",
  },
  {
    id: "tokyo-night-day",
    name: "Tokyo Night Day",
    group: "Tokyo Night",
    light: true,
    bg: "#e1e2e7",
    surface: "#d0d5e3",
    text: "#3760bf",
    muted: "#6172b0",
    ink: "#3760bf",
    accent: "#587539",
    day: "#9854f1",
    project: "#b15c00",
    ai: "#007197",
    border: "rgba(55,96,191,0.18)",
  },
];

const CARD_THEME_MAP = Object.fromEntries(
  CARD_THEMES.map((theme) => [theme.id, theme]),
) as Record<CardThemeId, CardTheme>;

const CARD_THEME_GROUPS = CARD_THEMES.reduce<{ group: string; themes: CardTheme[] }[]>(
  (groups, theme) => {
    const last = groups[groups.length - 1];
    if (last && last.group === theme.group) last.themes.push(theme);
    else groups.push({ group: theme.group, themes: [theme] });
    return groups;
  },
  [],
);

function getCardTheme(id: CardThemeId): CardTheme {
  return CARD_THEME_MAP[id] ?? CARD_THEME_MAP.default;
}

function hexToRgbChannels(hex: string): [number, number, number] {
  const value = hex.replace("#", "");
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
  ];
}

function hexToRgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgbChannels(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}

function mixHex(colorA: string, colorB: string, amountOfB: number): string {
  const a = hexToRgbChannels(colorA);
  const b = hexToRgbChannels(colorB);
  const channel = (index: number) =>
    Math.round(a[index] * (1 - amountOfB) + b[index] * amountOfB)
      .toString(16)
      .padStart(2, "0");
  return `#${channel(0)}${channel(1)}${channel(2)}`;
}

// Dark palettes keep the guide's bright pastel cards with dark ink; light
// palettes mix each accent into the base so cards stay pastel behind dark text.
function themeCardFill(theme: CardTheme, color: string): string {
  return theme.light ? mixHex(color, theme.bg, 0.72) : color;
}

function themeCardInk(theme: CardTheme): string {
  return theme.light ? theme.text : theme.ink;
}

function themeBadgeInk(theme: CardTheme): string {
  return theme.light ? theme.bg : theme.ink;
}

const DEMO: WrappedData = {
  sourceLabel: "Demo data",
  username: "you",
  periodLabel: "Last year",
  totalSeconds: 742 * 3600 + 18 * 60,
  totalText: "742 hrs 18 mins",
  dailyAverageSeconds: 2 * 3600 + 52 * 60,
  dailyAverageText: "2 hrs 52 mins",
  activeDays: 259,
  bestDay: {
    date: "2026-11-14",
    totalSeconds: 11 * 3600 + 42 * 60,
    text: "11 hrs 42 mins",
  },
  topLanguage: { name: "TypeScript", total_seconds: 312 * 3600 },
  topProject: { name: "wakawrapped", total_seconds: 128 * 3600 },
  topMachine: { name: "pop-os", total_seconds: 540 * 3600 },
  topEditor: { name: "VS Code", total_seconds: 690 * 3600 },
  topCategory: { name: "Coding", total_seconds: 690 * 3600 },
  languages: [
    { name: "TypeScript", total_seconds: 312 * 3600 },
    { name: "Rust", total_seconds: 128 * 3600 },
    { name: "Python", total_seconds: 96 * 3600 },
    { name: "Go", total_seconds: 74 * 3600 },
    { name: "Markdown", total_seconds: 38 * 3600 },
  ],
  projects: [
    { name: "wakawrapped", total_seconds: 128 * 3600 },
    { name: "platform-api", total_seconds: 96 * 3600 },
    { name: "dotfiles", total_seconds: 54 * 3600 },
    { name: "portfolio", total_seconds: 41 * 3600 },
    { name: "notes", total_seconds: 22 * 3600 },
  ],
  machines: [
    { name: "pop-os", total_seconds: 540 * 3600 },
    { name: "work-laptop", total_seconds: 180 * 3600 },
    { name: "homelab", total_seconds: 22 * 3600 },
  ],
  categories: [
    { name: "Coding", total_seconds: 690 * 3600 },
    { name: "AI Coding", total_seconds: 38 * 3600 },
    { name: "Browsing", total_seconds: 10 * 3600 },
    { name: "Debugging", total_seconds: 4 * 3600 },
  ],
  projectsPerMonth: [
    {
      month: "2026-01",
      label: "January 2026",
      project: "platform-api",
      total_seconds: 44 * 3600,
      text: "44 hrs",
    },
    {
      month: "2026-02",
      label: "February 2026",
      project: "platform-api",
      total_seconds: 39 * 3600,
      text: "39 hrs",
    },
    {
      month: "2026-03",
      label: "March 2026",
      project: "portfolio",
      total_seconds: 28 * 3600,
      text: "28 hrs",
    },
    {
      month: "2026-04",
      label: "April 2026",
      project: "wakawrapped",
      total_seconds: 36 * 3600,
      text: "36 hrs",
    },
    {
      month: "2026-05",
      label: "May 2026",
      project: "wakawrapped",
      total_seconds: 41 * 3600,
      text: "41 hrs",
    },
    {
      month: "2026-06",
      label: "June 2026",
      project: "dotfiles",
      total_seconds: 18 * 3600,
      text: "18 hrs",
    },
  ],
  aiCodingSeconds: 38 * 3600,
  humanCodingSeconds: 690 * 3600,
};

function readHashRoute(): string | null {
  const hash = window.location.hash.replace(/^#/, "");
  const path = hash.split("?")[0];
  const m = path.match(/^\/?u\/([^/]+)\/?$/);
  if (!m) return null;
  try {
    return decodeURIComponent(m[1]);
  } catch {
    return m[1];
  }
}

function useRouteUsername(): [string | null, () => void] {
  const [routeUsername, setRouteUsername] = useState<string | null>(() =>
    readHashRoute(),
  );

  useEffect(() => {
    function handleHashChange() {
      setRouteUsername(readHashRoute());
    }
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  function navigateHome() {
    window.location.hash = "";
    setRouteUsername(null);
  }

  return [routeUsername, navigateHome];
}

function App() {
  const [routeUsername, navigateHome] = useRouteUsername();
  const [state, setState] = useState<LoadState>({ status: "idle" });
  const [pasted, setPasted] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);

  const data = state.status === "ready" ? state.data : null;

  useEffect(() => {
    if (!routeUsername) return;
    let cancelled = false;
    void (async () => {
      setState({
        status: "loading",
        message: `Loading @${routeUsername}'s WakaTime stats...`,
      });
      try {
        const wrapped = await fetchWakaTimeWrapped({ username: routeUsername });
        if (!cancelled) setState({ status: "ready", data: wrapped });
      } catch (err) {
        if (cancelled) return;
        const msg =
          err instanceof Error ? err.message : "Failed to fetch from WakaTime.";
        setState({
          status: "error",
          message:
            msg +
            " Public profiles use #/u/<username>. Requests go directly to https://wakatime.com, which does not send CORS headers, so browsers may block them. Use a proxy via VITE_WAKATIME_API_BASE or import a stats JSON file.",
        });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [routeUsername]);

  function loadFromText(text: string, sourceLabel: string) {
    try {
      setState({ status: "loading", message: "Crunching your coding year..." });
      const json = parseWakaTimeJson(text);
      const wrapped = buildWrappedFromUnknown(json, sourceLabel);
      setState({ status: "ready", data: wrapped });
    } catch (err) {
      setState({
        status: "error",
        message:
          err instanceof Error
            ? err.message
            : "Something went wrong while reading that data.",
      });
    }
  }

  async function handleFile(file: File | undefined) {
    if (!file) return;
    const text = await file.text();
    loadFromText(text, `File: ${file.name}`);
  }

  function loadDemo() {
    setState({ status: "ready", data: DEMO });
  }

  function reset() {
    navigateHome();
    setState({ status: "idle" });
    setPasted("");
    if (fileRef.current) fileRef.current.value = "";
  }

  return (
    <div className="app">
      <header className="topbar">
        <div
          className="brand"
          onClick={reset}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === "Enter" && reset()}
        >
          <span className="brand-mark">W</span>
          <span className="brand-name">wakawrapped</span>
        </div>
        <div className="topbar-right">
          {data ? (
            <button className="ghost-btn" onClick={reset}>
              New wrap
            </button>
          ) : (
            <span className="topbar-tag">your coding year, unwrapped</span>
          )}
        </div>
      </header>

      {state.status !== "ready" && (
        <main className="landing">
          <section className="hero-panel">
            <p className="eyebrow">Spotify Wrapped, but for WakaTime</p>
            <h1 className="hero-title">
              <span className="hero-title-line">Your code.</span>
              <span className="hero-title-line accent">Your year.</span>
            </h1>
            <p className="hero-lead">
              See your most active day, your favorite language, the machine you
              lived on, your top project, and the project that owned each month.
            </p>
            <div className="hero-actions">
              <button className="primary-btn" onClick={loadDemo}>
                See a demo
              </button>
              <span className="hero-note">No account needed for the demo.</span>
            </div>
          </section>

          <section className="input-grid">
            <div className="card">
              <div className="card-head">
                <span className="card-step">01</span>
                <div>
                  <h2>Import a JSON file</h2>
                  <p className="muted">
                    The easiest way. Works with WakaTime stats or summaries
                    JSON.
                  </p>
                </div>
              </div>
              <label className="file-drop">
                <input
                  ref={fileRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={(e) => void handleFile(e.target.files?.[0])}
                />
                <span className="file-drop-title">Choose a .json file</span>
                <span className="file-drop-sub">
                  stats or summaries response
                </span>
              </label>
              <details className="hint" open>
                <summary>Where do I get this?</summary>
                <ul>
                  <li>
                    Public profile stats endpoint:{" "}
                    <a
                      href="https://wakatime.com/api/v1/users/current/stats/last_year"
                      target="_blank"
                      rel="noreferrer"
                    >
                      https://wakatime.com/api/v1/users/&lt;username&gt;/stats/last_year
                    </a>
                  </li>
                  <li>
                    Public profile pages on this site:{" "}
                    <a href="#/u/ryannkim327">#/u/ryannkim327</a>
                  </li>
                  <li>
                    Save the response as a <code>.json</code> file and drop it
                    here.
                  </li>
                </ul>
              </details>
            </div>

            <div className="card">
              <div className="card-head">
                <span className="card-step">02</span>
                <div>
                  <h2>Paste JSON</h2>
                  <p className="muted">
                    Paste a WakaTime API response directly.
                  </p>
                </div>
              </div>
              <textarea
                className="json-input"
                value={pasted}
                onChange={(e) => setPasted(e.target.value)}
                placeholder='{"data": { ... }}'
                spellCheck={false}
              />
              <button
                className="secondary-btn"
                onClick={() => loadFromText(pasted, "Pasted JSON")}
                disabled={!pasted.trim()}
              >
                Build my wrap
              </button>
            </div>
          </section>
          <footer className="footer">
            <p>
              Built for{" "}
              <a href="https://wakatime.com" target="_blank" rel="noreferrer">
                WakaTime
              </a>{" "}
              stats. Your data stays in your browser.
            </p>
          </footer>
        </main>
      )}

      {state.status === "ready" && data && <WrappedView data={data} />}
    </div>
  );
}

function WrappedView({ data }: { data: WrappedData }) {
  const topLangs = data.languages.slice(0, 5);
  const topProjects = data.projects.slice(0, 5);
  const topMachines = data.machines.slice(0, 4);
  const maxLang = topLangs[0]?.total_seconds || 1;
  const maxProject = topProjects[0]?.total_seconds || 1;
  const [shareStatus, setShareStatus] = useState<string>("");
  const [storyOpen, setStoryOpen] = useState(false);
  const [cardStyle, setCardStyle] = useState<ShareCardStyle>("current");
  const [cardTheme, setCardTheme] = useState<CardThemeId>("default");
  const [exporting, setExporting] = useState<"download" | "copy" | null>(null);
  const shareStatusTimer = useRef<number | null>(null);
  const activeTheme = getCardTheme(cardTheme);

  useEffect(() => {
    return () => {
      if (shareStatusTimer.current !== null) {
        window.clearTimeout(shareStatusTimer.current);
      }
    };
  }, []);

  const highlights = useMemo(() => {
    const items: {
      label: string;
      value: string;
      detail: string;
      tone: string;
    }[] = [];
    items.push({
      label: "Most active day",
      value: data.bestDay ? formatDate(data.bestDay.date) : "No data yet",
      detail: data.bestDay
        ? data.bestDay.text
        : "Import summaries to find your peak day.",
      tone: "tone-pink",
    });
    items.push({
      label: "Top language",
      value: data.topLanguage?.name || "No data",
      detail: data.topLanguage
        ? formatDuration(data.topLanguage.total_seconds)
        : "Your languages will show up here.",
      tone: "tone-lime",
    });
    items.push({
      label: "Top machine",
      value: data.topMachine?.name || "No data",
      detail: data.topMachine
        ? formatDuration(data.topMachine.total_seconds)
        : "The machine you coded on most.",
      tone: "tone-cyan",
    });
    items.push({
      label: "Top project",
      value: data.topProject?.name || "No data",
      detail: data.topProject
        ? formatDuration(data.topProject.total_seconds)
        : "Your most active project overall.",
      tone: "tone-orange",
    });
    return items;
  }, [data]);

  async function handleCopySummary() {
    try {
      await navigator.clipboard.writeText(buildShareText(data));
      flashShare("Summary copied!");
    } catch {
      flashShare("Could not copy summary.");
    }
  }

  function shareFilename(style: ShareCardStyle, themeId: CardThemeId) {
    const themePart = themeId === "default" ? "" : `${themeId}-`;
    return `wakawrapped-${style === "compact" ? "compact-" : ""}${themePart}${safeFilePart(data.periodLabel)}.png`;
  }

  async function handleDownloadImage() {
    if (exporting) return;
    setExporting("download");
    flashShare("Preparing your image…");
    try {
      const blob = await renderShareImage(data, cardStyle, cardTheme);
      downloadBlob(blob, shareFilename(cardStyle, cardTheme));
      flashShare(`Image downloaded (${cardStyle}, ${cardTheme}, 1080×1920).`);
    } catch (err) {
      flashShare(
        err instanceof Error ? err.message : "Could not create image.",
      );
    } finally {
      setExporting(null);
    }
  }

  async function handleCopyImage() {
    if (exporting) return;
    setExporting("copy");
    flashShare("Preparing your image…");
    try {
      const blob = await renderShareImage(data, cardStyle, cardTheme);
      if (navigator.clipboard && "ClipboardItem" in window) {
        const item = new ClipboardItem({ "image/png": blob });
        await navigator.clipboard.write([item]);
        flashShare(
          `Image copied to clipboard (${cardStyle}, ${cardTheme}, 1080×1920)!`,
        );
      } else {
        downloadBlob(blob, shareFilename(cardStyle, cardTheme));
        flashShare("Clipboard image not supported here. Downloaded instead.");
      }
    } catch (err) {
      flashShare(err instanceof Error ? err.message : "Could not copy image.");
    } finally {
      setExporting(null);
    }
  }

  function flashShare(msg: string) {
    if (shareStatusTimer.current !== null) {
      window.clearTimeout(shareStatusTimer.current);
    }
    setShareStatus(msg);
    shareStatusTimer.current = window.setTimeout(
      () => setShareStatus(""),
      2400,
    );
  }

  return (
    <main className="wrapped">
      <section className="wrapped-hero">
        <div className="wrapped-hero-inner">
          <p className="eyebrow">Your WakaTime Wrapped</p>
          <h1 className="wrapped-title">
            <span className="wrapped-title-small">
              {data.username ? `@${data.username}'s` : "Your"}
            </span>
            <span className="wrapped-title-big">coding year</span>
          </h1>
          <p className="wrapped-period">{data.periodLabel}</p>

          <div className="stat-row">
            <div className="stat-pill">
              <span className="stat-pill-value">{data.totalText}</span>
              <span className="stat-pill-label">total coding time</span>
            </div>
            <div className="stat-pill">
              <span className="stat-pill-value">{data.dailyAverageText}</span>
              <span className="stat-pill-label">daily average</span>
            </div>
            {data.activeDays > 0 && (
              <div className="stat-pill">
                <span className="stat-pill-value">{data.activeDays}</span>
                <span className="stat-pill-label">active days</span>
              </div>
            )}
          </div>

          <section className="share-panel" aria-label="Share and export">
            <div className="share-panel-top">
              <div className="share-panel-intro">
                <h2 className="share-panel-title">Share your wrap</h2>
                <p className="share-panel-subtitle">
                  1080 × 1920 · ready for stories
                </p>
              </div>
              <div className="share-controls">
                <label className="share-control">
                  <span className="share-control-label">Image layout</span>
                  <span className="share-select-wrap">
                    <select
                      className="card-style-select"
                      value={cardStyle}
                      onChange={(e) =>
                        setCardStyle(e.target.value as ShareCardStyle)
                      }
                    >
                      <option value="current">Current</option>
                      <option value="compact">Compact</option>
                    </select>
                    <svg
                      className="share-select-chevron"
                      viewBox="0 0 20 20"
                      aria-hidden="true"
                    >
                      <path
                        d="m5 7.5 5 5 5-5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                </label>
                <label className="share-control">
                  <span className="share-control-label">Theme</span>
                  <span className="share-theme-field">
                    <span
                      className="theme-preview"
                      style={{
                        background: `linear-gradient(135deg, ${activeTheme.accent} 0 25%, ${activeTheme.day} 25% 50%, ${activeTheme.project} 50% 75%, ${activeTheme.ai} 75% 100%)`,
                      }}
                      aria-hidden="true"
                    />
                    <span className="share-select-wrap">
                      <select
                        className="card-style-select"
                        value={cardTheme}
                        onChange={(e) =>
                          setCardTheme(e.target.value as CardThemeId)
                        }
                      >
                        {CARD_THEME_GROUPS.map((group) => (
                          <optgroup key={group.group} label={group.group}>
                            {group.themes.map((theme) => (
                              <option key={theme.id} value={theme.id}>
                                {theme.name}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                      <svg
                        className="share-select-chevron"
                        viewBox="0 0 20 20"
                        aria-hidden="true"
                      >
                        <path
                          d="m5 7.5 5 5 5-5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                  </span>
                </label>
              </div>
            </div>
            <div className="share-actions">
              <button
                className="primary-btn share-btn"
                onClick={() => void handleDownloadImage()}
                disabled={exporting !== null}
              >
                <svg
                  className="btn-icon"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    d="M12 4v11m0 0 4-4m-4 4-4-4M5 20h14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {exporting === "download" ? "Preparing…" : "Download PNG"}
              </button>
              <button
                className="secondary-btn share-btn"
                onClick={() => void handleCopyImage()}
                disabled={exporting !== null}
              >
                <svg
                  className="btn-icon"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <rect
                    x="9"
                    y="9"
                    width="11"
                    height="11"
                    rx="2.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M15 5.5A2.5 2.5 0 0 0 12.5 3H6.5A2.5 2.5 0 0 0 4 5.5v6A2.5 2.5 0 0 0 6.5 14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
                {exporting === "copy" ? "Preparing…" : "Copy image"}
              </button>
              <button
                className="ghost-btn share-btn"
                onClick={() => setStoryOpen(true)}
              >
                <svg
                  className="btn-icon"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <circle
                    cx="12"
                    cy="12"
                    r="9"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                  <path
                    d="M10 8.5v7l5.5-3.5L10 8.5Z"
                    fill="currentColor"
                  />
                </svg>
                Open story
              </button>
              <button
                className="ghost-btn share-btn"
                onClick={() => void handleCopySummary()}
              >
                <svg
                  className="btn-icon"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path
                    d="M8 7h8M8 11h8M8 15h5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                  <rect
                    x="4"
                    y="4"
                    width="16"
                    height="16"
                    rx="3"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                  />
                </svg>
                Copy summary
              </button>
            </div>
            {shareStatus && (
              <p
                className="share-status"
                role="status"
                aria-live="polite"
              >
                {shareStatus}
              </p>
            )}
            <p className="share-panel-note">
              Compact follows the Facebook Story design guide. Current keeps
              the original four-card layout.
            </p>
          </section>
          <p className="share-note muted">
            “Open story” shows your wrap as slides with Next/Previous.
          </p>

          <p className="source-note">Source: {data.sourceLabel}</p>
        </div>
      </section>

      <section className="highlights">
        {highlights.map((h) => (
          <article className={`highlight-card ${h.tone}`} key={h.label}>
            <p className="highlight-label">{h.label}</p>
            <p className="highlight-value">{h.value}</p>
            <p className="highlight-detail">{h.detail}</p>
          </article>
        ))}
      </section>

      <section className="panel-grid">
        <div className="panel">
          <div className="panel-head">
            <p className="panel-kicker">The sound of your keyboard</p>
            <h2>Top languages</h2>
          </div>
          <div className="bar-list">
            {topLangs.length === 0 && (
              <p className="muted">No language data found.</p>
            )}
            {topLangs.map((lang, i) => (
              <div className="bar-row" key={lang.name}>
                <div className="bar-meta">
                  <span className="bar-rank">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="bar-name">{lang.name}</span>
                  <span className="bar-time">
                    {formatShortDuration(lang.total_seconds)}
                  </span>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill bar-fill-lang"
                    style={{
                      width: `${Math.max(4, (lang.total_seconds / maxLang) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <div className="panel-head">
            <p className="panel-kicker">Where you built things</p>
            <h2>Top projects</h2>
          </div>
          <div className="bar-list">
            {topProjects.length === 0 && (
              <p className="muted">No project data found.</p>
            )}
            {topProjects.map((proj, i) => (
              <div className="bar-row" key={proj.name}>
                <div className="bar-meta">
                  <span className="bar-rank">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="bar-name">{proj.name}</span>
                  <span className="bar-time">
                    {formatShortDuration(proj.total_seconds)}
                  </span>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill bar-fill-project"
                    style={{
                      width: `${Math.max(4, (proj.total_seconds / maxProject) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="panel-grid">
        <div className="panel">
          <div className="panel-head">
            <p className="panel-kicker">Your battle stations</p>
            <h2>Machines</h2>
          </div>
          <div className="machine-list">
            {topMachines.length === 0 && (
              <p className="muted">No machine data found.</p>
            )}
            {topMachines.map((m, i) => {
              const total = data.machines.reduce(
                (a, x) => a + x.total_seconds,
                0,
              );
              const pct = percent(m.total_seconds, total);
              return (
                <div className="machine-row" key={m.name}>
                  <div className="machine-rank">#{i + 1}</div>
                  <div className="machine-body">
                    <div className="machine-top">
                      <span className="machine-name">{m.name}</span>
                      <span className="machine-time">
                        {formatDuration(m.total_seconds)}
                      </span>
                    </div>
                    <div className="machine-share">
                      <div className="machine-share-track">
                        <div
                          className="machine-share-fill"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="machine-pct">{pct.toFixed(0)}%</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="panel panel-accent">
          <div className="panel-head">
            <p className="panel-kicker">How you coded</p>
            <h2>AI vs human coding</h2>
            <p className="muted panel-sub">
              Based on WakaTime categories (like <code>Coding</code> and{" "}
              <code>AI Coding</code>) when they are present in your data.
            </p>
          </div>
          <AiHumanSplit
            aiSeconds={data.aiCodingSeconds}
            humanSeconds={data.humanCodingSeconds}
          />
        </div>
      </section>

      <section className="panel panel-accent">
        <div className="panel-head">
          <p className="panel-kicker">The headline</p>
          <h2>Your coding fingerprint</h2>
        </div>
        <div className="fingerprint fingerprint-grid">
          <FingerprintRow
            label="Most active day"
            value={data.bestDay ? formatDate(data.bestDay.date) : "—"}
          />
          <FingerprintRow
            label="Peak day time"
            value={data.bestDay ? data.bestDay.text : "—"}
          />
          <FingerprintRow
            label="Favorite language"
            value={data.topLanguage?.name || "—"}
          />
          <FingerprintRow
            label="Main machine"
            value={data.topMachine?.name || "—"}
          />
          <FingerprintRow
            label="Top project"
            value={data.topProject?.name || "—"}
          />
          <FingerprintRow
            label="Top editor"
            value={data.topEditor?.name || "—"}
          />
          <FingerprintRow
            label="AI coding"
            value={
              data.aiCodingSeconds > 0
                ? formatDuration(data.aiCodingSeconds)
                : "—"
            }
          />
          <FingerprintRow
            label="Human coding"
            value={
              data.humanCodingSeconds > 0
                ? formatDuration(data.humanCodingSeconds)
                : "—"
            }
          />
        </div>
      </section>

      <section className="panel panel-months">
        <div className="panel-head">
          <p className="panel-kicker">A year in chapters</p>
          <h2>Most active project each month</h2>
          <p className="muted panel-sub">
            The project that got the most time in each month. This needs
            summaries/daily data (file import or API).
          </p>
        </div>
        {data.projectsPerMonth.length === 0 ? (
          <div className="empty-months">
            <p className="empty-months-title">
              No monthly breakdown available.
            </p>
            <p className="muted">
              Import a WakaTime <strong>summaries</strong> JSON (daily data) to
              see which project dominated each month.
            </p>
          </div>
        ) : (
          <div className="month-grid">
            {data.projectsPerMonth.map((m) => (
              <div className="month-card" key={m.month}>
                <p className="month-label">{m.label}</p>
                <p className="month-project" title={m.project}>
                  {m.project}
                </p>
                <p className="month-time">{m.text}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <footer className="wrapped-footer">
        <p className="wrapped-footer-brand">
          <span className="brand-mark small">W</span> wakawrapped
        </p>
        <p className="muted">
          Made from your WakaTime data. Nothing is uploaded.
        </p>
      </footer>

      {storyOpen && (
        <StoryViewer
          data={data}
          onClose={() => setStoryOpen(false)}
          onStatus={flashShare}
        />
      )}
    </main>
  );
}

function FingerprintRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="fingerprint-row">
      <span className="fingerprint-label">{label}</span>
      <span className="fingerprint-value">{value}</span>
    </div>
  );
}

function AiHumanSplit({
  aiSeconds,
  humanSeconds,
}: {
  aiSeconds: number;
  humanSeconds: number;
}) {
  const total = aiSeconds + humanSeconds;
  if (total <= 0) {
    return (
      <div className="empty-months">
        <p className="empty-months-title">No AI vs human split found.</p>
        <p className="muted">
          This shows up when your WakaTime data includes category totals like{" "}
          <strong>Coding</strong> and <strong>AI Coding</strong>.
        </p>
      </div>
    );
  }
  const humanPct = (humanSeconds / total) * 100;
  const aiPct = (aiSeconds / total) * 100;
  return (
    <div className="split">
      <div className="split-bar" aria-label="AI vs human coding split">
        <div className="split-human" style={{ width: `${humanPct}%` }} />
        <div className="split-ai" style={{ width: `${aiPct}%` }} />
      </div>
      <div className="split-legend">
        <div className="split-item">
          <span className="split-dot split-dot-human" />
          <div>
            <p className="split-label">Human coding</p>
            <p className="split-value">
              {formatDuration(humanSeconds)}{" "}
              <span className="split-pct">({humanPct.toFixed(0)}%)</span>
            </p>
          </div>
        </div>
        <div className="split-item">
          <span className="split-dot split-dot-ai" />
          <div>
            <p className="split-label">AI coding</p>
            <p className="split-value">
              {formatDuration(aiSeconds)}{" "}
              <span className="split-pct">({aiPct.toFixed(0)}%)</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function buildShareText(data: WrappedData): string {
  const lines = [
    `WakaWrapped — ${data.periodLabel}`,
    `Total: ${data.totalText}`,
    `Daily average: ${data.dailyAverageText}`,
    data.bestDay
      ? `Most active day: ${formatDate(data.bestDay.date)} (${data.bestDay.text})`
      : null,
    data.topLanguage
      ? `Top language: ${data.topLanguage.name} (${formatDuration(data.topLanguage.total_seconds)})`
      : null,
    data.topProject
      ? `Top project: ${data.topProject.name} (${formatDuration(data.topProject.total_seconds)})`
      : null,
    data.topMachine
      ? `Top machine: ${data.topMachine.name} (${formatDuration(data.topMachine.total_seconds)})`
      : null,
    data.humanCodingSeconds > 0
      ? `Human coding: ${formatDuration(data.humanCodingSeconds)}`
      : null,
    data.aiCodingSeconds > 0
      ? `AI coding: ${formatDuration(data.aiCodingSeconds)}`
      : null,
  ].filter(Boolean);
  return lines.join("\n");
}

function safeFilePart(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "wrap"
  );
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

type StorySlide = {
  kind:
  | "cover"
  | "day"
  | "language"
  | "machine"
  | "project"
  | "languages"
  | "coding"
  | "months";
  kicker: string;
  title: string;
  value: string;
  detail: string;
  tone: string;
  color: string;
  list?: { label: string; value: string }[];
};

function buildStorySlides(data: WrappedData): StorySlide[] {
  const slides: StorySlide[] = [
    {
      kind: "cover",
      kicker: "YOUR WAKATIME WRAPPED",
      title: `${data.username ? `@${data.username}'s` : "Your"} coding year`,
      value: data.totalText,
      detail: `Total coding time • ${data.periodLabel}`,
      tone: "slide-cover",
      color: "#D7F36A",
    },
    {
      kind: "day",
      kicker: "YOUR PEAK",
      title: "Most active day",
      value: data.bestDay ? formatDate(data.bestDay.date) : "No data yet",
      detail: data.bestDay
        ? data.bestDay.text
        : "Import summaries to find your peak day.",
      tone: "slide-pink",
      color: "#FFB6D9",
    },
    {
      kind: "language",
      kicker: "YOUR MAIN LANGUAGE",
      title: "Most used language",
      value: data.topLanguage?.name || "No data",
      detail: data.topLanguage
        ? formatDuration(data.topLanguage.total_seconds)
        : "Your languages will show up here.",
      tone: "slide-lime",
      color: "#D7F36A",
    },
    {
      kind: "machine",
      kicker: "YOUR BATTLE STATION",
      title: "Most used machine",
      value: data.topMachine?.name || "No data",
      detail: data.topMachine
        ? formatDuration(data.topMachine.total_seconds)
        : "The machine you coded on most.",
      tone: "slide-cyan",
      color: "#7EE7E0",
    },
    {
      kind: "project",
      kicker: "YOUR HOME BASE",
      title: "Most active project",
      value: data.topProject?.name || "No data",
      detail: data.topProject
        ? formatDuration(data.topProject.total_seconds)
        : "Your most active project overall.",
      tone: "slide-orange",
      color: "#FFC48F",
    },
  ];

  if (data.languages.length > 0) {
    slides.push({
      kind: "languages",
      kicker: "THE STACK",
      title: "Top languages",
      value: data.languages[0].name,
      detail: `${data.languages.length} languages in your year`,
      tone: "slide-purple",
      color: "#B89CFF",
      list: data.languages.slice(0, 5).map((l) => ({
        label: l.name,
        value: formatDuration(l.total_seconds),
      })),
    });
  }

  const splitTotal = data.aiCodingSeconds + data.humanCodingSeconds;
  if (splitTotal > 0) {
    slides.push({
      kind: "coding",
      kicker: "HOW YOU CODED",
      title: "AI vs human coding",
      value: formatDuration(data.humanCodingSeconds),
      detail: `Human coding • AI ${formatDuration(data.aiCodingSeconds)}`,
      tone: "slide-split",
      color: "#7EE7E0",
      list: [
        {
          label: "Human coding",
          value: `${formatDuration(data.humanCodingSeconds)} (${Math.round((data.humanCodingSeconds / splitTotal) * 100)}%)`,
        },
        {
          label: "AI coding",
          value: `${formatDuration(data.aiCodingSeconds)} (${Math.round((data.aiCodingSeconds / splitTotal) * 100)}%)`,
        },
      ],
    });
  }

  if (data.projectsPerMonth.length > 0) {
    slides.push({
      kind: "months",
      kicker: "A YEAR IN CHAPTERS",
      title: "Project of each month",
      value: data.projectsPerMonth[0].project,
      detail: `${data.projectsPerMonth.length} months of coding`,
      tone: "slide-months",
      color: "#FFB6D9",
      list: data.projectsPerMonth
        .slice(0, 6)
        .map((m) => ({ label: m.label, value: `${m.project} • ${m.text}` })),
    });
  }

  return slides;
}

function StoryViewer({
  data,
  onClose,
  onStatus,
}: {
  data: WrappedData;
  onClose: () => void;
  onStatus: (message: string) => void;
}) {
  const slides = useMemo(() => buildStorySlides(data), [data]);
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const slide = slides[index] ?? slides[0];

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      else if (event.key === "ArrowRight")
        setIndex((i) => Math.min(slides.length - 1, i + 1));
      else if (event.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose, slides.length]);

  function go(delta: number) {
    setIndex((i) => Math.min(slides.length - 1, Math.max(0, i + delta)));
  }

  async function download() {
    setBusy(true);
    try {
      const blob = await renderStorySlideImage(
        data,
        slide,
        index,
        slides.length,
      );
      downloadBlob(
        blob,
        `wakawrapped-story-${index + 1}-${safeFilePart(data.periodLabel)}.png`,
      );
      onStatus("Slide downloaded.");
    } catch (err) {
      onStatus(
        err instanceof Error ? err.message : "Could not download this slide.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    setBusy(true);
    try {
      const blob = await renderStorySlideImage(
        data,
        slide,
        index,
        slides.length,
      );
      const result = await shareBlob(
        blob,
        `wakawrapped-story-${index + 1}-${safeFilePart(data.periodLabel)}.png`,
        `My WakaTime Wrapped — ${slide.title}: ${slide.value}`,
      );
      onStatus(
        result === "shared"
          ? "Slide shared."
          : "Sharing not supported here. Slide downloaded instead.",
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      onStatus(
        err instanceof Error ? err.message : "Could not share this slide.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="story-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="WakaWrapped story"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="story-modal">
        <header className="story-header">
          <div className="story-progress" aria-hidden="true">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                className={`story-segment ${i <= index ? "done" : ""}`}
                onClick={() => setIndex(i)}
                aria-label={`Go to slide ${i + 1}`}
              />
            ))}
          </div>
          <div className="story-heading">
            <span className="story-brand">wakawrapped</span>
            <button
              className="story-close"
              onClick={onClose}
              aria-label="Close story"
            >
              ×
            </button>
          </div>
        </header>

        <div className="story-stage">
          <article
            className={`story-slide ${slide.tone}`}
            key={`${slide.kind}-${index}`}
          >
            <div className="story-slide-body">
              <p className="story-kicker">{slide.kicker}</p>
              <h2 className="story-title">{slide.title}</h2>
              <p className="story-value">{slide.value}</p>
              <p className="story-detail">{slide.detail}</p>
              {slide.list && (
                <div className="story-list">
                  {slide.list.map((item) => (
                    <div className="story-list-row" key={item.label}>
                      <span className="story-list-label">{item.label}</span>
                      <span className="story-list-value">{item.value}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <p className="story-slide-footer">
              wakawrapped • {index + 1}/{slides.length}
            </p>
          </article>

          <button
            className="story-arrow story-arrow-left"
            onClick={() => go(-1)}
            disabled={index === 0}
            aria-label="Previous slide"
          >
            ‹
          </button>
          <button
            className="story-arrow story-arrow-right"
            onClick={() => go(1)}
            disabled={index === slides.length - 1}
            aria-label="Next slide"
          >
            ›
          </button>
        </div>

        <footer className="story-footer">
          <span className="story-count">
            {index + 1} / {slides.length}
          </span>
          <div className="story-actions">
            <button
              className="story-action"
              onClick={() => void download()}
              disabled={busy}
            >
              Download
            </button>
            <button
              className="story-action story-action-primary"
              onClick={() => void share()}
              disabled={busy}
            >
              Share
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

async function shareBlob(
  blob: Blob,
  filename: string,
  text: string,
): Promise<"shared" | "downloaded"> {
  const file = new File([blob], filename, { type: "image/png" });
  const shareData = { title: "My WakaWrapped", text, files: [file] };
  if (
    navigator.canShare &&
    navigator.canShare(shareData) &&
    typeof navigator.share === "function"
  ) {
    await navigator.share(shareData);
    return "shared";
  }
  downloadBlob(blob, filename);
  return "downloaded";
}

async function renderStorySlideImage(
  data: WrappedData,
  slide: StorySlide,
  index: number,
  total: number,
): Promise<Blob> {
  const width = STORY_WIDTH;
  const height = STORY_HEIGHT;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not create image canvas.");

  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#0b0b0f");
  bg.addColorStop(0.6, "#14141b");
  bg.addColorStop(1, "#1a1418");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);
  glow(ctx, 100, 320, 460, "rgba(215,243,106,0.16)");
  glow(ctx, width - 100, 380, 380, "rgba(255,126,184,0.14)");
  glow(ctx, width * 0.75, height - 260, 460, "rgba(126,231,224,0.10)");

  const pad = STORY_PAD;
  // progress bars, below the profile overlay
  const segGap = 10;
  const segW = (width - pad * 2 - segGap * (total - 1)) / total;
  for (let i = 0; i < total; i++) {
    roundRect(ctx, pad + i * (segW + segGap), STORY_SAFE_TOP + 12, segW, 8, 999);
    ctx.fillStyle = i <= index ? "#ffffff" : "rgba(255,255,255,0.25)";
    ctx.fill();
  }

  // brand
  ctx.fillStyle = "#F6F3EE";
  ctx.font = '800 30px "Bricolage Grotesque", "DM Sans", sans-serif';
  ctx.fillText("wakawrapped", pad, STORY_SAFE_TOP + 88);

  // kicker
  ctx.fillStyle = slide.color;
  ctx.font = '700 24px "DM Sans", sans-serif';
  ctx.fillText(slide.kicker.toUpperCase(), pad, STORY_SAFE_TOP + 158);

  // title
  ctx.fillStyle = "#A8A5B3";
  ctx.font = '500 44px "Bricolage Grotesque", "DM Sans", sans-serif';
  drawFittedText(ctx, slide.title, pad, STORY_SAFE_TOP + 224, width - pad * 2, 44, 28);

  // value: shrink until it fits in at most two lines
  let valueSize = 128;
  let valueLines: string[] = [];
  for (; valueSize >= 64; valueSize -= 4) {
    ctx.font = `800 ${valueSize}px "Bricolage Grotesque", "DM Sans", sans-serif`;
    valueLines = wrapTextLines(ctx, slide.value, width - pad * 2);
    if (valueLines.length <= 2) break;
  }
  ctx.fillStyle = slide.color;
  ctx.font = `800 ${valueSize}px "Bricolage Grotesque", "DM Sans", sans-serif`;
  const valueLineHeight = Math.round(valueSize * 1.05);
  valueLines.forEach((line, i) => {
    ctx.fillText(line, pad, STORY_SAFE_TOP + 348 + i * valueLineHeight);
  });

  // detail
  ctx.fillStyle = "#F6F3EE";
  ctx.font = '500 36px "DM Sans", sans-serif';
  wrapText(ctx, slide.detail, pad, STORY_SAFE_TOP + 538, width - pad * 2, 48);

  // list
  if (slide.list && slide.list.length > 0) {
    const listY = STORY_SAFE_TOP + 626;
    const rowH = 100;
    slide.list.slice(0, 6).forEach((item, i) => {
      const y = listY + i * rowH;
      roundRect(ctx, pad, y, width - pad * 2, 82, 22);
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      ctx.fill();
      ctx.fillStyle = "#F6F3EE";
      ctx.font = '600 30px "DM Sans", sans-serif';
      drawFittedText(
        ctx,
        item.label,
        pad + 30,
        y + 52,
        (width - pad * 2) * 0.52,
        30,
        20,
      );
      ctx.fillStyle = "#A8A5B3";
      ctx.font = '500 26px "DM Sans", sans-serif';
      drawFittedText(
        ctx,
        item.value,
        pad + (width - pad * 2) * 0.55,
        y + 52,
        (width - pad * 2) * 0.4,
        26,
        18,
      );
    });
  }

  // footer, still above the reply bar
  ctx.fillStyle = "#6F6D7A";
  ctx.font = '500 26px "DM Sans", sans-serif';
  ctx.fillText(
    `made with wakawrapped • ${data.username ? `@${data.username}` : "your year"}`,
    pad,
    STORY_SAFE_BOTTOM - 16,
  );

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) reject(new Error("Could not export image."));
      else resolve(blob);
    }, "image/png");
  });
}

const STORY_WIDTH = 1080;
const STORY_HEIGHT = 1920;
const STORY_PAD = 80;
// ref.py keeps every story element inside these bounds: the top ~250 px sits
// under Facebook's profile overlay and the bottom ~340 px under the reply bar.
const STORY_SAFE_TOP = 262;
const STORY_SAFE_BOTTOM = 1536;

async function renderCurrentShareImage(
  data: WrappedData,
  theme: CardTheme,
): Promise<Blob> {
  const width = STORY_WIDTH;
  const height = STORY_HEIGHT;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not create image canvas.");
  const context: CanvasRenderingContext2D = ctx;

  const isDefault = theme.id === "default";
  const accent = isDefault ? "#D7F36A" : theme.accent;
  const accentCard = isDefault ? accent : themeCardFill(theme, theme.accent);
  const dayColor = isDefault ? "#FFB6D9" : themeCardFill(theme, theme.day);
  const projectColor = isDefault
    ? "#FFC48F"
    : themeCardFill(theme, theme.project);
  const aiColor = isDefault ? "#7EE7E0" : theme.ai;
  const aiCard = isDefault ? aiColor : themeCardFill(theme, theme.ai);
  const cardInk = isDefault ? "#111111" : themeCardInk(theme);
  const cardLabel = isDefault ? "rgba(0,0,0,0.62)" : hexToRgba(cardInk, 0.62);
  const cardDetail = isDefault ? "rgba(0,0,0,0.68)" : hexToRgba(cardInk, 0.68);
  const text = isDefault ? "#F6F3EE" : theme.text;
  const muted = isDefault ? "#A8A5B3" : theme.muted;
  const footerColor = isDefault ? "#6F6D7A" : theme.muted;
  const badgeInk = isDefault ? "#111111" : themeBadgeInk(theme);
  const trackColor = theme.light
    ? "rgba(0,0,0,0.10)"
    : "rgba(255,255,255,0.10)";
  const panelFill = isDefault
    ? "rgba(255,255,255,0.05)"
    : theme.light
      ? "rgba(255,255,255,0.55)"
      : hexToRgba(theme.surface, 0.72);
  const panelStroke = isDefault ? "rgba(255,255,255,0.10)" : theme.border;

  // background
  if (isDefault) {
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, "#0b0b0f");
    bg.addColorStop(0.55, "#14141b");
    bg.addColorStop(1, "#1a1418");
    ctx.fillStyle = bg;
  } else {
    const bg = ctx.createLinearGradient(0, 0, width, height);
    bg.addColorStop(0, theme.bg);
    bg.addColorStop(0.55, mixHex(theme.bg, theme.surface, 0.55));
    bg.addColorStop(1, mixHex(theme.bg, theme.accent, 0.10));
    ctx.fillStyle = bg;
  }
  ctx.fillRect(0, 0, width, height);

  // decorative glows may bleed into the overlays; content never does
  const glowAlpha = theme.light ? 0.18 : 0.2;
  glow(
    ctx,
    120,
    320,
    420,
    isDefault
      ? "rgba(215,243,106,0.20)"
      : hexToRgba(theme.accent, glowAlpha),
  );
  glow(
    ctx,
    width - 120,
    380,
    360,
    isDefault
      ? "rgba(255,126,184,0.16)"
      : hexToRgba(theme.day, glowAlpha * 0.8),
  );
  glow(
    ctx,
    width * 0.68,
    height - 260,
    420,
    isDefault
      ? "rgba(126,231,224,0.12)"
      : hexToRgba(theme.ai, glowAlpha * 0.6),
  );

  const pad = STORY_PAD;
  const headerY = STORY_SAFE_TOP + 50;

  // brand + period, both below the profile overlay
  roundRect(ctx, pad, headerY - 42, 58, 58, 18);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.fillStyle = badgeInk;
  ctx.font = '800 36px "Bricolage Grotesque", "DM Sans", sans-serif';
  ctx.fillText("W", pad + 17, headerY + 1);
  ctx.fillStyle = text;
  ctx.font = '800 40px "Bricolage Grotesque", "DM Sans", sans-serif';
  ctx.fillText("wakawrapped", pad + 74, headerY);
  ctx.fillStyle = muted;
  drawFittedText(
    ctx,
    data.periodLabel.toUpperCase(),
    width - pad,
    headerY,
    width - pad * 2 - 360,
    28,
    20,
    700,
    "sans",
    "right",
  );

  // hook: who, then the hero number
  ctx.fillStyle = accent;
  ctx.font = '700 22px "DM Sans", sans-serif';
  ctx.fillText("YOUR WAKATIME WRAPPED", pad, 392);

  ctx.fillStyle = muted;
  drawFittedText(
    ctx,
    data.username ? `@${data.username}'s coding year` : "Your coding year",
    pad,
    440,
    width - pad * 2,
    40,
    26,
    500,
    "display",
  );

  ctx.fillStyle = text;
  drawFittedText(
    ctx,
    data.totalText,
    pad,
    566,
    width - pad * 2,
    116,
    64,
    800,
    "display",
  );

  ctx.fillStyle = muted;
  drawFittedText(
    ctx,
    `Total coding time • ${data.periodLabel}`,
    pad,
    610,
    width - pad * 2,
    24,
    16,
    500,
    "sans",
  );

  // four highlight tiles, sized for a phone screen
  const cards = [
    {
      label: "MOST ACTIVE DAY",
      value: data.bestDay ? formatDate(data.bestDay.date) : "—",
      detail: data.bestDay?.text || "",
      color: dayColor,
    },
    {
      label: "TOP LANGUAGE",
      value: data.topLanguage?.name || "—",
      detail: data.topLanguage
        ? formatDuration(data.topLanguage.total_seconds)
        : "",
      color: accentCard,
    },
    {
      label: "TOP PROJECT",
      value: data.topProject?.name || "—",
      detail: data.topProject
        ? formatDuration(data.topProject.total_seconds)
        : "",
      color: projectColor,
    },
    {
      label: "TOP MACHINE",
      value: data.topMachine?.name || "—",
      detail: data.topMachine
        ? formatDuration(data.topMachine.total_seconds)
        : "",
      color: aiCard,
    },
  ];
  const gap = 20;
  const cardW = (width - pad * 2 - gap) / 2;
  const cardH = 196;
  const startY = 648;
  cards.forEach((c, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = pad + col * (cardW + gap);
    const y = startY + row * (cardH + gap);
    roundRect(ctx, x, y, cardW, cardH, 30);
    ctx.fillStyle = c.color;
    ctx.fill();
    ctx.fillStyle = cardLabel;
    drawFittedText(
      ctx,
      c.label,
      x + 28,
      y + 42,
      cardW - 56,
      24,
      16,
      700,
      "sans",
    );
    ctx.fillStyle = cardInk;
    drawFittedText(
      ctx,
      c.value,
      x + 28,
      y + 112,
      cardW - 56,
      52,
      24,
      800,
      "display",
    );
    ctx.fillStyle = cardDetail;
    drawFittedText(
      ctx,
      c.detail,
      x + 28,
      y + cardH - 30,
      cardW - 56,
      24,
      16,
      500,
      "sans",
    );
  });

  // bottom panel: AI vs human + the supporting year-in-review details
  const panelY = 1080;
  const panelW = width - pad * 2;
  const panelH = 400;
  roundRect(ctx, pad, panelY, panelW, panelH, 34);
  ctx.fillStyle = panelFill;
  ctx.fill();
  ctx.strokeStyle = panelStroke;
  ctx.lineWidth = isDefault ? 1 : 2;
  ctx.stroke();

  const insetX = pad + 34;
  const insetW = panelW - 68;
  const totalSplit = data.aiCodingSeconds + data.humanCodingSeconds;
  const humanPct = totalSplit > 0 ? data.humanCodingSeconds / totalSplit : 0;
  const aiPct = totalSplit > 0 ? data.aiCodingSeconds / totalSplit : 0;
  const avgLine = `Daily avg: ${data.dailyAverageText}${
    data.activeDays > 0 ? `   •   Active days: ${data.activeDays}` : ""
  }`;
  const topLangs = data.languages
    .slice(0, 3)
    .map((l) => l.name)
    .join(" • ");
  const topProjects = data.projects
    .slice(0, 2)
    .map((p) => p.name)
    .join(" • ");

  function panelLabel(value: string, y: number) {
    context.fillStyle = text;
    drawFittedText(context, value, insetX, y, insetW, 24, 18, 700, "sans");
  }

  function panelValue(value: string, y: number) {
    context.fillStyle = muted;
    drawFittedText(context, value, insetX, y, insetW, 24, 16, 500, "sans");
  }

  if (totalSplit > 0) {
    ctx.fillStyle = accent;
    drawFittedText(
      ctx,
      "AI VS HUMAN CODING",
      insetX,
      panelY + 42,
      insetW,
      22,
      16,
      700,
      "sans",
    );

    const barX = insetX;
    const barY = panelY + 58;
    const barW = insetW;
    const barH = 22;
    roundRect(ctx, barX, barY, barW, barH, 999);
    ctx.fillStyle = trackColor;
    ctx.fill();
    if (humanPct > 0) {
      roundRect(ctx, barX, barY, Math.max(0, barW * humanPct), barH, 999);
      ctx.fillStyle = accent;
      ctx.fill();
    }
    if (aiPct > 0) {
      const aiW = barW * aiPct;
      roundRect(ctx, barX + barW - aiW, barY, aiW, barH, 999);
      ctx.fillStyle = aiColor;
      ctx.fill();
    }

    ctx.fillStyle = accent;
    drawFittedText(
      ctx,
      `Human: ${
        data.humanCodingSeconds > 0
          ? formatDuration(data.humanCodingSeconds)
          : "—"
      } (${Math.round(humanPct * 100)}%)`,
      insetX,
      panelY + 126,
      insetW,
      30,
      18,
      600,
      "sans",
    );
    ctx.fillStyle = aiColor;
    drawFittedText(
      ctx,
      `AI: ${
        data.aiCodingSeconds > 0 ? formatDuration(data.aiCodingSeconds) : "—"
      } (${Math.round(aiPct * 100)}%)`,
      insetX,
      panelY + 164,
      insetW,
      30,
      18,
      600,
      "sans",
    );

    ctx.fillStyle = muted;
    drawFittedText(ctx, avgLine, insetX, panelY + 206, insetW, 24, 16, 500, "sans");

    ctx.strokeStyle = panelStroke;
    ctx.beginPath();
    ctx.moveTo(insetX, panelY + 228);
    ctx.lineTo(insetX + insetW, panelY + 228);
    ctx.stroke();

    panelLabel("Top languages", panelY + 266);
    panelValue(topLangs || "—", panelY + 298);
    panelLabel("Top projects", panelY + 336);
    panelValue(topProjects || "—", panelY + 368);
  } else {
    ctx.fillStyle = accent;
    drawFittedText(
      ctx,
      "YOUR YEAR AT A GLANCE",
      insetX,
      panelY + 42,
      insetW,
      22,
      16,
      700,
      "sans",
    );

    ctx.fillStyle = muted;
    drawFittedText(ctx, avgLine, insetX, panelY + 86, insetW, 26, 16, 500, "sans");

    ctx.strokeStyle = panelStroke;
    ctx.beginPath();
    ctx.moveTo(insetX, panelY + 116);
    ctx.lineTo(insetX + insetW, panelY + 116);
    ctx.stroke();

    panelLabel("Top languages", panelY + 154);
    panelValue(topLangs || "—", panelY + 186);
    panelLabel("Top projects", panelY + 224);
    panelValue(topProjects || "—", panelY + 256);
    if (data.topEditor) {
      panelLabel("Top editor", panelY + 294);
      panelValue(data.topEditor.name, panelY + 326);
    }
  }

  // footer, still above the reply bar
  ctx.fillStyle = footerColor;
  ctx.font = '500 24px "DM Sans", sans-serif';
  ctx.fillText("made with wakawrapped", pad, STORY_SAFE_BOTTOM - 20);
  ctx.textAlign = "right";
  ctx.fillText("your year in code", width - pad, STORY_SAFE_BOTTOM - 20);
  ctx.textAlign = "left";

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) reject(new Error("Could not export image."));
      else resolve(blob);
    }, "image/png");
  });
}

const COMPACT_WIDTH = 1080;
const COMPACT_HEIGHT = 1920;
const COMPACT_PAD = 72;
// wakawrapped-story-design-guide.md: keep essential content between y=250 and
// y=1580 (top overlay 250 px, bottom reply area 340 px).
const COMPACT_SAFE_TOP = 250;
const COMPACT_SAFE_BOTTOM = 1580;

function compactHours(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "0m";
  if (seconds < 3600) return `${Math.round(seconds / 60)}m`;
  return `${Math.round(seconds / 3600)}h`;
}

function compactShortDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function reportingYear(data: WrappedData): string {
  const matches = data.periodLabel.match(/\b(?:19|20)\d{2}\b/g);
  if (matches?.length) return matches[matches.length - 1];
  if (data.bestDay?.date) return data.bestDay.date.slice(0, 4);
  const months = data.projectsPerMonth
    .map((item) => item.month)
    .filter(Boolean)
    .sort();
  if (months.length) return months[months.length - 1].slice(0, 4);
  return "";
}

async function waitForExportFonts(): Promise<void> {
  if (!("fonts" in document)) return;
  try {
    await Promise.all([
      document.fonts.load('800 120px "Bricolage Grotesque"'),
      document.fonts.load('500 36px "DM Sans"'),
      document.fonts.load('800 190px "Geist"'),
      document.fonts.load('600 30px "Geist"'),
      document.fonts.load('500 28px "Geist"'),
    ]);
    await document.fonts.ready;
  } catch {
    // Fall back to the CSS font stack instead of blocking export.
  }
}

async function renderShareImage(
  data: WrappedData,
  style: ShareCardStyle = "current",
  themeId: CardThemeId = "default",
): Promise<Blob> {
  await waitForExportFonts();
  const theme = getCardTheme(themeId);
  return style === "compact"
    ? renderCompactShareImage(data, theme)
    : renderCurrentShareImage(data, theme);
}

async function renderCompactShareImage(
  data: WrappedData,
  theme: CardTheme,
): Promise<Blob> {
  const width = COMPACT_WIDTH;
  const height = COMPACT_HEIGHT;
  const pad = COMPACT_PAD;
  const contentW = width - pad * 2;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not create image canvas.");

  const cardInk = themeCardInk(theme);
  const cardInkMuted = hexToRgba(cardInk, 0.72);
  const badgeInk = themeBadgeInk(theme);
  const langFill = themeCardFill(theme, theme.accent);
  const dayFill = themeCardFill(theme, theme.day);
  const projectFill = themeCardFill(theme, theme.project);
  const glowAlpha = theme.light ? 1.4 : 1;

  // opaque canvas with restrained radial light; decoration may bleed to edges
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, width, height);
  glow(
    ctx,
    pad + 140,
    COMPACT_SAFE_TOP + 220,
    460,
    hexToRgba(theme.accent, 0.1 * glowAlpha),
  );
  glow(
    ctx,
    width - 140,
    height - 420,
    500,
    hexToRgba(theme.ai, 0.07 * glowAlpha),
  );
  glow(ctx, width * 0.72, 640, 360, hexToRgba(theme.day, 0.05 * glowAlpha));

  const geist = (size: number, weight: number) =>
    `${weight} ${size}px "Geist", sans-serif`;
  const SECTION_GAP = 24;
  const CARD_GAP = 22;

  const year = reportingYear(data);
  const hasLanguage = Boolean(data.topLanguage?.name);
  const hasBestDay = Boolean(data.bestDay);
  const hasProject = Boolean(data.topProject?.name);
  const hasTwoCards = hasBestDay || hasProject;
  const splitTotal = data.aiCodingSeconds + data.humanCodingSeconds;
  const hasSplit = splitTotal > 0;
  const hasFooter = Boolean(data.username);

  const sections: { key: string; height: number }[] = [
    { key: "header", height: 64 },
    { key: "hero", height: 350 },
  ];
  if (hasLanguage) sections.push({ key: "language", height: 190 });
  if (hasTwoCards) sections.push({ key: "two", height: 220 });
  if (hasSplit) sections.push({ key: "split", height: 180 });
  if (hasFooter) sections.push({ key: "footer", height: 70 });

  const totalHeight =
    sections.reduce((sum, section) => sum + section.height, 0) +
    SECTION_GAP * (sections.length - 1);
  const safeHeight = COMPACT_SAFE_BOTTOM - COMPACT_SAFE_TOP;
  let y = COMPACT_SAFE_TOP + Math.max(0, (safeHeight - totalHeight) / 2);

  for (const section of sections) {
    if (section.key === "header") {
      roundRect(ctx, pad, y + 4, 56, 56, 18);
      ctx.fillStyle = theme.accent;
      ctx.fill();
      ctx.fillStyle = badgeInk;
      ctx.font = geist(34, 800);
      ctx.textAlign = "center";
      ctx.fillText("W", pad + 28, y + 42);
      ctx.textAlign = "left";

      ctx.fillStyle = theme.text;
      ctx.font = geist(34, 800);
      ctx.fillText("wakawrapped", pad + 72, y + 42);

      if (year) {
        ctx.fillStyle = theme.muted;
        ctx.font = geist(32, 700);
        ctx.textAlign = "right";
        ctx.fillText(year, width - pad, y + 42);
        ctx.textAlign = "left";
      }
    } else if (section.key === "hero") {
      ctx.fillStyle = theme.muted;
      drawFittedText(
        ctx,
        "MY YEAR IN CODE",
        width / 2,
        y + 34,
        contentW,
        30,
        28,
        600,
        "geist",
        "center",
      );

      const heroIsHours = data.totalSeconds >= 3600;
      const heroNumber = heroIsHours
        ? String(Math.round(data.totalSeconds / 3600))
        : String(Math.max(0, Math.round(data.totalSeconds / 60)));
      const heroUnit = heroIsHours ? "HOURS OF CODING" : "MINUTES OF CODING";
      ctx.fillStyle = theme.accent;
      drawFittedText(
        ctx,
        heroNumber,
        width / 2,
        y + 232,
        contentW,
        190,
        110,
        800,
        "geist",
        "center",
      );
      ctx.fillStyle = theme.text;
      drawFittedText(
        ctx,
        heroUnit,
        width / 2,
        y + 282,
        contentW,
        40,
        28,
        600,
        "geist",
        "center",
      );

      const support: string[] = [];
      if (data.activeDays > 0) support.push(`${data.activeDays} active days`);
      if (data.dailyAverageSeconds > 0) {
        support.push(`${formatShortDuration(data.dailyAverageSeconds)} daily avg`);
      }
      if (support.length) {
        ctx.fillStyle = theme.muted;
        drawFittedText(
          ctx,
          support.join(" · "),
          width / 2,
          y + 340,
          contentW,
          32,
          28,
          500,
          "geist",
          "center",
        );
      }
    } else if (section.key === "language") {
      ctx.fillStyle = langFill;
      roundRect(ctx, pad, y, contentW, section.height, 32);
      ctx.fill();

      ctx.fillStyle = cardInk;
      drawFittedText(
        ctx,
        "TOP LANGUAGE",
        pad + 32,
        y + 54,
        contentW - 64,
        30,
        28,
        600,
        "geist",
      );
      drawFittedText(
        ctx,
        data.topLanguage?.name || "—",
        pad + 32,
        y + 136,
        contentW - 64 - 260,
        58,
        34,
        800,
        "geist",
      );
      drawFittedText(
        ctx,
        compactHours(data.topLanguage?.total_seconds || 0),
        width - pad - 32,
        y + 136,
        240,
        50,
        30,
        800,
        "geist",
        "right",
      );
    } else if (section.key === "two") {
      const drawDayCard = (x: number, cardW: number) => {
        ctx.fillStyle = dayFill;
        roundRect(ctx, x, y, cardW, section.height, 32);
        ctx.fill();
        ctx.fillStyle = cardInk;
        drawFittedText(
          ctx,
          "LONGEST DAY",
          x + 32,
          y + 54,
          cardW - 64,
          30,
          28,
          600,
          "geist",
        );
        if (data.bestDay) {
          drawFittedText(
            ctx,
            formatShortDuration(data.bestDay.totalSeconds),
            x + 32,
            y + 132,
            cardW - 64,
            58,
            34,
            800,
            "geist",
          );
          ctx.fillStyle = cardInkMuted;
          drawFittedText(
            ctx,
            compactShortDate(data.bestDay.date),
            x + 32,
            y + 192,
            cardW - 64,
            32,
            28,
            600,
            "geist",
          );
        }
      };

      const drawProjectCard = (x: number, cardW: number) => {
        ctx.fillStyle = projectFill;
        roundRect(ctx, x, y, cardW, section.height, 32);
        ctx.fill();
        ctx.fillStyle = cardInk;
        drawFittedText(
          ctx,
          "TOP PROJECT",
          x + 32,
          y + 54,
          cardW - 64,
          30,
          28,
          600,
          "geist",
        );
        drawFittedText(
          ctx,
          data.topProject?.name || "—",
          x + 32,
          y + 132,
          cardW - 64,
          52,
          30,
          800,
          "geist",
        );
        ctx.fillStyle = cardInkMuted;
        drawFittedText(
          ctx,
          compactHours(data.topProject?.total_seconds || 0),
          x + 32,
          y + 192,
          cardW - 64,
          32,
          28,
          600,
          "geist",
        );
      };

      if (hasBestDay && hasProject) {
        const cardW = (contentW - CARD_GAP) / 2;
        drawDayCard(pad, cardW);
        drawProjectCard(pad + cardW + CARD_GAP, cardW);
      } else if (hasBestDay) {
        drawDayCard(pad, contentW);
      } else if (hasProject) {
        drawProjectCard(pad, contentW);
      }
    } else if (section.key === "split") {
      ctx.fillStyle = theme.surface;
      roundRect(ctx, pad, y, contentW, section.height, 32);
      ctx.fill();
      if (theme.id !== "default") {
        ctx.strokeStyle = theme.border;
        ctx.lineWidth = 2;
        roundRect(ctx, pad + 1, y + 1, contentW - 2, section.height - 2, 31);
        ctx.stroke();
      }

      ctx.fillStyle = theme.text;
      drawFittedText(
        ctx,
        "HUMAN VS AI",
        pad + 32,
        y + 50,
        contentW - 64,
        30,
        28,
        600,
        "geist",
      );
      ctx.fillStyle = theme.muted;
      drawFittedText(
        ctx,
        "OF CATEGORIZED TIME",
        width - pad - 32,
        y + 50,
        380,
        26,
        24,
        500,
        "geist",
        "right",
      );

      // Percentages come from unrounded durations and share one rounding rule.
      const humanExact = data.humanCodingSeconds / splitTotal;
      const humanPct = Math.round(humanExact * 100);
      const aiPct = 100 - humanPct;
      ctx.fillStyle = theme.accent;
      drawFittedText(
        ctx,
        `${humanPct}% Human`,
        pad + 32,
        y + 108,
        380,
        40,
        30,
        700,
        "geist",
      );
      ctx.fillStyle = theme.ai;
      drawFittedText(
        ctx,
        `${aiPct}% AI`,
        width - pad - 32,
        y + 108,
        380,
        40,
        30,
        700,
        "geist",
        "right",
      );

      const barX = pad + 32;
      const barW = contentW - 64;
      const barY = y + 132;
      const barH = 26;
      roundRect(ctx, barX, barY, barW, barH, 13);
      ctx.fillStyle = theme.light
        ? "rgba(0,0,0,0.10)"
        : "rgba(255,255,255,0.10)";
      ctx.fill();
      const humanBarW = barW * humanExact;
      const aiBarW = barW - humanBarW;
      if (humanExact > 0) {
        roundRect(ctx, barX, barY, humanBarW, barH, 13);
        ctx.fillStyle = theme.accent;
        ctx.fill();
      }
      if (humanExact < 1) {
        roundRect(ctx, barX + humanBarW, barY, aiBarW, barH, 13);
        ctx.fillStyle = theme.ai;
        ctx.fill();
      }
    } else if (section.key === "footer") {
      ctx.fillStyle = theme.text;
      drawFittedText(
        ctx,
        `@${data.username}`,
        width / 2,
        y + 42,
        contentW,
        32,
        28,
        600,
        "geist",
        "center",
      );
    }
    y += section.height + SECTION_GAP;
  }

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) reject(new Error("Could not export image."));
      else resolve(blob);
    }, "image/png");
  });
}

function glow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
) {
  const words = text.split(" ");
  let line = "";
  let yy = y;
  for (let n = 0; n < words.length; n++) {
    const test = line + words[n] + " ";
    if (ctx.measureText(test).width > maxWidth && n > 0) {
      ctx.fillText(line.trim(), x, yy);
      line = words[n] + " ";
      yy += lineHeight;
    } else {
      line = test;
    }
  }
  ctx.fillText(line.trim(), x, yy);
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  startSize: number,
  minSize: number,
  weight: number | string = 800,
  family: "display" | "sans" | "geist" = "display",
  align: "left" | "right" | "center" = "left",
) {
  const fontFamily =
    family === "display"
      ? '"Bricolage Grotesque", "DM Sans", sans-serif'
      : family === "geist"
        ? '"Geist", "DM Sans", sans-serif'
        : '"DM Sans", sans-serif';
  let size = startSize;
  while (size > minSize) {
    ctx.font = `${weight} ${size}px ${fontFamily}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  ctx.font = `${weight} ${size}px ${fontFamily}`;
  // Last-resort ellipsis only if text cannot fit at the minimum size.
  let out = text;
  while (ctx.measureText(out).width > maxWidth && out.length > 4) {
    out = out.slice(0, -2) + "…";
  }
  ctx.textAlign = align;
  ctx.fillText(out, x, y);
  ctx.textAlign = "left";
}

export default App;
