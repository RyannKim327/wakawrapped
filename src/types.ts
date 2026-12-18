export interface WakaTimeGrandTotal {
  digital: string;
  hours?: number;
  minutes?: number;
  text: string;
  total_seconds: number;
}

export interface WakaTimeNamedItem {
  name: string;
  total_seconds: number;
  percent?: number;
  digital?: string;
  text?: string;
  hours?: number;
  minutes?: number;
}

export interface WakaTimeBestDay {
  date: string; // YYYY-MM-DD
  text?: string;
  total_seconds: number;
}

export interface WakaTimeStatsData {
  best_day?: WakaTimeBestDay | null;
  human_readable_total?: string;
  human_readable_range?: string;
  human_readable_daily_average?: string;
  total_seconds?: number;
  daily_average?: number;
  languages?: WakaTimeNamedItem[];
  projects?: WakaTimeNamedItem[];
  machines?: WakaTimeNamedItem[];
  editors?: WakaTimeNamedItem[];
  operating_systems?: WakaTimeNamedItem[];
  categories?: WakaTimeNamedItem[];
  range?: string;
  is_up_to_date?: boolean;
  start?: string;
  end?: string;
  username?: string;
  user_id?: string;
}

export interface WakaTimeStatsResponse {
  data: WakaTimeStatsData;
}

export interface WakaTimeSummaryDay {
  grand_total: WakaTimeGrandTotal;
  categories?: WakaTimeNamedItem[];
  dependencies?: WakaTimeNamedItem[];
  editors?: WakaTimeNamedItem[];
  languages?: WakaTimeNamedItem[];
  machines?: WakaTimeNamedItem[];
  operating_systems?: WakaTimeNamedItem[];
  projects?: WakaTimeNamedItem[];
  range: {
    date: string; // YYYY-MM-DD
    start: string;
    end: string;
    text: string;
    timezone: string;
  };
}

export interface WakaTimeSummariesResponse {
  data: WakaTimeSummaryDay[];
  start?: string;
  end?: string;
  cumulative_total?: {
    seconds: number;
    text: string;
  };
  daily_average?: {
    seconds: number;
    text: string;
  };
}

export interface MonthProject {
  month: string; // YYYY-MM
  label: string; // e.g. "January"
  project: string;
  total_seconds: number;
  text: string;
}

export interface WrappedData {
  sourceLabel: string;
  username?: string;
  periodLabel: string;
  totalSeconds: number;
  totalText: string;
  dailyAverageSeconds: number;
  dailyAverageText: string;
  activeDays: number;
  bestDay: { date: string; totalSeconds: number; text: string } | null;
  topLanguage: WakaTimeNamedItem | null;
  topMachine: WakaTimeNamedItem | null;
  topProject: WakaTimeNamedItem | null;
  topEditor: WakaTimeNamedItem | null;
  topCategory: WakaTimeNamedItem | null;
  languages: WakaTimeNamedItem[];
  projects: WakaTimeNamedItem[];
  machines: WakaTimeNamedItem[];
  categories: WakaTimeNamedItem[];
  projectsPerMonth: MonthProject[];
  aiCodingSeconds: number;
  humanCodingSeconds: number;
}
