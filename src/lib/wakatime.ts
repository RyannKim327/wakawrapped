import type {
  MonthProject,
  WakaTimeNamedItem,
  WakaTimeStatsResponse,
  WakaTimeSummariesResponse,
  WrappedData,
} from "../types";
import {
  formatDate,
  formatDuration,
  formatMonthLabel,
  monthKeyFromDate,
} from "./format";

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

export function parseWakaTimeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("That does not look like valid JSON.");
  }
}

export function detectKind(data: unknown): "stats" | "summaries" | "unknown" {
  if (!isObject(data) || !("data" in data)) return "unknown";
  const d = (data as { data: unknown }).data;
  if (Array.isArray(d)) {
    // summaries: data is array of day summaries
    const first = d[0];
    if (isObject(first) && ("grand_total" in first || "range" in first))
      return "summaries";
    return "unknown";
  }
  if (isObject(d)) {
    // stats: data has languages/projects/machines/best_day etc.
    if (
      "languages" in d ||
      "projects" in d ||
      "best_day" in d ||
      "human_readable_total" in d
    )
      return "stats";
  }
  return "unknown";
}

function topItem(items?: WakaTimeNamedItem[]): WakaTimeNamedItem | null {
  if (!items || items.length === 0) return null;
  return (
    [...items].sort(
      (a, b) => (b.total_seconds || 0) - (a.total_seconds || 0),
    )[0] ?? null
  );
}

function sumSeconds(items?: WakaTimeNamedItem[]): number {
  if (!items) return 0;
  return items.reduce((acc, it) => acc + (it.total_seconds || 0), 0);
}

function pickCategorySeconds(
  categories: WakaTimeNamedItem[] | undefined,
  matcher: (name: string) => boolean,
): number {
  if (!categories) return 0;
  return categories
    .filter((c) => matcher(c.name || ""))
    .reduce((acc, c) => acc + (c.total_seconds || 0), 0);
}

function computeCodingSplit(categories?: WakaTimeNamedItem[]) {
  const aiCodingSeconds = pickCategorySeconds(
    categories,
    (name) =>
      (/ai/i.test(name) && /cod/i.test(name)) ||
      name.toLowerCase() === "ai coding",
  );
  // "Human" coding: the regular Coding category (excluding AI coding).
  const humanCodingSeconds = pickCategorySeconds(categories, (name) => {
    const n = name.toLowerCase().trim();
    return n === "coding" || (n.includes("coding") && !n.includes("ai"));
  });
  return { aiCodingSeconds, humanCodingSeconds };
}

export function buildFromStats(
  res: WakaTimeStatsResponse,
  sourceLabel = "WakaTime stats",
): WrappedData {
  const d = res.data || ({} as WakaTimeStatsResponse["data"]);
  const totalSeconds = d.total_seconds ?? sumSeconds(d.languages) ?? 0;
  const dailyAverageSeconds = d.daily_average ?? 0;
  const bestDay =
    d.best_day && d.best_day.date
      ? {
        date: d.best_day.date,
        totalSeconds: d.best_day.total_seconds || 0,
        text:
          d.best_day.text || formatDuration(d.best_day.total_seconds || 0),
      }
      : null;

  // active days isn't directly provided; estimate from total/daily average when possible
  let activeDays = 0;
  if (dailyAverageSeconds > 0 && totalSeconds > 0) {
    activeDays = Math.round(totalSeconds / dailyAverageSeconds);
  }

  const { aiCodingSeconds, humanCodingSeconds } = computeCodingSplit(
    d.categories,
  );
  return {
    sourceLabel,
    username: d.username,
    periodLabel: humanRange(d.range, d.start, d.end, d.human_readable_range),
    totalSeconds,
    totalText: d.human_readable_total || formatDuration(totalSeconds),
    dailyAverageSeconds,
    dailyAverageText:
      d.human_readable_daily_average || formatDuration(dailyAverageSeconds),
    activeDays,
    bestDay,
    topLanguage: topItem(d.languages),
    topMachine: topItem(d.machines),
    topProject: topItem(d.projects),
    topEditor: topItem(d.editors),
    topCategory: topItem(d.categories),
    languages: [...(d.languages || [])].sort(
      (a, b) => b.total_seconds - a.total_seconds,
    ),
    projects: [...(d.projects || [])].sort(
      (a, b) => b.total_seconds - a.total_seconds,
    ),
    machines: [...(d.machines || [])].sort(
      (a, b) => b.total_seconds - a.total_seconds,
    ),
    categories: [...(d.categories || [])].sort(
      (a, b) => b.total_seconds - a.total_seconds,
    ),
    projectsPerMonth: [],
    aiCodingSeconds,
    humanCodingSeconds,
  };
}

function humanRange(
  range?: string,
  start?: string,
  end?: string,
  readable?: string,
): string {
  if (readable) return readable;
  if (range === "last_7_days") return "Last 7 days";
  if (range === "last_30_days") return "Last 30 days";
  if (range === "last_6_months") return "Last 6 months";
  if (range === "last_year") return "Last year";
  if (range === "all_time") return "All time";
  if (start && end) return `${start} to ${end}`;
  if (range) return range.replace(/_/g, " ");
  return "Your WakaTime";
}

export function buildFromSummaries(
  res: WakaTimeSummariesResponse,
  sourceLabel = "WakaTime summaries",
): WrappedData {
  const days = res.data || [];
  const languageTotals = new Map<string, number>();
  const projectTotals = new Map<string, number>();
  const machineTotals = new Map<string, number>();
  const editorTotals = new Map<string, number>();
  const categoryTotals = new Map<string, number>();
  const monthProjectTotals = new Map<string, Map<string, number>>();

  let totalSeconds = 0;
  let bestDay: { date: string; totalSeconds: number; text: string } | null =
    null;
  let activeDays = 0;

  for (const day of days) {
    const daySeconds = day.grand_total?.total_seconds || 0;
    totalSeconds += daySeconds;
    if (daySeconds > 0) activeDays += 1;

    const date = day.range?.date;
    if (date) {
      if (!bestDay || daySeconds > bestDay.totalSeconds) {
        bestDay = {
          date,
          totalSeconds: daySeconds,
          text: day.grand_total?.text || formatDuration(daySeconds),
        };
      }

      const mk = monthKeyFromDate(date);
      if (!monthProjectTotals.has(mk)) monthProjectTotals.set(mk, new Map());
      const monthMap = monthProjectTotals.get(mk)!;
      for (const p of day.projects || []) {
        if (!p.name) continue;
        monthMap.set(
          p.name,
          (monthMap.get(p.name) || 0) + (p.total_seconds || 0),
        );
      }
    }

    accumulate(languageTotals, day.languages);
    accumulate(projectTotals, day.projects);
    accumulate(machineTotals, day.machines);
    accumulate(editorTotals, day.editors);
    accumulate(categoryTotals, day.categories);
  }

  const dailyAverageSeconds = activeDays > 0 ? totalSeconds / activeDays : 0;
  const languages = mapToItems(languageTotals);
  const projects = mapToItems(projectTotals);
  const machines = mapToItems(machineTotals);
  const editors = mapToItems(editorTotals);
  const categories = mapToItems(categoryTotals);
  const { aiCodingSeconds, humanCodingSeconds } =
    computeCodingSplit(categories);

  const projectsPerMonth: MonthProject[] = [];
  for (const [month, projectsMap] of [...monthProjectTotals.entries()].sort(
    (a, b) => a[0].localeCompare(b[0]),
  )) {
    let topName = "";
    let topSec = 0;
    for (const [name, sec] of projectsMap.entries()) {
      if (sec > topSec) {
        topName = name;
        topSec = sec;
      }
    }
    if (topName && topSec > 0) {
      projectsPerMonth.push({
        month,
        label: formatMonthLabel(month),
        project: topName,
        total_seconds: topSec,
        text: formatDuration(topSec),
      });
    }
  }

  const start = res.start || days[0]?.range?.date;
  const end = res.end || days[days.length - 1]?.range?.date;

  return {
    sourceLabel,
    username: undefined,
    periodLabel:
      start && end
        ? `${formatDate(start)} — ${formatDate(end)}`
        : "Your summaries",
    totalSeconds,
    totalText: formatDuration(totalSeconds),
    dailyAverageSeconds,
    dailyAverageText: formatDuration(dailyAverageSeconds),
    activeDays,
    bestDay,
    topLanguage: topItem(languages),
    topMachine: topItem(machines),
    topProject: topItem(projects),
    topEditor: topItem(editors),
    topCategory: topItem(categories),
    languages,
    projects,
    machines,
    categories,
    projectsPerMonth,
    aiCodingSeconds,
    humanCodingSeconds,
  };
}

function accumulate(map: Map<string, number>, items?: WakaTimeNamedItem[]) {
  for (const it of items || []) {
    if (!it.name) continue;
    map.set(it.name, (map.get(it.name) || 0) + (it.total_seconds || 0));
  }
}

function mapToItems(map: Map<string, number>): WakaTimeNamedItem[] {
  return [...map.entries()]
    .map(([name, total_seconds]) => ({ name, total_seconds }))
    .sort((a, b) => b.total_seconds - a.total_seconds);
}

export function buildWrappedFromUnknown(
  data: unknown,
  sourceLabel: string,
): WrappedData {
  const kind = detectKind(data);
  if (kind === "stats")
    return buildFromStats(data as WakaTimeStatsResponse, sourceLabel);
  if (kind === "summaries")
    return buildFromSummaries(data as WakaTimeSummariesResponse, sourceLabel);
  throw new Error(
    "Could not recognize this file. Expected a WakaTime stats or summaries JSON response.",
  );
}

const WAKATIME_API_BASE = "https://wakatime.com/api/v1";

function resolveBaseUrl(explicit?: string): string {
  // Optional manual override (e.g. your own server-side proxy).
  const fromEnv = (import.meta.env.VITE_WAKATIME_API_BASE || "").trim();
  const base = explicit || fromEnv || WAKATIME_API_BASE;
  return base.replace(/\/$/, "");
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function responseMessage(json: unknown, fallback: string): string {
  if (isObject(json)) {
    const err = json.error ?? json.errors;
    if (typeof err === "string") return err;
    if (Array.isArray(err)) return err.join(", ");
  }
  return fallback.slice(0, 200);
}

async function fetchWakaTimeJson<T>(url: string): Promise<T> {
  const attempts = 3;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    let res: Response;
    try {
      res = await fetch(url);
    } catch (err) {
      // WakaTime does not send CORS headers, so direct browser requests fail.
      if (err instanceof TypeError) {
        throw new Error(
          "WakaTime blocked this browser request (CORS). WakaTime does not support direct browser API calls. Set VITE_WAKATIME_API_BASE to a server-side proxy, or import a stats JSON file.",
        );
      }
      throw err;
    }

    const text = await res.text();
    let json: unknown = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      // handled below
    }

    // Stats may be calculated in the background: 202 / is_up_to_date=false.
    const data = isObject(json) && isObject(json.data) ? json.data : null;
    const stale = data !== null && data.is_up_to_date === false;
    if (
      (res.status === 202 || (res.status === 200 && stale)) &&
      attempt < attempts
    ) {
      await delay(700 * attempt);
      continue;
    }
    // WakaTime uses 302/429 when rate limited (docs recommend spacing requests).
    if ((res.status === 302 || res.status === 429) && attempt < attempts) {
      await delay(1000 * attempt);
      continue;
    }

    if (!res.ok) {
      throw new Error(
        `WakaTime request failed (${res.status}). ${responseMessage(json, text)}`.trim(),
      );
    }
    if (!isObject(json))
      throw new Error("WakaTime returned an unexpected response.");
    return json as T;
  }
  throw new Error(
    "WakaTime is still calculating these stats. Please try again shortly.",
  );
}

export async function fetchWakaTimeWrapped(opts: {
  username: string;
  baseUrl?: string;
}): Promise<WrappedData> {
  const username = opts.username.trim();
  if (!username) throw new Error("Enter a WakaTime username to fetch stats.");

  const base = resolveBaseUrl(opts.baseUrl);
  // Public stats endpoint uses the username's configured public range.
  const statsUrl = `${base}/users/${encodeURIComponent(username)}/stats`;
  const statsJson = await fetchWakaTimeJson<WakaTimeStatsResponse>(statsUrl);
  return buildFromStats(statsJson, "WakaTime API (stats)");
}
