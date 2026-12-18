import { useMemo, useRef, useState } from 'react';
import './App.css';
import type { WrappedData } from './types';
import {
  buildWrappedFromUnknown,
  fetchWakaTimeWrapped,
  parseWakaTimeJson,
} from './lib/wakatime';
import { formatDate, formatDuration, formatShortDuration, percent } from './lib/format';

type LoadState =
  | { status: 'idle' }
  | { status: 'loading'; message: string }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: WrappedData };

const DEMO: WrappedData = {
  sourceLabel: 'Demo data',
  username: 'you',
  periodLabel: 'Last year',
  totalSeconds: 742 * 3600 + 18 * 60,
  totalText: '742 hrs 18 mins',
  dailyAverageSeconds: 2 * 3600 + 52 * 60,
  dailyAverageText: '2 hrs 52 mins',
  activeDays: 259,
  bestDay: { date: '2026-11-14', totalSeconds: 11 * 3600 + 42 * 60, text: '11 hrs 42 mins' },
  topLanguage: { name: 'TypeScript', total_seconds: 312 * 3600 },
  topProject: { name: 'wakawrapped', total_seconds: 128 * 3600 },
  topMachine: { name: 'pop-os', total_seconds: 540 * 3600 },
  topEditor: { name: 'VS Code', total_seconds: 690 * 3600 },
  topCategory: { name: 'Coding', total_seconds: 690 * 3600 },
  languages: [
    { name: 'TypeScript', total_seconds: 312 * 3600 },
    { name: 'Rust', total_seconds: 128 * 3600 },
    { name: 'Python', total_seconds: 96 * 3600 },
    { name: 'Go', total_seconds: 74 * 3600 },
    { name: 'Markdown', total_seconds: 38 * 3600 },
  ],
  projects: [
    { name: 'wakawrapped', total_seconds: 128 * 3600 },
    { name: 'platform-api', total_seconds: 96 * 3600 },
    { name: 'dotfiles', total_seconds: 54 * 3600 },
    { name: 'portfolio', total_seconds: 41 * 3600 },
    { name: 'notes', total_seconds: 22 * 3600 },
  ],
  machines: [
    { name: 'pop-os', total_seconds: 540 * 3600 },
    { name: 'work-laptop', total_seconds: 180 * 3600 },
    { name: 'homelab', total_seconds: 22 * 3600 },
  ],
  categories: [
    { name: 'Coding', total_seconds: 690 * 3600 },
    { name: 'AI Coding', total_seconds: 38 * 3600 },
    { name: 'Browsing', total_seconds: 10 * 3600 },
    { name: 'Debugging', total_seconds: 4 * 3600 },
  ],
  projectsPerMonth: [
    { month: '2026-01', label: 'January 2026', project: 'platform-api', total_seconds: 44 * 3600, text: '44 hrs' },
    { month: '2026-02', label: 'February 2026', project: 'platform-api', total_seconds: 39 * 3600, text: '39 hrs' },
    { month: '2026-03', label: 'March 2026', project: 'portfolio', total_seconds: 28 * 3600, text: '28 hrs' },
    { month: '2026-04', label: 'April 2026', project: 'wakawrapped', total_seconds: 36 * 3600, text: '36 hrs' },
    { month: '2026-05', label: 'May 2026', project: 'wakawrapped', total_seconds: 41 * 3600, text: '41 hrs' },
    { month: '2026-06', label: 'June 2026', project: 'dotfiles', total_seconds: 18 * 3600, text: '18 hrs' },
  ],
  aiCodingSeconds: 38 * 3600,
  humanCodingSeconds: 690 * 3600,
};

function App() {
  const [state, setState] = useState<LoadState>({ status: 'idle' });
  const [pasted, setPasted] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [range, setRange] = useState('last_year');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const data = state.status === 'ready' ? state.data : null;

  function loadFromText(text: string, sourceLabel: string) {
    try {
      setState({ status: 'loading', message: 'Crunching your coding year...' });
      const json = parseWakaTimeJson(text);
      const wrapped = buildWrappedFromUnknown(json, sourceLabel);
      setState({ status: 'ready', data: wrapped });
    } catch (err) {
      setState({
        status: 'error',
        message: err instanceof Error ? err.message : 'Something went wrong while reading that data.',
      });
    }
  }

  async function handleFile(file: File | undefined) {
    if (!file) return;
    const text = await file.text();
    loadFromText(text, `File: ${file.name}`);
  }

  async function handleFetch() {
    if (!apiKey.trim()) {
      setState({ status: 'error', message: 'Paste your WakaTime API key first (or use a JSON file instead).' });
      return;
    }
    try {
      setState({ status: 'loading', message: 'Talking to WakaTime...' });
      const wrapped = await fetchWakaTimeWrapped({ apiKey: apiKey.trim(), range });
      setState({ status: 'ready', data: wrapped });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch from WakaTime.';
      setState({
        status: 'error',
        message:
          msg +
          ' If this is a CORS/browser issue, download your stats JSON from WakaTime and import the file instead.',
      });
    }
  }

  function loadDemo() {
    setState({ status: 'ready', data: DEMO });
  }

  function reset() {
    setState({ status: 'idle' });
    setPasted('');
    if (fileRef.current) fileRef.current.value = '';
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand" onClick={reset} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && reset()}>
          <span className="brand-mark">W</span>
          <span className="brand-name">wakawrapped</span>
        </div>
        <div className="topbar-right">
          {data ? (
            <button className="ghost-btn" onClick={reset}>New wrap</button>
          ) : (
            <span className="topbar-tag">your coding year, unwrapped</span>
          )}
        </div>
      </header>

      {state.status !== 'ready' && (
        <main className="landing">
          <section className="hero-panel">
            <p className="eyebrow">Spotify Wrapped, but for WakaTime</p>
            <h1 className="hero-title">
              <span className="hero-title-line">Your code.</span>
              <span className="hero-title-line accent">Your year.</span>
            </h1>
            <p className="hero-lead">
              See your most active day, your favorite language, the machine you lived on,
              your top project, and the project that owned each month.
            </p>
            <div className="hero-actions">
              <button className="primary-btn" onClick={loadDemo}>See a demo</button>
              <span className="hero-note">No account needed for the demo.</span>
            </div>
          </section>

          <section className="input-grid">
            <div className="card">
              <div className="card-head">
                <span className="card-step">01</span>
                <div>
                  <h2>Import a JSON file</h2>
                  <p className="muted">The easiest way. Works with WakaTime stats or summaries JSON.</p>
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
                <span className="file-drop-sub">stats or summaries response</span>
              </label>
              <details className="hint">
                <summary>Where do I get this?</summary>
                <ul>
                  <li>Download from <code>https://wakatime.com/api/v1/users/current/stats/last_year</code></li>
                  <li>Or a summaries export from the WakaTime API/dashboard.</li>
                  <li>Save the response as a <code>.json</code> file and drop it here.</li>
                </ul>
              </details>
            </div>

            <div className="card">
              <div className="card-head">
                <span className="card-step">02</span>
                <div>
                  <h2>Paste JSON</h2>
                  <p className="muted">Paste a WakaTime API response directly.</p>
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
                onClick={() => loadFromText(pasted, 'Pasted JSON')}
                disabled={!pasted.trim()}
              >
                Build my wrap
              </button>
            </div>

            <div className="card">
              <div className="card-head">
                <span className="card-step">03</span>
                <div>
                  <h2>Fetch from WakaTime</h2>
                  <p className="muted">Uses your API key in the browser. It never leaves this page.</p>
                </div>
              </div>
              <label className="field">
                <span>API key</span>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="waka_..."
                  autoComplete="off"
                />
              </label>
              <label className="field">
                <span>Range</span>
                <select value={range} onChange={(e) => setRange(e.target.value)}>
                  <option value="last_7_days">Last 7 days</option>
                  <option value="last_30_days">Last 30 days</option>
                  <option value="last_6_months">Last 6 months</option>
                  <option value="last_year">Last year</option>
                </select>
              </label>
              <button className="secondary-btn" onClick={() => void handleFetch()}>
                Fetch &amp; wrap
              </button>
              <p className="fine-print">
                Note: the WakaTime API may block browser requests (CORS). If it fails, use the file import.
              </p>
            </div>
          </section>

          {state.status === 'loading' && (
            <div className="status status-loading" role="status">
              <span className="spinner" aria-hidden="true" />
              {state.message}
            </div>
          )}
          {state.status === 'error' && (
            <div className="status status-error" role="alert">
              <strong>Couldn&apos;t build your wrap.</strong>
              <span>{state.message}</span>
            </div>
          )}

          <footer className="footer">
            <p>
              Built for <a href="https://wakatime.com" target="_blank" rel="noreferrer">WakaTime</a> stats.
              Your data stays in your browser.
            </p>
          </footer>
        </main>
      )}

      {state.status === 'ready' && data && <WrappedView data={data} />}
    </div>
  );
}

function WrappedView({ data }: { data: WrappedData }) {
  const topLangs = data.languages.slice(0, 5);
  const topProjects = data.projects.slice(0, 5);
  const topMachines = data.machines.slice(0, 4);
  const maxLang = topLangs[0]?.total_seconds || 1;
  const maxProject = topProjects[0]?.total_seconds || 1;
  const [shareStatus, setShareStatus] = useState<string>('');

  const highlights = useMemo(() => {
    const items: { label: string; value: string; detail: string; tone: string }[] = [];
    items.push({
      label: 'Most active day',
      value: data.bestDay ? formatDate(data.bestDay.date) : 'No data yet',
      detail: data.bestDay ? data.bestDay.text : 'Import summaries to find your peak day.',
      tone: 'tone-pink',
    });
    items.push({
      label: 'Top language',
      value: data.topLanguage?.name || 'No data',
      detail: data.topLanguage ? formatDuration(data.topLanguage.total_seconds) : 'Your languages will show up here.',
      tone: 'tone-lime',
    });
    items.push({
      label: 'Top machine',
      value: data.topMachine?.name || 'No data',
      detail: data.topMachine ? formatDuration(data.topMachine.total_seconds) : 'The machine you coded on most.',
      tone: 'tone-cyan',
    });
    items.push({
      label: 'Top project',
      value: data.topProject?.name || 'No data',
      detail: data.topProject ? formatDuration(data.topProject.total_seconds) : 'Your most active project overall.',
      tone: 'tone-orange',
    });
    return items;
  }, [data]);

  async function handleCopySummary() {
    try {
      await navigator.clipboard.writeText(buildShareText(data));
      flashShare('Summary copied!');
    } catch {
      flashShare('Could not copy summary.');
    }
  }

  async function handleDownloadImage() {
    try {
      const blob = await renderShareImage(data);
      downloadBlob(blob, `wakawrapped-${safeFilePart(data.periodLabel)}.png`);
      flashShare('Image downloaded.');
    } catch (err) {
      flashShare(err instanceof Error ? err.message : 'Could not create image.');
    }
  }

  async function handleCopyImage() {
    try {
      const blob = await renderShareImage(data);
      if (navigator.clipboard && 'ClipboardItem' in window) {
        const item = new ClipboardItem({ 'image/png': blob });
        await navigator.clipboard.write([item]);
        flashShare('Image copied to clipboard!');
      } else {
        downloadBlob(blob, `wakawrapped-${safeFilePart(data.periodLabel)}.png`);
        flashShare('Clipboard image not supported here. Downloaded instead.');
      }
    } catch (err) {
      flashShare(err instanceof Error ? err.message : 'Could not copy image.');
    }
  }

  function flashShare(msg: string) {
    setShareStatus(msg);
    window.setTimeout(() => setShareStatus(''), 2400);
  }

  return (
    <main className="wrapped">
      <section className="wrapped-hero">
        <div className="wrapped-hero-inner">
          <p className="eyebrow">Your WakaTime Wrapped</p>
          <h1 className="wrapped-title">
            <span className="wrapped-title-small">{data.username ? `@${data.username}'s` : 'Your'}</span>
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

          <div className="share-row">
            <button className="primary-btn share-btn" onClick={() => void handleCopyImage()}>Copy image</button>
            <button className="secondary-btn share-btn" onClick={() => void handleDownloadImage()}>Download image</button>
            <button className="ghost-btn share-btn" onClick={() => void handleCopySummary()}>Copy summary</button>
            {shareStatus && <span className="share-status" role="status">{shareStatus}</span>}
          </div>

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
            {topLangs.length === 0 && <p className="muted">No language data found.</p>}
            {topLangs.map((lang, i) => (
              <div className="bar-row" key={lang.name}>
                <div className="bar-meta">
                  <span className="bar-rank">{String(i + 1).padStart(2, '0')}</span>
                  <span className="bar-name">{lang.name}</span>
                  <span className="bar-time">{formatShortDuration(lang.total_seconds)}</span>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill bar-fill-lang"
                    style={{ width: `${Math.max(4, (lang.total_seconds / maxLang) * 100)}%` }}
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
            {topProjects.length === 0 && <p className="muted">No project data found.</p>}
            {topProjects.map((proj, i) => (
              <div className="bar-row" key={proj.name}>
                <div className="bar-meta">
                  <span className="bar-rank">{String(i + 1).padStart(2, '0')}</span>
                  <span className="bar-name">{proj.name}</span>
                  <span className="bar-time">{formatShortDuration(proj.total_seconds)}</span>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill bar-fill-project"
                    style={{ width: `${Math.max(4, (proj.total_seconds / maxProject) * 100)}%` }}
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
            {topMachines.length === 0 && <p className="muted">No machine data found.</p>}
            {topMachines.map((m, i) => {
              const total = data.machines.reduce((a, x) => a + x.total_seconds, 0);
              const pct = percent(m.total_seconds, total);
              return (
                <div className="machine-row" key={m.name}>
                  <div className="machine-rank">#{i + 1}</div>
                  <div className="machine-body">
                    <div className="machine-top">
                      <span className="machine-name">{m.name}</span>
                      <span className="machine-time">{formatDuration(m.total_seconds)}</span>
                    </div>
                    <div className="machine-share">
                      <div className="machine-share-track">
                        <div className="machine-share-fill" style={{ width: `${pct}%` }} />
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
              Based on WakaTime categories (like <code>Coding</code> and <code>AI Coding</code>) when they are present in your data.
            </p>
          </div>
          <AiHumanSplit aiSeconds={data.aiCodingSeconds} humanSeconds={data.humanCodingSeconds} />
        </div>
      </section>

      <section className="panel panel-accent">
        <div className="panel-head">
          <p className="panel-kicker">The headline</p>
          <h2>Your coding fingerprint</h2>
        </div>
        <div className="fingerprint fingerprint-grid">
          <FingerprintRow label="Most active day" value={data.bestDay ? formatDate(data.bestDay.date) : '—'} />
          <FingerprintRow label="Peak day time" value={data.bestDay ? data.bestDay.text : '—'} />
          <FingerprintRow label="Favorite language" value={data.topLanguage?.name || '—'} />
          <FingerprintRow label="Main machine" value={data.topMachine?.name || '—'} />
          <FingerprintRow label="Top project" value={data.topProject?.name || '—'} />
          <FingerprintRow label="Top editor" value={data.topEditor?.name || '—'} />
          <FingerprintRow label="AI coding" value={data.aiCodingSeconds > 0 ? formatDuration(data.aiCodingSeconds) : '—'} />
          <FingerprintRow label="Human coding" value={data.humanCodingSeconds > 0 ? formatDuration(data.humanCodingSeconds) : '—'} />
        </div>
      </section>

      <section className="panel panel-months">
        <div className="panel-head">
          <p className="panel-kicker">A year in chapters</p>
          <h2>Most active project each month</h2>
          <p className="muted panel-sub">
            The project that got the most time in each month. This needs summaries/daily data (file import or API).
          </p>
        </div>
        {data.projectsPerMonth.length === 0 ? (
          <div className="empty-months">
            <p className="empty-months-title">No monthly breakdown available.</p>
            <p className="muted">
              Import a WakaTime <strong>summaries</strong> JSON (daily data) to see which project dominated each month.
            </p>
          </div>
        ) : (
          <div className="month-grid">
            {data.projectsPerMonth.map((m) => (
              <div className="month-card" key={m.month}>
                <p className="month-label">{m.label}</p>
                <p className="month-project" title={m.project}>{m.project}</p>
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
        <p className="muted">Made from your WakaTime data. Nothing is uploaded.</p>
      </footer>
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

function AiHumanSplit({ aiSeconds, humanSeconds }: { aiSeconds: number; humanSeconds: number }) {
  const total = aiSeconds + humanSeconds;
  if (total <= 0) {
    return (
      <div className="empty-months">
        <p className="empty-months-title">No AI vs human split found.</p>
        <p className="muted">
          This shows up when your WakaTime data includes category totals like <strong>Coding</strong> and <strong>AI Coding</strong>.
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
            <p className="split-value">{formatDuration(humanSeconds)} <span className="split-pct">({humanPct.toFixed(0)}%)</span></p>
          </div>
        </div>
        <div className="split-item">
          <span className="split-dot split-dot-ai" />
          <div>
            <p className="split-label">AI coding</p>
            <p className="split-value">{formatDuration(aiSeconds)} <span className="split-pct">({aiPct.toFixed(0)}%)</span></p>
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
    data.bestDay ? `Most active day: ${formatDate(data.bestDay.date)} (${data.bestDay.text})` : null,
    data.topLanguage ? `Top language: ${data.topLanguage.name} (${formatDuration(data.topLanguage.total_seconds)})` : null,
    data.topProject ? `Top project: ${data.topProject.name} (${formatDuration(data.topProject.total_seconds)})` : null,
    data.topMachine ? `Top machine: ${data.topMachine.name} (${formatDuration(data.topMachine.total_seconds)})` : null,
    data.humanCodingSeconds > 0 ? `Human coding: ${formatDuration(data.humanCodingSeconds)}` : null,
    data.aiCodingSeconds > 0 ? `AI coding: ${formatDuration(data.aiCodingSeconds)}` : null,
  ].filter(Boolean);
  return lines.join('\n');
}

function safeFilePart(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'wrap';
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function renderShareImage(data: WrappedData): Promise<Blob> {
  const width = 1200;
  const height = 1600;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not create image canvas.');

  // background
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#0b0b0f');
  bg.addColorStop(0.55, '#14141b');
  bg.addColorStop(1, '#1a1418');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // glow blobs
  glow(ctx, 120, 80, 420, 'rgba(215,243,106,0.18)');
  glow(ctx, 980, 180, 340, 'rgba(255,126,184,0.16)');
  glow(ctx, 780, 1320, 420, 'rgba(126,231,224,0.10)');

  const pad = 84;
  // brand
  roundRect(ctx, pad, 72, 64, 64, 20);
  ctx.fillStyle = '#D7F36A';
  ctx.fill();
  ctx.fillStyle = '#111111';
  ctx.font = '800 38px "Bricolage Grotesque", "DM Sans", sans-serif';
  ctx.fillText('W', pad + 20, 116);
  ctx.fillStyle = '#F6F3EE';
  ctx.font = '800 42px "Bricolage Grotesque", "DM Sans", sans-serif';
  ctx.fillText('wakawrapped', pad + 82, 116);

  ctx.fillStyle = '#D7F36A';
  ctx.font = '700 22px "DM Sans", sans-serif';
  ctx.fillText('YOUR WAKATIME WRAPPED', pad, 210);

  ctx.fillStyle = '#A8A5B3';
  ctx.font = '500 40px "Bricolage Grotesque", "DM Sans", sans-serif';
  ctx.fillText(data.username ? `@${data.username}'s coding year` : 'Your coding year', pad, 270);

  ctx.fillStyle = '#F6F3EE';
  ctx.font = '800 112px "Bricolage Grotesque", "DM Sans", sans-serif';
  wrapText(ctx, data.totalText, pad, 390, width - pad * 2, 112);
  ctx.fillStyle = '#A8A5B3';
  ctx.font = '500 30px "DM Sans", sans-serif';
  ctx.fillText(`Total coding time • ${data.periodLabel}`, pad, 450);

  // stat cards
  const cards = [
    { label: 'MOST ACTIVE DAY', value: data.bestDay ? formatDate(data.bestDay.date) : '—', detail: data.bestDay?.text || '', color: '#FFB6D9' },
    { label: 'TOP LANGUAGE', value: data.topLanguage?.name || '—', detail: data.topLanguage ? formatDuration(data.topLanguage.total_seconds) : '', color: '#D7F36A' },
    { label: 'TOP PROJECT', value: data.topProject?.name || '—', detail: data.topProject ? formatDuration(data.topProject.total_seconds) : '', color: '#FFC48F' },
    { label: 'TOP MACHINE', value: data.topMachine?.name || '—', detail: data.topMachine ? formatDuration(data.topMachine.total_seconds) : '', color: '#9EEAE4' },
  ];
  const cardW = (width - pad * 2 - 28) / 2;
  const cardH = 240;
  const startY = 540;
  cards.forEach((c, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = pad + col * (cardW + 28);
    const y = startY + row * (cardH + 28);
    roundRect(ctx, x, y, cardW, cardH, 34);
    ctx.fillStyle = c.color;
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.62)';
    ctx.font = '700 20px "DM Sans", sans-serif';
    ctx.fillText(c.label, x + 32, y + 48);
    ctx.fillStyle = '#111111';
    ctx.font = '800 48px "Bricolage Grotesque", "DM Sans", sans-serif';
    drawFittedText(ctx, c.value, x + 32, y + 118, cardW - 64, 48, 28);
    ctx.fillStyle = 'rgba(0,0,0,0.68)';
    ctx.font = '500 24px "DM Sans", sans-serif';
    ctx.fillText(c.detail, x + 32, y + 182);
  });

  // bottom panel
  const panelY = startY + cardH * 2 + 28 + 30;
  roundRect(ctx, pad, panelY, width - pad * 2, 340, 34);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#D7F36A';
  ctx.font = '700 20px "DM Sans", sans-serif';
  ctx.fillText('AI VS HUMAN CODING', pad + 36, panelY + 52);

  const totalSplit = data.aiCodingSeconds + data.humanCodingSeconds;
  const humanPct = totalSplit > 0 ? data.humanCodingSeconds / totalSplit : 0;
  const aiPct = totalSplit > 0 ? data.aiCodingSeconds / totalSplit : 0;

  const barX = pad + 36;
  const barY = panelY + 86;
  const barW = width - pad * 2 - 72;
  const barH = 28;
  roundRect(ctx, barX, barY, barW, barH, 999);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fill();
  if (totalSplit > 0) {
    roundRect(ctx, barX, barY, Math.max(0, barW * humanPct), barH, 999);
    ctx.fillStyle = '#D7F36A';
    ctx.fill();
    if (aiPct > 0) {
      const aiW = barW * aiPct;
      roundRect(ctx, barX + barW - aiW, barY, aiW, barH, 999);
      ctx.fillStyle = '#7EE7E0';
      ctx.fill();
    }
  }

  ctx.font = '600 28px "DM Sans", sans-serif';
  ctx.fillStyle = '#D7F36A';
  ctx.fillText(`Human: ${data.humanCodingSeconds > 0 ? formatDuration(data.humanCodingSeconds) : '—'}`, barX, barY + 92);
  ctx.fillStyle = '#7EE7E0';
  ctx.fillText(`AI: ${data.aiCodingSeconds > 0 ? formatDuration(data.aiCodingSeconds) : '—'}`, barX, barY + 136);

  ctx.fillStyle = '#A8A5B3';
  ctx.font = '500 24px "DM Sans", sans-serif';
  const avgLine = `Daily avg: ${data.dailyAverageText}${data.activeDays > 0 ? `   •   Active days: ${data.activeDays}` : ''}`;
  ctx.fillText(avgLine, barX, barY + 200);

  // footer
  ctx.fillStyle = '#6F6D7A';
  ctx.font = '500 24px "DM Sans", sans-serif';
  ctx.fillText('made with wakawrapped', pad, height - 72);

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) reject(new Error('Could not export image.'));
      else resolve(blob);
    }, 'image/png');
  });
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (let n = 0; n < words.length; n++) {
    const test = line + words[n] + ' ';
    if (ctx.measureText(test).width > maxWidth && n > 0) {
      ctx.fillText(line.trim(), x, yy);
      line = words[n] + ' ';
      yy += lineHeight;
    } else {
      line = test;
    }
  }
  ctx.fillText(line.trim(), x, yy);
}

function drawFittedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  startSize: number,
  minSize: number,
) {
  let size = startSize;
  while (size > minSize) {
    ctx.font = `800 ${size}px "Bricolage Grotesque", "DM Sans", sans-serif`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  ctx.font = `800 ${size}px "Bricolage Grotesque", "DM Sans", sans-serif`;
  // simple ellipsis fallback
  let out = text;
  while (ctx.measureText(out).width > maxWidth && out.length > 4) {
    out = out.slice(0, -2) + '…';
  }
  ctx.fillText(out, x, y);
}

export default App;
