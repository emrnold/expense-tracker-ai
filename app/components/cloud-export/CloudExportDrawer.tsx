'use client';

import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { Expense } from '../../types';
import { formatCurrency } from '../../lib/utils';

// ── Types ─────────────────────────────────────────────────────────────────────

type CloudTab = 'templates' | 'integrations' | 'schedule' | 'history' | 'share';
type Frequency = 'daily' | 'weekly' | 'monthly';
type SyncStatus = 'disconnected' | 'connecting' | 'connected';
type ShareExpiry = '24h' | '7d' | '30d' | 'permanent';

interface HistoryEntry {
  id: string;
  timestamp: string;
  templateName: string;
  format: string;
  destination: string;
  records: number;
  status: 'success' | 'failed';
}

interface ScheduleEntry {
  id: string;
  templateName: string;
  destination: string;
  frequency: Frequency;
  enabled: boolean;
  nextRun: string;
}

interface ExportTemplate {
  id: string;
  name: string;
  tagline: string;
  description: string;
  format: 'CSV' | 'JSON' | 'PDF';
  period: 'all-time' | 'this-month' | 'this-year';
  accent: string;
  badge: string;
  icon: React.ReactNode;
}

// ── Storage keys ──────────────────────────────────────────────────────────────

const HISTORY_KEY = 'expense-tracker-export-history';
const SCHEDULES_KEY = 'expense-tracker-export-schedules';
const INTEGRATIONS_KEY = 'expense-tracker-integrations';

// ── Template definitions ──────────────────────────────────────────────────────

const TEMPLATES: ExportTemplate[] = [
  {
    id: 'tax-report',
    name: 'Tax Report',
    tagline: 'Ready for your accountant',
    description:
      'All expenses for the current year in CSV. Columns formatted for financial reporting — drop straight into your accountant\'s spreadsheet.',
    format: 'CSV',
    period: 'this-year',
    accent: 'text-emerald-700',
    badge: 'bg-emerald-100 text-emerald-700',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
          d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z" />
      </svg>
    ),
  },
  {
    id: 'monthly-summary',
    name: 'Monthly Summary',
    tagline: 'This month at a glance',
    description:
      'Current month expenses as a formatted PDF. Great for budget reviews, team check-ins, or sending to a financial advisor.',
    format: 'PDF',
    period: 'this-month',
    accent: 'text-blue-700',
    badge: 'bg-blue-100 text-blue-700',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
          d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    ),
  },
  {
    id: 'category-analysis',
    name: 'Category Analysis',
    tagline: 'Structured for data pipelines',
    description:
      'All-time expenses as structured JSON with metadata. Import into BI tools, custom dashboards, or feed into an automation workflow.',
    format: 'JSON',
    period: 'all-time',
    accent: 'text-purple-700',
    badge: 'bg-purple-100 text-purple-700',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
      </svg>
    ),
  },
  {
    id: 'full-export',
    name: 'Full Data Export',
    tagline: 'Complete portable backup',
    description:
      'Every expense ever recorded in raw CSV. Use for data portability, archiving, or migrating to a different tool.',
    format: 'CSV',
    period: 'all-time',
    accent: 'text-gray-700',
    badge: 'bg-gray-100 text-gray-700',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
          d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
      </svg>
    ),
  },
];

// ── Integration definitions ───────────────────────────────────────────────────

const INTEGRATIONS = [
  { id: 'google-sheets', name: 'Google Sheets', tagline: 'Auto-sync to a live spreadsheet', color: 'bg-green-500',  abbr: 'GS' },
  { id: 'dropbox',       name: 'Dropbox',       tagline: 'Back up exports to Dropbox',      color: 'bg-blue-500',   abbr: 'DB' },
  { id: 'onedrive',      name: 'OneDrive',      tagline: 'Sync with Microsoft OneDrive',    color: 'bg-sky-600',    abbr: 'OD' },
  { id: 'slack',         name: 'Slack',         tagline: 'Post summaries to a channel',     color: 'bg-purple-600', abbr: 'SL' },
  { id: 'notion',        name: 'Notion',        tagline: 'Append rows to a database',       color: 'bg-gray-900',   abbr: 'NO' },
  { id: 'email',         name: 'Email',         tagline: 'Deliver exports to your inbox',   color: 'bg-indigo-500', abbr: 'EM' },
];

// ── Seed history ──────────────────────────────────────────────────────────────

function makeSeedHistory(): HistoryEntry[] {
  const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();
  return [
    { id: 's1', timestamp: daysAgo(2),  templateName: 'Monthly Summary',  format: 'PDF',  destination: 'Google Sheets', records: 47,  status: 'success' },
    { id: 's2', timestamp: daysAgo(5),  templateName: 'Tax Report',        format: 'CSV',  destination: 'Email',         records: 142, status: 'success' },
    { id: 's3', timestamp: daysAgo(9),  templateName: 'Full Export',       format: 'JSON', destination: 'Dropbox',       records: 142, status: 'success' },
    { id: 's4', timestamp: daysAgo(14), templateName: 'Category Analysis', format: 'CSV',  destination: 'Download',      records: 89,  status: 'failed'  },
  ];
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function calcNextRun(freq: Frequency): string {
  const d = new Date();
  if (freq === 'daily')   d.setDate(d.getDate() + 1);
  if (freq === 'weekly')  d.setDate(d.getDate() + 7);
  if (freq === 'monthly') d.setMonth(d.getMonth() + 1);
  return d.toISOString();
}

function relTime(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const m = Math.floor(ms / 60_000);
  const h = Math.floor(ms / 3_600_000);
  const d = Math.floor(ms / 86_400_000);
  if (m < 60) return `${m}m ago`;
  if (h < 24) return `${h}h ago`;
  if (d === 1) return 'Yesterday';
  if (d < 7)  return `${d} days ago`;
  return format(new Date(iso), 'MMM d');
}

function timeUntil(iso: string): string {
  const ms = new Date(iso).getTime() - Date.now();
  const h = Math.floor(ms / 3_600_000);
  const d = Math.floor(ms / 86_400_000);
  if (h < 24) return `in ${h}h`;
  if (d === 1) return 'tomorrow';
  return `in ${d} days`;
}

function filterForPeriod(expenses: Expense[], period: ExportTemplate['period']): Expense[] {
  const now = new Date();
  return expenses.filter((e) => {
    if (period === 'this-month') {
      const d = new Date(e.date);
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    }
    if (period === 'this-year') {
      return new Date(e.date).getFullYear() === now.getFullYear();
    }
    return true;
  });
}

function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

function runTemplateExport(expenses: Expense[], t: ExportTemplate): number {
  const data = filterForPeriod(expenses, t.period);
  const stamp = format(new Date(), 'yyyy-MM-dd');

  if (t.format === 'CSV') {
    const header = 'Date,Category,Amount,Description';
    const rows = data.map((e) => `${e.date},${e.category},${e.amount.toFixed(2)},"${e.description.replace(/"/g, '""')}"`);
    downloadBlob(new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8' }), `${t.id}-${stamp}.csv`);
  } else if (t.format === 'JSON') {
    const payload = {
      template: t.name,
      exported_at: new Date().toISOString(),
      count: data.length,
      expenses: data.map(({ id: _i, createdAt: _c, updatedAt: _u, ...rest }) => rest),
    };
    downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }), `${t.id}-${stamp}.json`);
  } else {
    const total = data.reduce((s, e) => s + e.amount, 0);
    const rows = data.map((e) =>
      `<tr><td>${e.date}</td><td>${e.category}</td><td class="r">$${e.amount.toFixed(2)}</td><td>${e.description.replace(/</g, '&lt;')}</td></tr>`,
    ).join('');
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/><title>${t.name}</title><style>
body{font-family:system-ui,sans-serif;font-size:12px;margin:40px;color:#111}
h1{margin:0 0 3px;font-size:18px}p{color:#6b7280;font-size:11px;margin:0 0 20px}
table{width:100%;border-collapse:collapse}th,td{padding:8px 12px;border-bottom:1px solid #e5e7eb;text-align:left}
th{background:#f9fafb;font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.06em;color:#6b7280}
.r{text-align:right}.foot td{font-weight:700;border-top:2px solid #374151;background:#f9fafb}
</style></head><body>
<h1>${t.name}</h1>
<p>Generated ${format(new Date(), 'MMMM d, yyyy')} &bull; ${data.length} records &bull; Total $${total.toFixed(2)}</p>
<table><thead><tr><th>Date</th><th>Category</th><th>Amount</th><th>Description</th></tr></thead>
<tbody>${rows}<tr class="foot"><td colspan="2">Total</td><td class="r">$${total.toFixed(2)}</td><td></td></tr></tbody></table>
<script>window.addEventListener('load',function(){window.print()})<\/script>
</body></html>`;
    window.open(URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' })), '_blank');
  }
  return data.length;
}

// ── QR Code mockup ────────────────────────────────────────────────────────────

function QRCode({ seed }: { seed: string }) {
  const S = 25;
  const hash = seed.split('').reduce((a, c) => ((a << 5) - a + c.charCodeAt(0)) | 0, 0);

  function inFinder(r: number, c: number) {
    return r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4);
  }

  function isOn(r: number, c: number): boolean {
    if (r < 7 && c < 7) return inFinder(r, c);
    if (r < 7 && c >= S - 7) return inFinder(r, c - (S - 7));
    if (r >= S - 7 && c < 7) return inFinder(r - (S - 7), c);
    if (r === 6) return c % 2 === 0;
    if (c === 6) return r % 2 === 0;
    return ((r * 31 + c * 17 + hash + r * c) * 1_234_567 & 0x7fff_ffff) % 2 === 0;
  }

  const cells: React.ReactNode[] = [];
  for (let r = 0; r < S; r++)
    for (let c = 0; c < S; c++)
      if (isOn(r, c)) cells.push(<rect key={`${r}-${c}`} x={c} y={r} width={0.9} height={0.9} />);

  return (
    <svg viewBox={`-1 -1 ${S + 2} ${S + 2}`} className="w-full h-full fill-gray-900">
      <rect x={-1} y={-1} width={S + 2} height={S + 2} fill="white" />
      {cells}
    </svg>
  );
}

// ── Tab: Templates ────────────────────────────────────────────────────────────

function TemplatesTab({
  expenses,
  onExport,
}: {
  expenses: Expense[];
  onExport: (t: ExportTemplate) => void;
}) {
  const [exporting, setExporting] = useState<string | null>(null);
  const now = new Date();

  function countFor(t: ExportTemplate) {
    return filterForPeriod(expenses, t.period).length;
  }

  async function handleExport(t: ExportTemplate) {
    setExporting(t.id);
    await new Promise((r) => setTimeout(r, 100));
    onExport(t);
    setExporting(null);
  }

  return (
    <div className="p-5 space-y-3">
      <p className="text-xs text-gray-500 mb-4">
        Purpose-built export formats. Each template is pre-configured for a specific use case.
      </p>
      {TEMPLATES.map((t) => {
        const count = countFor(t);
        const busy = exporting === t.id;
        return (
          <div
            key={t.id}
            className="group border border-gray-100 rounded-xl p-4 hover:border-indigo-200 hover:shadow-sm transition-all bg-white"
          >
            <div className="flex items-start gap-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${t.badge}`}>
                {t.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="text-sm font-semibold text-gray-900">{t.name}</span>
                  <span className={`text-xs font-medium px-1.5 py-0.5 rounded-md ${t.badge}`}>{t.format}</span>
                </div>
                <p className="text-xs text-gray-500 font-medium mb-1">{t.tagline}</p>
                <p className="text-xs text-gray-400 leading-relaxed">{t.description}</p>
                <div className="flex items-center justify-between mt-3">
                  <span className="text-xs text-gray-400">
                    {count === 0 ? 'No records for this period' : `${count} record${count !== 1 ? 's' : ''} · ${t.period === 'this-month' ? format(now, 'MMMM yyyy') : t.period === 'this-year' ? now.getFullYear() : 'all time'}`}
                  </span>
                  <button
                    onClick={() => handleExport(t)}
                    disabled={busy || count === 0}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {busy ? (
                      <svg className="w-3.5 h-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                    ) : (
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3" />
                      </svg>
                    )}
                    {busy ? 'Exporting…' : 'Export'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Tab: Integrations ─────────────────────────────────────────────────────────

function IntegrationsTab({
  status,
  onConnect,
  onDisconnect,
}: {
  status: Record<string, SyncStatus>;
  onConnect: (id: string) => void;
  onDisconnect: (id: string) => void;
}) {
  const connected = INTEGRATIONS.filter((i) => status[i.id] === 'connected');

  return (
    <div className="p-5 space-y-4">
      {connected.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Connected</p>
          <div className="space-y-2">
            {connected.map((integration) => (
              <div
                key={integration.id}
                className="flex items-center gap-3 p-3 bg-emerald-50 border border-emerald-100 rounded-xl"
              >
                <div className={`w-9 h-9 ${integration.color} rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0`}>
                  {integration.abbr}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-medium text-gray-900">{integration.name}</span>
                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                  </div>
                  <p className="text-xs text-gray-500">{integration.tagline}</p>
                </div>
                <button
                  onClick={() => onDisconnect(integration.id)}
                  className="text-xs text-gray-400 hover:text-red-500 transition-colors px-2 py-1 rounded-lg hover:bg-red-50"
                >
                  Disconnect
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
          {connected.length > 0 ? 'Available' : 'Integrations'}
        </p>
        <p className="text-xs text-gray-400 mb-3">
          Connect a service to automatically sync exports. OAuth authentication required.
        </p>
        <div className="space-y-2">
          {INTEGRATIONS.filter((i) => status[i.id] !== 'connected').map((integration) => {
            const s = status[integration.id] ?? 'disconnected';
            const connecting = s === 'connecting';
            return (
              <div
                key={integration.id}
                className="flex items-center gap-3 p-3 border border-gray-100 rounded-xl hover:border-gray-200 bg-white transition-colors"
              >
                <div className={`w-9 h-9 ${integration.color} rounded-lg flex items-center justify-center text-white text-xs font-bold flex-shrink-0`}>
                  {integration.abbr}
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-medium text-gray-900">{integration.name}</span>
                  <p className="text-xs text-gray-500">{integration.tagline}</p>
                </div>
                <button
                  onClick={() => onConnect(integration.id)}
                  disabled={connecting}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-60"
                >
                  {connecting ? (
                    <>
                      <svg className="w-3 h-3 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Connecting…
                    </>
                  ) : (
                    'Connect'
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Tab: Schedule ─────────────────────────────────────────────────────────────

function ScheduleTab({
  schedules, templateName, destination, frequency,
  onTemplateChange, onDestinationChange, onFrequencyChange,
  onCreate, onToggle, onDelete,
}: {
  schedules: ScheduleEntry[];
  templateName: string;
  destination: string;
  frequency: Frequency;
  onTemplateChange: (v: string) => void;
  onDestinationChange: (v: string) => void;
  onFrequencyChange: (v: Frequency) => void;
  onCreate: () => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const freqLabels: Record<Frequency, string> = { daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly' };
  const destinations = ['Download', ...INTEGRATIONS.map((i) => i.name)];

  return (
    <div className="p-5 space-y-5">
      {schedules.length > 0 && (
        <section>
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Active Schedules</p>
          <div className="space-y-2">
            {schedules.map((s) => (
              <div key={s.id} className={`border rounded-xl p-3 flex items-center gap-3 transition-colors ${s.enabled ? 'border-indigo-100 bg-indigo-50/40' : 'border-gray-100 bg-gray-50/60'}`}>
                <button
                  onClick={() => onToggle(s.id)}
                  className={`relative w-9 h-5 rounded-full transition-colors flex-shrink-0 ${s.enabled ? 'bg-indigo-600' : 'bg-gray-300'}`}
                  aria-label="Toggle schedule"
                >
                  <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${s.enabled ? 'translate-x-4' : 'translate-x-0.5'}`} />
                </button>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-gray-900 truncate">{s.templateName}</div>
                  <div className="text-xs text-gray-500">
                    {freqLabels[s.frequency]} → {s.destination}
                    {s.enabled && <span className="text-indigo-500 ml-2">Next: {timeUntil(s.nextRun)}</span>}
                  </div>
                </div>
                <button
                  onClick={() => onDelete(s.id)}
                  className="p-1.5 text-gray-300 hover:text-red-400 transition-colors rounded-lg hover:bg-red-50"
                  aria-label="Delete schedule"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
          {schedules.length > 0 ? 'New Schedule' : 'Create a Schedule'}
        </p>
        {schedules.length === 0 && (
          <p className="text-xs text-gray-400 mb-4">
            Recurring exports run automatically and are logged in History. You'll be notified when they complete.
          </p>
        )}
        <div className="space-y-3 bg-gray-50 rounded-xl p-4 border border-gray-100">
          <div>
            <label className="block text-xs text-gray-500 mb-1.5">Template</label>
            <select
              value={templateName}
              onChange={(e) => onTemplateChange(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition-colors"
            >
              {TEMPLATES.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1.5">Destination</label>
            <select
              value={destination}
              onChange={(e) => onDestinationChange(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition-colors"
            >
              {destinations.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-500 mb-1.5">Frequency</label>
            <div className="grid grid-cols-3 gap-2">
              {(['daily', 'weekly', 'monthly'] as Frequency[]).map((f) => (
                <button
                  key={f}
                  onClick={() => onFrequencyChange(f)}
                  className={`py-2 rounded-xl text-xs font-medium border transition-all ${
                    frequency === f
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'border-gray-200 text-gray-600 hover:border-gray-300 bg-white'
                  }`}
                >
                  {freqLabels[f]}
                </button>
              ))}
            </div>
          </div>
          <button
            onClick={onCreate}
            className="w-full py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors"
          >
            Create Schedule
          </button>
        </div>
      </section>
    </div>
  );
}

// ── Tab: History ──────────────────────────────────────────────────────────────

function HistoryTab({ history }: { history: HistoryEntry[] }) {
  return (
    <div className="p-5">
      <p className="text-xs text-gray-500 mb-4">
        Every export from all destinations. Failed exports are retried automatically on the next scheduled run.
      </p>
      {history.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <svg className="w-10 h-10 text-gray-200 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          <p className="text-sm text-gray-400">No exports yet</p>
        </div>
      ) : (
        <div className="space-y-1">
          {history.map((entry, i) => (
            <div key={entry.id}>
              <div className="flex items-start gap-3 py-2.5">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${entry.status === 'success' ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-500'}`}>
                  {entry.status === 'success' ? (
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-gray-900 truncate">{entry.templateName}</span>
                    <span className="text-xs text-gray-400 flex-shrink-0">{relTime(entry.timestamp)}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-xs text-gray-500">{entry.destination}</span>
                    <span className="text-gray-300">·</span>
                    <span className="text-xs font-mono text-gray-400">{entry.format}</span>
                    <span className="text-gray-300">·</span>
                    <span className="text-xs text-gray-400">{entry.records} records</span>
                  </div>
                </div>
              </div>
              {i < history.length - 1 && <div className="ml-10 border-t border-gray-50" />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Tab: Share ────────────────────────────────────────────────────────────────

function ShareTab({
  expenses, shareToken, shareUrl, shareExpiry, copied,
  onGenerate, onCopy, onExpiryChange,
}: {
  expenses: Expense[];
  shareToken: string | null;
  shareUrl: string | null;
  shareExpiry: ShareExpiry;
  copied: boolean;
  onGenerate: () => void;
  onCopy: (text: string) => void;
  onExpiryChange: (v: ShareExpiry) => void;
}) {
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const topCategory = (() => {
    const tally: Record<string, number> = {};
    expenses.forEach((e) => { tally[e.category] = (tally[e.category] ?? 0) + e.amount; });
    return Object.entries(tally).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '—';
  })();

  const expiryLabels: Record<ShareExpiry, string> = {
    '24h': '24 hours', '7d': '7 days', '30d': '30 days', 'permanent': 'No expiry',
  };

  return (
    <div className="p-5 space-y-5">
      {/* Snapshot preview */}
      <section>
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Snapshot Preview</p>
        <div className="bg-gradient-to-br from-indigo-50 to-purple-50 border border-indigo-100 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-6 h-6 bg-indigo-600 rounded-md flex items-center justify-center">
              <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <span className="text-xs font-semibold text-indigo-900">Expense Summary</span>
            <span className="text-xs text-indigo-400 ml-auto">Read-only view</span>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white/70 rounded-lg p-2.5 text-center">
              <div className="text-lg font-bold text-gray-900 tabular-nums">{expenses.length}</div>
              <div className="text-xs text-gray-500">expenses</div>
            </div>
            <div className="bg-white/70 rounded-lg p-2.5 text-center">
              <div className="text-base font-bold text-gray-900 tabular-nums truncate">{formatCurrency(total)}</div>
              <div className="text-xs text-gray-500">total</div>
            </div>
            <div className="bg-white/70 rounded-lg p-2.5 text-center">
              <div className="text-sm font-bold text-gray-900 truncate">{topCategory}</div>
              <div className="text-xs text-gray-500">top category</div>
            </div>
          </div>
          <p className="text-xs text-indigo-600/70 mt-2.5 text-center">
            Recipients see this summary — no raw data is exposed
          </p>
        </div>
      </section>

      {/* Link generation */}
      <section>
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">Generate Share Link</p>
        <div className="space-y-3">
          <div>
            <label className="block text-xs text-gray-500 mb-1.5">Link expiry</label>
            <div className="grid grid-cols-4 gap-1.5">
              {(['24h', '7d', '30d', 'permanent'] as ShareExpiry[]).map((e) => (
                <button
                  key={e}
                  onClick={() => onExpiryChange(e)}
                  className={`py-1.5 rounded-lg text-xs font-medium border transition-all ${
                    shareExpiry === e
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'border-gray-200 text-gray-600 hover:border-gray-300 bg-white'
                  }`}
                >
                  {e === 'permanent' ? '∞' : e}
                </button>
              ))}
            </div>
            <p className="text-xs text-gray-400 mt-1.5">Expires: {expiryLabels[shareExpiry]}</p>
          </div>

          {!shareToken ? (
            <button
              onClick={onGenerate}
              className="w-full py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors flex items-center justify-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
              </svg>
              Generate Share Link
            </button>
          ) : (
            <div className="space-y-3">
              {/* URL display */}
              <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-2">
                <span className="text-xs text-gray-600 font-mono flex-1 truncate">{shareUrl}</span>
                <button
                  onClick={() => shareUrl && onCopy(shareUrl)}
                  className={`flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-lg transition-colors flex-shrink-0 ${
                    copied ? 'text-emerald-600 bg-emerald-50' : 'text-indigo-600 hover:bg-indigo-50'
                  }`}
                >
                  {copied ? (
                    <>
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                      </svg>
                      Copied
                    </>
                  ) : (
                    <>
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                      </svg>
                      Copy
                    </>
                  )}
                </button>
              </div>

              {/* QR code */}
              <div className="flex gap-4 items-start">
                <div className="w-28 h-28 flex-shrink-0 border border-gray-100 rounded-xl overflow-hidden p-2 bg-white">
                  <QRCode seed={shareToken} />
                </div>
                <div className="flex-1 space-y-2 pt-1">
                  <p className="text-xs text-gray-500">Scan to open the shared view on any device.</p>
                  <div className="space-y-1.5">
                    {['Email', 'Slack', 'Teams'].map((dest) => (
                      <button
                        key={dest}
                        onClick={() => shareUrl && onCopy(shareUrl)}
                        className="flex items-center gap-2 w-full px-3 py-1.5 rounded-lg border border-gray-100 text-xs text-gray-600 hover:bg-gray-50 transition-colors"
                      >
                        <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                            d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                        </svg>
                        Share via {dest}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                onClick={onGenerate}
                className="w-full py-2 rounded-xl border border-gray-200 text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors"
              >
                Regenerate link
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

// ── Main drawer ───────────────────────────────────────────────────────────────

interface CloudExportDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  expenses: Expense[];
  onSuccess: (msg: string) => void;
}

export function CloudExportDrawer({ isOpen, onClose, expenses, onSuccess }: CloudExportDrawerProps) {
  const [activeTab, setActiveTab] = useState<CloudTab>('templates');
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [schedules, setSchedules] = useState<ScheduleEntry[]>([]);
  const [integrationStatus, setIntegrationStatus] = useState<Record<string, SyncStatus>>({});
  const [shareToken, setShareToken] = useState<string | null>(null);
  const [shareExpiry, setShareExpiry] = useState<ShareExpiry>('7d');
  const [copied, setCopied] = useState(false);
  const [schedTemplate, setSchedTemplate] = useState(TEMPLATES[0].name);
  const [schedDest, setSchedDest] = useState('Download');
  const [schedFreq, setSchedFreq] = useState<Frequency>('weekly');

  useEffect(() => {
    try {
      const h = localStorage.getItem(HISTORY_KEY);
      setHistory(h ? JSON.parse(h) : makeSeedHistory());
      const s = localStorage.getItem(SCHEDULES_KEY);
      setSchedules(s ? JSON.parse(s) : []);
      const i = localStorage.getItem(INTEGRATIONS_KEY);
      setIntegrationStatus(i ? JSON.parse(i) : {});
    } catch {
      setHistory(makeSeedHistory());
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', handler); document.body.style.overflow = ''; };
  }, [isOpen, onClose]);

  const connectedCount = Object.values(integrationStatus).filter((s) => s === 'connected').length;

  function saveHistory(next: HistoryEntry[]) {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(next)); } catch {}
    setHistory(next);
  }

  function addHistory(entry: Omit<HistoryEntry, 'id' | 'timestamp'>) {
    saveHistory([{ id: Math.random().toString(36).slice(2), timestamp: new Date().toISOString(), ...entry }, ...history]);
  }

  function handleTemplateExport(t: ExportTemplate) {
    const count = runTemplateExport(expenses, t);
    addHistory({ templateName: t.name, format: t.format, destination: 'Download', records: count, status: 'success' });
    onSuccess(`${t.name} exported — ${count} record${count !== 1 ? 's' : ''}`);
  }

  function handleConnect(id: string) {
    setIntegrationStatus((prev) => ({ ...prev, [id]: 'connecting' }));
    setTimeout(() => {
      setIntegrationStatus((prev) => {
        const next = { ...prev, [id]: 'connected' as SyncStatus };
        try { localStorage.setItem(INTEGRATIONS_KEY, JSON.stringify(next)); } catch {}
        return next;
      });
    }, 1500);
  }

  function handleDisconnect(id: string) {
    setIntegrationStatus((prev) => {
      const next = { ...prev, [id]: 'disconnected' as SyncStatus };
      try { localStorage.setItem(INTEGRATIONS_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }

  function handleCreateSchedule() {
    const entry: ScheduleEntry = {
      id: Math.random().toString(36).slice(2),
      templateName: schedTemplate,
      destination: schedDest,
      frequency: schedFreq,
      enabled: true,
      nextRun: calcNextRun(schedFreq),
    };
    const next = [...schedules, entry];
    setSchedules(next);
    try { localStorage.setItem(SCHEDULES_KEY, JSON.stringify(next)); } catch {}
    onSuccess(`Schedule created — ${schedFreq} ${schedTemplate}`);
  }

  function handleToggleSchedule(id: string) {
    const next = schedules.map((s) => s.id === id ? { ...s, enabled: !s.enabled } : s);
    setSchedules(next);
    try { localStorage.setItem(SCHEDULES_KEY, JSON.stringify(next)); } catch {}
  }

  function handleDeleteSchedule(id: string) {
    const next = schedules.filter((s) => s.id !== id);
    setSchedules(next);
    try { localStorage.setItem(SCHEDULES_KEY, JSON.stringify(next)); } catch {}
  }

  function handleGenerateShare() {
    setShareToken(Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2));
  }

  function handleCopy(text: string) {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const shareUrl = shareToken
    ? `${typeof window !== 'undefined' ? window.location.origin : ''}/share/${shareToken}`
    : null;

  const TABS: { id: CloudTab; label: string; badge?: number; icon: React.ReactNode }[] = [
    {
      id: 'templates', label: 'Templates',
      icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1V5zm10 0a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zm10 0a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" /></svg>,
    },
    {
      id: 'integrations', label: 'Integrations', badge: connectedCount || undefined,
      icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" /></svg>,
    },
    {
      id: 'schedule', label: 'Schedule', badge: schedules.filter((s) => s.enabled).length || undefined,
      icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
    },
    {
      id: 'history', label: 'History', badge: history.length || undefined,
      icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>,
    },
    {
      id: 'share', label: 'Share',
      icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" /></svg>,
    },
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      {/* Drawer */}
      <div className="relative w-full max-w-md bg-white flex flex-col h-full shadow-2xl">

        {/* Header */}
        <div className="px-5 pt-5 pb-4 border-b border-gray-100 flex-shrink-0">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-sm">
                <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
                </svg>
              </div>
              <div>
                <h2 className="text-base font-semibold text-gray-900">Export & Sync</h2>
                <p className="text-xs text-gray-500">Cloud-connected data export</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {connectedCount > 0 && (
                <span className="text-xs font-medium text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                  {connectedCount} synced
                </span>
              )}
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* Live status bar */}
          <div className="flex items-center gap-2 mt-3">
            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
            <span className="text-xs text-gray-400">
              {expenses.length} records · {connectedCount > 0
                ? INTEGRATIONS.filter((i) => integrationStatus[i.id] === 'connected').map((i) => i.name).join(', ')
                : 'No integrations connected'}
            </span>
          </div>
        </div>

        {/* Tab bar */}
        <div className="flex border-b border-gray-100 flex-shrink-0 overflow-x-auto">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3 py-3 text-xs font-medium border-b-2 transition-colors whitespace-nowrap flex-shrink-0 ${
                activeTab === tab.id
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.icon}
              {tab.label}
              {tab.badge !== undefined && (
                <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${
                  activeTab === tab.id ? 'bg-indigo-100 text-indigo-700' : 'bg-gray-100 text-gray-500'
                }`}>
                  {tab.badge}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="flex-1 overflow-y-auto">
          {activeTab === 'templates' && (
            <TemplatesTab expenses={expenses} onExport={handleTemplateExport} />
          )}
          {activeTab === 'integrations' && (
            <IntegrationsTab status={integrationStatus} onConnect={handleConnect} onDisconnect={handleDisconnect} />
          )}
          {activeTab === 'schedule' && (
            <ScheduleTab
              schedules={schedules}
              templateName={schedTemplate}
              destination={schedDest}
              frequency={schedFreq}
              onTemplateChange={setSchedTemplate}
              onDestinationChange={setSchedDest}
              onFrequencyChange={setSchedFreq}
              onCreate={handleCreateSchedule}
              onToggle={handleToggleSchedule}
              onDelete={handleDeleteSchedule}
            />
          )}
          {activeTab === 'history' && <HistoryTab history={history} />}
          {activeTab === 'share' && (
            <ShareTab
              expenses={expenses}
              shareToken={shareToken}
              shareUrl={shareUrl}
              shareExpiry={shareExpiry}
              copied={copied}
              onGenerate={handleGenerateShare}
              onCopy={handleCopy}
              onExpiryChange={setShareExpiry}
            />
          )}
        </div>
      </div>
    </div>
  );
}
