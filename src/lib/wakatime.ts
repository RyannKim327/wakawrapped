import type {
  MonthProject,
  WakaTimeNamedItem,
  WakaTimeStatsResponse,
  WakaTimeSummariesResponse,
  WrappedData,
} from '../types';
import { formatDate, formatDuration, formatMonthLabel, monthKeyFromDate } from './format';

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}

export function parseWakaTimeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('That does not look like valid JSON.');
  }
}

export function detectKind(data: unknown): 'stats' | 'summaries' | 'unknown' {
  if (!isObject(data) || !('data' in data)) return 'unknown';
  const d = (data as { data: unknown }).data;
  if (Array.isArray(d)) {
    // summaries: data is array of day summaries
    const first = d[0];
    if (isObject(first) && ('grand_total' in first || 'range' in first)) return 'summaries';
    return 'unknown';
  }
  if (isObject(d)) {
    // stats: data has languages/projects/machines/best_day etc.
    if ('languages' in d || 'projects' in d || 'best_day' in d || 'human_readable_total' in d) return 'stats';
  }
  return 'unknown';
}

function topItem(items?: WakaTimeNamedItem[]): WakaTimeNamedItem | null {
  if (!items || items.length === 0) return null;
  return [...items].sort((a, b) => (b.total_seconds || 0) - (a.total_seconds || 0))[0] ?? null;
}

function sumSeconds(items?: WakaTimeNamedItem[]): number {
  if (!items) return 0;
  return items.reduce((acc, it) => acc + (it.total_seconds || 0), 0);
}

function pickCategorySeconds(categories: WakaTimeNamedItem[] | undefined, matcher: (name: string) => boolean): number {
  if (!categories) return 0;
  return categories
    .filter((c) => matcher(c.name || ''))
    .reduce((acc, c) => acc + (c.total_seconds || 0), 0);
}

function computeCodingSplit(categories?: WakaTimeNamedItem[]) {
  const aiCodingSeconds = pickCategorySeconds(categories, (name) => /ai/i.test(name) && /cod/i.test(name) || name.toLowerCase() === 'ai coding');
  // "Human" coding: the regular Coding category (excluding AI coding).
  const humanCodingSeconds = pickCategorySeconds(categories, (name) => {
    const n = name.toLowerCase().trim();
    return n === 'coding' || (n.includes('coding') && !n.includes('ai'));
  });
  return { aiCodingSeconds, humanCodingSeconds };
}

export function buildFromStats(res: WakaTimeStatsResponse, sourceLabel = 'WakaTime stats'): WrappedData {
  const d = res.data || ({} as WakaTimeStatsResponse['data']);
  const totalSeconds = d.total_seconds ?? sumSeconds(d.languages) ?? 0;
  const dailyAverageSeconds = d.daily_average ?? 0;
  const bestDay = d.best_day && d.best_day.date
    ? {
        date: d.best_day.date,
        totalSeconds: d.best_day.total_seconds || 0,
        text: d.best_day.text || formatDuration(d.best_day.total_seconds || 0),
      }
    : null;

  // active days isn't directly provided; estimate from total/daily average when possible
  let activeDays = 0;
  if (dailyAverageSeconds > 0 && totalSeconds > 0) {
    activeDays = Math.round(totalSeconds / dailyAverageSeconds);
  }

  const { aiCodingSeconds, humanCodingSeconds } = computeCodingSplit(d.categories);
  return {
    sourceLabel,
    username: d.username,
    periodLabel: humanRange(d.range, d.start, d.end),
    totalSeconds,
    totalText: d.human_readable_total || formatDuration(totalSeconds),
    dailyAverageSeconds,
    dailyAverageText: d.human_readable_daily_average || formatDuration(dailyAverageSeconds),
    activeDays,
    bestDay,
    topLanguage: topItem(d.languages),
    topMachine: topItem(d.machines),
    topProject: topItem(d.projects),
    topEditor: topItem(d.editors),
    topCategory: topItem(d.categories),
    languages: [...(d.languages || [])].sort((a, b) => b.total_seconds - a.total_seconds),
    projects: [...(d.projects || [])].sort((a, b) => b.total_seconds - a.total_seconds),
    machines: [...(d.machines || [])].sort((a, b) => b.total_seconds - a.total_seconds),
    categories: [...(d.categories || [])].sort((a, b) => b.total_seconds - a.total_seconds),
    projectsPerMonth: [],
    aiCodingSeconds,
    humanCodingSeconds,
  };
}

function humanRange(range?: string, start?: string, end?: string): string {
  if (range === 'last_7_days') return 'Last 7 days';
  if (range === 'last_30_days') return 'Last 30 days';
  if (range === 'last_6_months') return 'Last 6 months';
  if (range === 'last_year') return 'Last year';
  if (range === 'all_time') return 'All time';
  if (start && end) return `${start} to ${end}`;
  if (range) return range.replace(/_/g, ' ');
  return 'Your WakaTime';
}

export function buildFromSummaries(
  res: WakaTimeSummariesResponse,
  sourceLabel = 'WakaTime summaries',
): WrappedData {
  const days = res.data || [];
  const languageTotals = new Map<string, number>();
  const projectTotals = new Map<string, number>();
  const machineTotals = new Map<string, number>();
  const editorTotals = new Map<string, number>();
  const categoryTotals = new Map<string, number>();
  const monthProjectTotals = new Map<string, Map<string, number>>();

  let totalSeconds = 0;
  let bestDay: { date: string; totalSeconds: number; text: string } | null = null;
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
        monthMap.set(p.name, (monthMap.get(p.name) || 0) + (p.total_seconds || 0));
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
  const { aiCodingSeconds, humanCodingSeconds } = computeCodingSplit(categories);

  const projectsPerMonth: MonthProject[] = [];
  for (const [month, projectsMap] of [...monthProjectTotals.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    let topName = '';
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
    periodLabel: start && end ? `${formatDate(start)} — ${formatDate(end)}` : 'Your summaries',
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

export function mergeWrapped(stats: WrappedData | null, summaries: WrappedData | null): WrappedData | null {
  if (!stats && !summaries) return null;
  if (!stats) return summaries;
  if (!summaries) return stats;
  // Prefer summaries for totals/daily/best-day/monthly breakdown (more precise for selected range),
  // but keep stats metadata and fill missing top lists from stats.
  return {
    ...stats,
    ...summaries,
    sourceLabel: `${stats.sourceLabel} + ${summaries.sourceLabel}`,
    username: stats.username || summaries.username,
    languages: summaries.languages.length ? summaries.languages : stats.languages,
    projects: summaries.projects.length ? summaries.projects : stats.projects,
    machines: summaries.machines.length ? summaries.machines : stats.machines,
    categories: summaries.categories.length ? summaries.categories : stats.categories,
    topLanguage: summaries.topLanguage || stats.topLanguage,
    topProject: summaries.topProject || stats.topProject,
    topMachine: summaries.topMachine || stats.topMachine,
    topEditor: summaries.topEditor || stats.topEditor,
    topCategory: summaries.topCategory || stats.topCategory,
    projectsPerMonth: summaries.projectsPerMonth.length ? summaries.projectsPerMonth : stats.projectsPerMonth,
    aiCodingSeconds: summaries.aiCodingSeconds || stats.aiCodingSeconds,
    humanCodingSeconds: summaries.humanCodingSeconds || stats.humanCodingSeconds,
    // if stats has a friendly period label like "Last year", keep it when summaries label is long
    periodLabel: stats.periodLabel && stats.periodLabel !== 'Your WakaTime' ? stats.periodLabel : summaries.periodLabel,
  };
}

export function buildWrappedFromUnknown(data: unknown, sourceLabel: string): WrappedData {
  const kind = detectKind(data);
  if (kind === 'stats') return buildFromStats(data as WakaTimeStatsResponse, sourceLabel);
  if (kind === 'summaries') return buildFromSummaries(data as WakaTimeSummariesResponse, sourceLabel);
  throw new Error('Could not recognize this file. Expected a WakaTime stats or summaries JSON response.');
}

export async function fetchWakaTimeWrapped(opts: {
  apiKey?: string;
  username?: string;
  range: string;
  baseUrl?: string;
}): Promise<WrappedData> {
  // In local dev, use the Vite proxy (/api/wakatime -> https://wakatime.com/api/v1) to avoid browser CORS.
  // In production, you need your own proxy/backend (or use the JSON import option).
  const defaultBase = import.meta.env.DEV ? '/api/wakatime' : 'https://wakatime.com/api/v1';
  const base = (opts.baseUrl || defaultBase).replace(/\/$/, '');
  const range = opts.range || 'last_year';
  const username = (opts.username || 'current').trim() || 'current';
  const headers: Record<string, string> = {};
  if (opts.apiKey && opts.apiKey.trim()) {
    headers.Authorization = 'Basic ' + btoa(opts.apiKey.trim() + ':');
  }

  // WakaTime supports both:
  //   /users/{username}/stats
  //   /users/{username}/stats/{range}
  // Use the bare endpoint by default to match the requested public-profile format.
  const rangePath = range && range !== 'last_year' ? `/${encodeURIComponent(range)}` : '';
  const statsUrl = `${base}/users/${encodeURIComponent(username)}/stats${rangePath}`;
  const statsRes = await fetch(statsUrl, { headers });
  if (!statsRes.ok) {
    const text = await safeText(statsRes);
    throw new Error(`Stats request failed (${statsRes.status}). ${text}`.trim());
  }
  const statsJson = (await statsRes.json()) as WakaTimeStatsResponse;
  const statsWrapped = buildFromStats(statsJson, 'WakaTime API (stats)');

  // Summaries for monthly breakdown. last_year -> use last 12 months range.
  // WakaTime summaries endpoint requires start/end; max 365 days depending on plan, but we'll try.
  // Note: summaries usually require auth for the current user.
  const { start, end } = rangeToDates(range);
  let summariesWrapped: WrappedData | null = null;
  try {
    const sumUrl = `${base}/users/${encodeURIComponent(username)}/summaries?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`;
    const sumRes = await fetch(sumUrl, { headers });
    if (sumRes.ok) {
      const sumJson = (await sumRes.json()) as WakaTimeSummariesResponse;
      summariesWrapped = buildFromSummaries(sumJson, 'WakaTime API (summaries)');
    }
  } catch {
    // ignore summaries failure; stats still useful
  }

  return mergeWrapped(statsWrapped, summariesWrapped) || statsWrapped;
}

function rangeToDates(range: string): { start: string; end: string } {
  const endD = new Date();
  const startD = new Date();
  if (range === 'last_7_days') startD.setDate(endD.getDate() - 6);
  else if (range === 'last_30_days') startD.setDate(endD.getDate() - 29);
  else if (range === 'last_6_months') startD.setMonth(endD.getMonth() - 6);
  else if (range === 'last_year') startD.setFullYear(endD.getFullYear() - 1);
  else startD.setFullYear(endD.getFullYear() - 1);
  return { start: toYmd(startD), end: toYmd(endD) };
}

function toYmd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

async function safeText(res: Response): Promise<string> {
  try {
    return (await res.text()).slice(0, 200);
  } catch {
    return '';
  }
}
