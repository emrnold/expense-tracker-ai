'use client';

import { Expense } from '../../types';
import { formatCurrency, formatDate } from '../../lib/utils';
import { CategoryBadge } from '../ui/Badge';

interface ExpenseCardProps {
  expense: Expense;
  onEdit: (expense: Expense) => void;
  onDelete: (id: string) => void;
}

export function ExpenseCard({ expense, onEdit, onDelete }: ExpenseCardProps) {
  return (
    <div className="group flex items-center gap-4 px-5 py-4 bg-white rounded-xl border border-gray-100 hover:border-indigo-100 hover:shadow-sm transition-all">
      {/* Date column */}
      <div className="w-20 shrink-0 text-center">
        <p className="text-xs text-gray-400 font-medium uppercase tracking-wide">
          {new Date(expense.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short' })}
        </p>
        <p className="text-2xl font-bold text-gray-800 leading-tight">
          {new Date(expense.date + 'T00:00:00').getDate()}
        </p>
        <p className="text-xs text-gray-400">
          {new Date(expense.date + 'T00:00:00').getFullYear()}
        </p>
      </div>

      {/* Divider */}
      <div className="w-px h-10 bg-gray-100 shrink-0" />

      {/* Description + category */}
      <div className="flex-1 min-w-0">
        <p className="font-medium text-gray-900 truncate">{expense.description}</p>
        <div className="mt-1">
          <CategoryBadge category={expense.category} size="sm" />
        </div>
      </div>

      {/* Amount */}
      <div className="text-right shrink-0">
        <p className="text-lg font-semibold text-gray-900">{formatCurrency(expense.amount)}</p>
      </div>

      {/* Actions - visible on hover */}
      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
        <button
          onClick={() => onEdit(expense)}
          className="p-1.5 rounded-lg text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
          title="Edit expense"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
          </svg>
        </button>
        <button
          onClick={() => onDelete(expense.id)}
          className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
          title="Delete expense"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
      </div>
    </div>
  );
}
