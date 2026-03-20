import { format, startOfMonth, endOfMonth, parseISO, isWithinInterval } from 'date-fns';
import { Expense, Category, CategorySummary, DashboardStats, ExpenseFilters } from '../types';
import { CATEGORIES, CATEGORY_COLORS } from './constants';

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(dateStr: string): string {
  return format(parseISO(dateStr), 'MMM d, yyyy');
}

export function formatDateInput(dateStr: string): string {
  return dateStr; // already YYYY-MM-DD
}

export function getTodayISO(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function getMonthRange(date: Date = new Date()) {
  return {
    start: startOfMonth(date),
    end: endOfMonth(date),
  };
}

export function filterExpenses(expenses: Expense[], filters: ExpenseFilters): Expense[] {
  return expenses.filter((expense) => {
    // Search filter
    if (
      filters.search &&
      !expense.description.toLowerCase().includes(filters.search.toLowerCase()) &&
      !expense.category.toLowerCase().includes(filters.search.toLowerCase())
    ) {
      return false;
    }

    // Category filter
    if (filters.category !== 'All' && expense.category !== filters.category) {
      return false;
    }

    // Date range filter
    if (filters.dateFrom && expense.date < filters.dateFrom) return false;
    if (filters.dateTo && expense.date > filters.dateTo) return false;

    return true;
  });
}

export function computeDashboardStats(expenses: Expense[]): DashboardStats {
  const now = new Date();
  const thisMonth = getMonthRange(now);
  const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonth = getMonthRange(lastMonthDate);

  const totalAllTime = expenses.reduce((sum, e) => sum + e.amount, 0);

  const thisMonthExpenses = expenses.filter((e) => {
    const d = parseISO(e.date);
    return isWithinInterval(d, { start: thisMonth.start, end: thisMonth.end });
  });

  const lastMonthExpenses = expenses.filter((e) => {
    const d = parseISO(e.date);
    return isWithinInterval(d, { start: lastMonth.start, end: lastMonth.end });
  });

  const totalThisMonth = thisMonthExpenses.reduce((sum, e) => sum + e.amount, 0);
  const totalLastMonth = lastMonthExpenses.reduce((sum, e) => sum + e.amount, 0);
  const monthlyChange =
    totalLastMonth === 0 ? 0 : ((totalThisMonth - totalLastMonth) / totalLastMonth) * 100;

  const categoryMap: Record<string, { total: number; count: number }> = {};
  CATEGORIES.forEach((cat) => {
    categoryMap[cat] = { total: 0, count: 0 };
  });

  expenses.forEach((e) => {
    categoryMap[e.category].total += e.amount;
    categoryMap[e.category].count += 1;
  });

  const categoryBreakdown: CategorySummary[] = CATEGORIES.map((cat) => ({
    category: cat as Category,
    total: categoryMap[cat].total,
    count: categoryMap[cat].count,
    percentage: totalAllTime > 0 ? (categoryMap[cat].total / totalAllTime) * 100 : 0,
  })).sort((a, b) => b.total - a.total);

  return {
    totalAllTime,
    totalThisMonth,
    totalLastMonth,
    monthlyChange,
    categoryBreakdown,
    expenseCount: expenses.length,
    avgExpense: expenses.length > 0 ? totalAllTime / expenses.length : 0,
  };
}

export function exportToCSV(expenses: Expense[]): void {
  const headers = ['Date', 'Description', 'Category', 'Amount'];
  const rows = expenses.map((e) => [
    e.date,
    `"${e.description.replace(/"/g, '""')}"`,
    e.category,
    e.amount.toFixed(2),
  ]);

  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `expenses-${format(new Date(), 'yyyy-MM-dd')}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function getCategoryColor(category: Category): string {
  return CATEGORY_COLORS[category] ?? '#6b7280';
}
