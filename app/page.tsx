'use client';

import { useState, useMemo } from 'react';
import { Expense, ExpenseFilters } from './types';
import { useExpenses, ExpenseFormData } from './hooks/useExpenses';
import { computeDashboardStats, filterExpenses, exportToCSV, formatCurrency } from './lib/utils';
import { Modal } from './components/ui/Modal';
import { CloudExportDrawer } from './components/cloud-export/CloudExportDrawer';
import { ToastContainer, ToastType } from './components/ui/Toast';
import { ExpenseForm } from './components/expenses/ExpenseForm';
import { ExpenseCard } from './components/expenses/ExpenseCard';
import { ExpenseFiltersPanel } from './components/expenses/ExpenseFilters';
import { StatCard } from './components/dashboard/StatCard';
import { CategoryPieChart, MonthlyBarChart } from './components/dashboard/Charts';
import { CategoryBreakdown } from './components/dashboard/CategoryBreakdown';

type Tab = 'dashboard' | 'expenses';

interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

let toastCounter = 0;

export default function HomePage() {
  const { expenses, isLoaded, addExpense, updateExpense, deleteExpense } = useExpenses();

  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isCloudExportOpen, setIsCloudExportOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [filters, setFilters] = useState<ExpenseFilters>({
    search: '',
    category: 'All',
    dateFrom: '',
    dateTo: '',
  });

  const stats = useMemo(() => computeDashboardStats(expenses), [expenses]);
  const filteredExpenses = useMemo(() => filterExpenses(expenses, filters), [expenses, filters]);

  function showToast(message: string, type: ToastType = 'success') {
    const id = String(++toastCounter);
    setToasts((prev) => [...prev, { id, message, type }]);
  }

  function dismissToast(id: string) {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }

  function handleAddSubmit(data: ExpenseFormData) {
    addExpense(data);
    setIsFormOpen(false);
    showToast('Expense added successfully!');
  }

  function handleEditSubmit(data: ExpenseFormData) {
    if (!editingExpense) return;
    updateExpense(editingExpense.id, data);
    setEditingExpense(null);
    showToast('Expense updated successfully!');
  }

  function handleDelete(id: string) {
    deleteExpense(id);
    setDeleteConfirmId(null);
    showToast('Expense deleted.', 'info');
  }

  function handleExport() {
    exportToCSV(filteredExpenses);
    showToast(`Exported ${filteredExpenses.length} expense${filteredExpenses.length !== 1 ? 's' : ''} to CSV`);
  }

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-100 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <span className="text-lg font-bold text-gray-900">Expense Tracker</span>
            </div>

            {/* Tabs (desktop) */}
            <nav className="hidden sm:flex items-center gap-1 bg-gray-100 p-1 rounded-xl">
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  activeTab === 'dashboard'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                Dashboard
              </button>
              <button
                onClick={() => setActiveTab('expenses')}
                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                  activeTab === 'expenses'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                Expenses
                {expenses.length > 0 && (
                  <span className="ml-1.5 text-xs bg-indigo-100 text-indigo-600 px-1.5 py-0.5 rounded-full">
                    {expenses.length}
                  </span>
                )}
              </button>
            </nav>

            {/* Header actions */}
            <div className="flex items-center gap-2">
              {expenses.length > 0 && (
                <button
                  onClick={() => setIsCloudExportOpen(true)}
                  className="flex items-center gap-2 px-3 py-2 border border-gray-200 text-gray-600 text-sm font-medium rounded-xl hover:bg-gray-50 transition-colors"
                  title="Export & Sync"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
                  </svg>
                  <span className="hidden sm:inline">Export & Sync</span>
                </button>
              )}
              <button
                onClick={() => setIsFormOpen(true)}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded-xl hover:bg-indigo-700 transition-colors shadow-sm"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                <span className="hidden sm:inline">Add Expense</span>
                <span className="sm:hidden">Add</span>
              </button>
            </div>
          </div>

          {/* Mobile tabs */}
          <div className="flex sm:hidden border-t border-gray-100 -mx-4 px-4">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex-1 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'dashboard'
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-gray-500'
              }`}
            >
              Dashboard
            </button>
            <button
              onClick={() => setActiveTab('expenses')}
              className={`flex-1 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'expenses'
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-gray-500'
              }`}
            >
              Expenses {expenses.length > 0 && `(${expenses.length})`}
            </button>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {activeTab === 'dashboard' && (
          <DashboardTab stats={stats} expenses={expenses} onAddExpense={() => setIsFormOpen(true)} />
        )}
        {activeTab === 'expenses' && (
          <ExpensesTab
            expenses={filteredExpenses}
            allExpenses={expenses}
            filters={filters}
            onFiltersChange={setFilters}
            onEdit={setEditingExpense}
            onDelete={setDeleteConfirmId}
            onExport={handleExport}
            onAddExpense={() => setIsFormOpen(true)}
          />
        )}
      </main>

      {/* Add expense modal */}
      <Modal isOpen={isFormOpen} onClose={() => setIsFormOpen(false)} title="Add Expense">
        <ExpenseForm onSubmit={handleAddSubmit} onCancel={() => setIsFormOpen(false)} />
      </Modal>

      {/* Edit expense modal */}
      <Modal
        isOpen={!!editingExpense}
        onClose={() => setEditingExpense(null)}
        title="Edit Expense"
      >
        <ExpenseForm
          onSubmit={handleEditSubmit}
          onCancel={() => setEditingExpense(null)}
          initialData={editingExpense ?? undefined}
        />
      </Modal>

      {/* Delete confirmation modal */}
      <Modal
        isOpen={!!deleteConfirmId}
        onClose={() => setDeleteConfirmId(null)}
        title="Delete Expense"
      >
        <div className="text-center space-y-4">
          <div className="w-12 h-12 bg-red-50 rounded-full flex items-center justify-center mx-auto">
            <svg className="w-6 h-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </div>
          <p className="text-gray-600 text-sm">Are you sure you want to delete this expense? This action cannot be undone.</p>
          <div className="flex gap-3">
            <button
              onClick={() => setDeleteConfirmId(null)}
              className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={() => deleteConfirmId && handleDelete(deleteConfirmId)}
              className="flex-1 px-4 py-2.5 rounded-xl bg-red-600 text-white text-sm font-medium hover:bg-red-700 transition-colors"
            >
              Delete
            </button>
          </div>
        </div>
      </Modal>

      {/* Toasts */}
      <ToastContainer
        toasts={toasts.map((t) => ({ ...t, onDismiss: () => dismissToast(t.id) }))}
      />

      {/* Cloud export drawer */}
      <CloudExportDrawer
        isOpen={isCloudExportOpen}
        onClose={() => setIsCloudExportOpen(false)}
        expenses={expenses}
        onSuccess={(msg) => showToast(msg)}
      />
    </div>
  );
}

// ── Dashboard Tab ────────────────────────────────────────────────────────────

interface DashboardTabProps {
  stats: ReturnType<typeof computeDashboardStats>;
  expenses: Expense[];
  onAddExpense: () => void;
}

function DashboardTab({ stats, expenses, onAddExpense }: DashboardTabProps) {
  if (expenses.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <div className="w-16 h-16 bg-indigo-100 rounded-2xl flex items-center justify-center mb-4">
          <svg className="w-8 h-8 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">No expenses yet</h2>
        <p className="text-gray-500 text-sm mb-6 max-w-sm">
          Start tracking your spending by adding your first expense.
        </p>
        <button
          onClick={onAddExpense}
          className="px-6 py-3 bg-indigo-600 text-white text-sm font-medium rounded-xl hover:bg-indigo-700 transition-colors"
        >
          Add your first expense
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Spending"
          value={stats.totalAllTime}
          subtitle={`${stats.expenseCount} expenses`}
          icon={
            <svg className="w-5 h-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
          color="bg-indigo-50"
        />
        <StatCard
          title="This Month"
          value={stats.totalThisMonth}
          trend={stats.monthlyChange !== 0 ? stats.monthlyChange : undefined}
          icon={
            <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          }
          color="bg-emerald-50"
        />
        <StatCard
          title="Last Month"
          value={stats.totalLastMonth}
          icon={
            <svg className="w-5 h-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
          color="bg-amber-50"
        />
        <StatCard
          title="Avg per Expense"
          value={stats.avgExpense}
          icon={
            <svg className="w-5 h-5 text-rose-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          }
          color="bg-rose-50"
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
          <h3 className="text-base font-semibold text-gray-900 mb-4">Monthly Spending</h3>
          <MonthlyBarChart expenses={expenses} />
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
          <h3 className="text-base font-semibold text-gray-900 mb-4">By Category</h3>
          <CategoryPieChart data={stats.categoryBreakdown} />
        </div>
      </div>

      {/* Category breakdown */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
        <h3 className="text-base font-semibold text-gray-900 mb-4">Category Breakdown</h3>
        <CategoryBreakdown data={stats.categoryBreakdown} />
      </div>
    </div>
  );
}

// ── Expenses Tab ─────────────────────────────────────────────────────────────

interface ExpensesTabProps {
  expenses: Expense[];
  allExpenses: Expense[];
  filters: ExpenseFilters;
  onFiltersChange: (f: ExpenseFilters) => void;
  onEdit: (e: Expense) => void;
  onDelete: (id: string) => void;
  onExport: () => void;
  onAddExpense: () => void;
}

function ExpensesTab({
  expenses,
  allExpenses,
  filters,
  onFiltersChange,
  onEdit,
  onDelete,
  onExport,
  onAddExpense,
}: ExpensesTabProps) {
  return (
    <div className="space-y-4">
      <ExpenseFiltersPanel
        filters={filters}
        onChange={onFiltersChange}
        onExport={onExport}
        resultCount={expenses.length}
      />

      {allExpenses.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center bg-white rounded-2xl border border-gray-100">
          <div className="w-14 h-14 bg-gray-100 rounded-2xl flex items-center justify-center mb-4">
            <svg className="w-7 h-7 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <p className="text-gray-500 text-sm mb-4">No expenses recorded yet.</p>
          <button
            onClick={onAddExpense}
            className="px-5 py-2.5 bg-indigo-600 text-white text-sm font-medium rounded-xl hover:bg-indigo-700 transition-colors"
          >
            Add your first expense
          </button>
        </div>
      ) : expenses.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center bg-white rounded-2xl border border-gray-100">
          <svg className="w-10 h-10 text-gray-300 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <p className="text-gray-500 text-sm">No expenses match your filters.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {expenses.map((expense) => (
            <ExpenseCard
              key={expense.id}
              expense={expense}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}
