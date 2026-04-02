'use client';

import { useState, useMemo, useEffect } from 'react';
import { format } from 'date-fns';
import { Expense, Category } from '../../types';
import { CATEGORIES } from '../../lib/constants';
import { formatCurrency } from '../../lib/utils';

type ExportFormat = 'csv' | 'json' | 'pdf';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  expenses: Expense[];
  onSuccess: (message: string) => void;
}

const PREVIEW_LIMIT = 8;

// ── Download helpers ─────────────────────────────────────────────────────────

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function doExportCSV(expenses: Expense[], filename: string) {
  const headers = ['Date', 'Category', 'Amount', 'Description'];
  const rows = expenses.map((e) => [
    e.date,
    e.category,
    e.amount.toFixed(2),
    `"${e.description.replace(/"/g, '""')}"`,
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `${filename}.csv`);
}

function doExportJSON(expenses: Expense[], filename: string) {
  const payload = {
    exported_at: new Date().toISOString(),
    count: expenses.length,
    expenses: expenses.map(({ id: _id, createdAt: _c, updatedAt: _u, ...rest }) => rest),
  };
  triggerDownload(
    new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
    `${filename}.json`,
  );
}

function doExportPDF(expenses: Expense[], filename: string) {
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const rows = expenses
    .map(
      (e) => `<tr>
        <td>${e.date}</td>
        <td>${e.category}</td>
        <td class="num">$${e.amount.toFixed(2)}</td>
        <td>${e.description.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</td>
      </tr>`,
    )
    .join('');

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"/>
<title>${filename}</title><style>
  body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:12px;color:#111827;margin:40px}
  h1{font-size:20px;font-weight:700;margin:0 0 4px}
  .sub{color:#6b7280;font-size:11px;margin-bottom:28px}
  table{width:100%;border-collapse:collapse}
  th{background:#f9fafb;text-align:left;padding:9px 12px;border-bottom:2px solid #e5e7eb;font-weight:600;font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#6b7280}
  td{padding:8px 12px;border-bottom:1px solid #f3f4f6;vertical-align:top}
  .num{text-align:right;font-variant-numeric:tabular-nums}
  .foot td{border-top:2px solid #374151;font-weight:700;background:#f9fafb;padding-top:10px}
  @media print{body{margin:20px}button{display:none}}
</style></head><body>
<h1>Expense Report</h1>
<div class="sub">
  Generated ${format(new Date(), 'MMMM d, yyyy')}
  &nbsp;&bull;&nbsp;${expenses.length} record${expenses.length !== 1 ? 's' : ''}
  &nbsp;&bull;&nbsp;Total: $${total.toFixed(2)}
</div>
<table>
  <thead><tr>
    <th>Date</th><th>Category</th><th style="text-align:right">Amount</th><th>Description</th>
  </tr></thead>
  <tbody>
    ${rows}
    <tr class="foot">
      <td colspan="2">Total</td>
      <td class="num">$${total.toFixed(2)}</td>
      <td></td>
    </tr>
  </tbody>
</table>
<script>window.addEventListener('load', function() { window.print(); });</script>
</body></html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  window.open(url, '_blank');
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

// ── Format option cards ───────────────────────────────────────────────────────

const FORMAT_OPTIONS: { value: ExportFormat; label: string; desc: string; icon: React.ReactNode }[] = [
  {
    value: 'csv',
    label: 'CSV Spreadsheet',
    desc: 'Excel, Google Sheets',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
          d="M3 10h18M3 14h18M10 3v18M14 3v18M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z" />
      </svg>
    ),
  },
  {
    value: 'json',
    label: 'JSON Data',
    desc: 'APIs, developers',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
          d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
      </svg>
    ),
  },
  {
    value: 'pdf',
    label: 'PDF Report',
    desc: 'Print, share',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
          d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9 13h6M9 17h4" />
      </svg>
    ),
  },
];

// ── Main component ────────────────────────────────────────────────────────────

export function ExportModal({ isOpen, onClose, expenses, onSuccess }: ExportModalProps) {
  const defaultFilename = `expenses-${format(new Date(), 'yyyy-MM-dd')}`;

  const [exportFormat, setExportFormat] = useState<ExportFormat>('csv');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<Set<Category>>(new Set(CATEGORIES));
  const [filename, setFilename] = useState(defaultFilename);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setExportFormat('csv');
      setDateFrom('');
      setDateTo('');
      setSelectedCategories(new Set(CATEGORIES));
      setFilename(defaultFilename);
      setIsExporting(false);
    }
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  const filtered = useMemo(() =>
    expenses.filter((e) => {
      if (!selectedCategories.has(e.category)) return false;
      if (dateFrom && e.date < dateFrom) return false;
      if (dateTo && e.date > dateTo) return false;
      return true;
    }),
    [expenses, selectedCategories, dateFrom, dateTo],
  );

  const total = useMemo(() => filtered.reduce((s, e) => s + e.amount, 0), [filtered]);
  const preview = filtered.slice(0, PREVIEW_LIMIT);
  const allSelected = selectedCategories.size === CATEGORIES.length;
  const noneSelected = selectedCategories.size === 0;

  function toggleCategory(cat: Category) {
    setSelectedCategories((prev) => {
      const next = new Set(prev);
      next.has(cat) ? next.delete(cat) : next.add(cat);
      return next;
    });
  }

  function toggleAll() {
    setSelectedCategories(allSelected ? new Set() : new Set(CATEGORIES));
  }

  async function handleExport() {
    if (filtered.length === 0) return;
    setIsExporting(true);
    await new Promise((r) => setTimeout(r, 80)); // let React render the loading state
    const name = filename.trim() || defaultFilename;
    try {
      if (exportFormat === 'csv') doExportCSV(filtered, name);
      else if (exportFormat === 'json') doExportJSON(filtered, name);
      else doExportPDF(filtered, name);
      onSuccess(
        `Exported ${filtered.length} record${filtered.length !== 1 ? 's' : ''} as ${exportFormat.toUpperCase()}`,
      );
      onClose();
    } finally {
      setIsExporting(false);
    }
  }

  if (!isOpen) return null;

  const extLabel = exportFormat === 'csv' ? '.csv' : exportFormat === 'json' ? '.json' : '.pdf';
  const effectiveName = filename.trim() || defaultFilename;
  const canExport = filtered.length > 0 && !isExporting;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      {/* Dialog */}
      <div className="relative z-10 w-full max-w-4xl bg-white rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">

        {/* ── Header ── */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 flex-shrink-0">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Export Expenses</h2>
            <p className="text-xs text-gray-500 mt-0.5">Configure your export options then preview before downloading</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* ── Body ── */}
        <div className="flex flex-col lg:flex-row overflow-hidden flex-1 min-h-0">

          {/* Left: Controls */}
          <div className="w-full lg:w-72 xl:w-80 flex-shrink-0 border-b lg:border-b-0 lg:border-r border-gray-100 overflow-y-auto p-5 space-y-5">

            {/* Format selector */}
            <section>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2.5">Format</p>
              <div className="space-y-2">
                {FORMAT_OPTIONS.map(({ value, label, desc, icon }) => (
                  <button
                    key={value}
                    onClick={() => setExportFormat(value)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl border text-left transition-all ${
                      exportFormat === value
                        ? 'border-indigo-400 bg-indigo-50 ring-1 ring-indigo-300'
                        : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors ${
                      exportFormat === value ? 'bg-indigo-100 text-indigo-600' : 'bg-gray-100 text-gray-500'
                    }`}>
                      {icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-gray-900">{label}</div>
                      <div className="text-xs text-gray-500">{desc}</div>
                    </div>
                    {exportFormat === value && (
                      <svg className="w-4 h-4 text-indigo-600 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                    )}
                  </button>
                ))}
              </div>
            </section>

            {/* Date range */}
            <section>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2.5">Date Range</p>
              <div className="space-y-2">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">From</label>
                  <input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">To</label>
                  <input
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-100 focus:border-indigo-400 transition-colors"
                  />
                </div>
                {(dateFrom || dateTo) && (
                  <button
                    onClick={() => { setDateFrom(''); setDateTo(''); }}
                    className="text-xs text-indigo-600 hover:text-indigo-700 font-medium"
                  >
                    Clear dates
                  </button>
                )}
              </div>
            </section>

            {/* Category filter */}
            <section>
              <div className="flex items-center justify-between mb-2.5">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Categories</p>
                <button
                  onClick={toggleAll}
                  className="text-xs text-indigo-600 hover:text-indigo-700 font-medium"
                >
                  {allSelected ? 'Deselect all' : 'Select all'}
                </button>
              </div>
              <div className="space-y-1.5">
                {CATEGORIES.map((cat) => (
                  <label key={cat} className="flex items-center gap-2.5 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={selectedCategories.has(cat)}
                      onChange={() => toggleCategory(cat)}
                      className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                    <span className="text-sm text-gray-700 group-hover:text-gray-900 select-none">{cat}</span>
                  </label>
                ))}
              </div>
              {noneSelected && (
                <p className="text-xs text-red-500 mt-2 font-medium">Select at least one category</p>
              )}
            </section>

            {/* Filename */}
            <section>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2.5">Filename</p>
              <div className="flex items-center border border-gray-200 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-indigo-100 focus-within:border-indigo-400 transition-all">
                <input
                  type="text"
                  value={filename}
                  onChange={(e) => setFilename(e.target.value)}
                  placeholder={defaultFilename}
                  className="flex-1 px-3 py-2 text-sm focus:outline-none min-w-0 bg-white"
                />
                <span className="px-3 py-2 text-sm text-gray-400 bg-gray-50 border-l border-gray-200 flex-shrink-0 font-mono">
                  {extLabel}
                </span>
              </div>
            </section>
          </div>

          {/* Right: Preview */}
          <div className="flex-1 flex flex-col overflow-hidden p-5 min-h-0">

            {/* Summary stats */}
            <div className="grid grid-cols-3 gap-3 mb-4 flex-shrink-0">
              <div className="bg-gray-50 rounded-xl p-3 text-center">
                <div className={`text-2xl font-bold tabular-nums ${filtered.length === 0 ? 'text-red-500' : 'text-gray-900'}`}>
                  {filtered.length}
                </div>
                <div className="text-xs text-gray-500 mt-0.5">records</div>
              </div>
              <div className="bg-gray-50 rounded-xl p-3 text-center">
                <div className="text-xl font-bold text-gray-900 tabular-nums truncate">{formatCurrency(total)}</div>
                <div className="text-xs text-gray-500 mt-0.5">total</div>
              </div>
              <div className="bg-gray-50 rounded-xl p-3 text-center">
                <div className="text-sm font-bold text-gray-900 uppercase">{exportFormat}</div>
                <div className="text-xs text-gray-500 mt-0.5">format</div>
              </div>
            </div>

            {/* Preview table */}
            <div className="flex items-center justify-between mb-2 flex-shrink-0">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Data Preview</span>
              {filtered.length > PREVIEW_LIMIT && (
                <span className="text-xs text-gray-400">
                  Showing {PREVIEW_LIMIT} of {filtered.length} records
                </span>
              )}
            </div>

            <div className="flex-1 overflow-y-auto rounded-xl border border-gray-100 min-h-0">
              {filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full py-12 text-center">
                  <svg className="w-10 h-10 text-gray-200 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <p className="text-sm text-gray-400">No records match your filters</p>
                  <p className="text-xs text-gray-400 mt-1">Adjust the date range or select more categories</p>
                </div>
              ) : (
                <table className="w-full text-sm">
                  <thead className="sticky top-0 z-10">
                    <tr className="bg-gray-50 border-b border-gray-100">
                      <th className="text-left px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">Date</th>
                      <th className="text-left px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Category</th>
                      <th className="text-right px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">Amount</th>
                      <th className="text-left px-3 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.map((e, i) => (
                      <tr
                        key={e.id}
                        className={`border-b border-gray-50 last:border-0 ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50/40'}`}
                      >
                        <td className="px-3 py-2 text-gray-600 tabular-nums whitespace-nowrap font-mono text-xs">{e.date}</td>
                        <td className="px-3 py-2">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                            {e.category}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right font-semibold tabular-nums text-gray-900 whitespace-nowrap">
                          {formatCurrency(e.amount)}
                        </td>
                        <td className="px-3 py-2 text-gray-600 max-w-[180px] truncate">{e.description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {filtered.length > PREVIEW_LIMIT && (
              <p className="text-xs text-gray-400 mt-2 flex-shrink-0 text-center">
                + {filtered.length - PREVIEW_LIMIT} more record{filtered.length - PREVIEW_LIMIT !== 1 ? 's' : ''} not shown in preview
              </p>
            )}
          </div>
        </div>

        {/* ── Footer ── */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 flex-shrink-0 bg-gray-50/60 rounded-b-2xl">
          <p className="text-xs text-gray-500 truncate mr-4">
            {filtered.length > 0 ? (
              <>
                <span className="font-medium text-gray-700">{filtered.length}</span> record{filtered.length !== 1 ? 's' : ''} will be saved as{' '}
                <span className="font-medium text-gray-700 font-mono">{effectiveName}{extLabel}</span>
              </>
            ) : (
              <span className="text-red-500 font-medium">No records to export — adjust your filters</span>
            )}
          </p>
          <div className="flex items-center gap-3 flex-shrink-0">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleExport}
              disabled={!canExport}
              className="flex items-center gap-2 px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
            >
              {isExporting ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Exporting…
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Export {exportFormat.toUpperCase()}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
