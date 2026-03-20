'use client';

import { useState, useEffect } from 'react';
import { Expense, Category } from '../../types';
import { CATEGORIES, CATEGORY_ICONS } from '../../lib/constants';
import { ExpenseFormData } from '../../hooks/useExpenses';
import { getTodayISO } from '../../lib/utils';

interface ExpenseFormProps {
  onSubmit: (data: ExpenseFormData) => void;
  onCancel: () => void;
  initialData?: Expense;
  isSubmitting?: boolean;
}

interface FormErrors {
  date?: string;
  amount?: string;
  description?: string;
}

export function ExpenseForm({ onSubmit, onCancel, initialData, isSubmitting }: ExpenseFormProps) {
  const [form, setForm] = useState<ExpenseFormData>({
    date: initialData?.date ?? getTodayISO(),
    amount: initialData?.amount?.toString() ?? '',
    category: initialData?.category ?? 'Food',
    description: initialData?.description ?? '',
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  function validate(data: ExpenseFormData): FormErrors {
    const errs: FormErrors = {};
    if (!data.date) errs.date = 'Date is required';
    if (!data.amount || isNaN(parseFloat(data.amount)) || parseFloat(data.amount) <= 0) {
      errs.amount = 'Amount must be a positive number';
    }
    if (parseFloat(data.amount) > 1_000_000) {
      errs.amount = 'Amount seems too large';
    }
    if (!data.description.trim()) errs.description = 'Description is required';
    if (data.description.trim().length > 200) errs.description = 'Description must be under 200 characters';
    return errs;
  }

  function handleChange(field: keyof ExpenseFormData, value: string) {
    const updated = { ...form, [field]: value };
    setForm(updated);
    if (touched[field]) {
      setErrors(validate(updated));
    }
  }

  function handleBlur(field: string) {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors(validate(form));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const allTouched = Object.fromEntries(
      Object.keys(form).map((k) => [k, true])
    );
    setTouched(allTouched);
    const errs = validate(form);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    onSubmit(form);
  }

  const inputClass = (field: keyof FormErrors) =>
    `w-full px-3 py-2.5 rounded-xl border text-sm transition-colors outline-none focus:ring-2 ${
      errors[field] && touched[field]
        ? 'border-red-300 focus:ring-red-100 focus:border-red-400'
        : 'border-gray-200 focus:ring-indigo-100 focus:border-indigo-400'
    }`;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Date */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">Date</label>
        <input
          type="date"
          value={form.date}
          max={getTodayISO()}
          onChange={(e) => handleChange('date', e.target.value)}
          onBlur={() => handleBlur('date')}
          className={inputClass('date')}
        />
        {errors.date && touched.date && (
          <p className="mt-1 text-xs text-red-500">{errors.date}</p>
        )}
      </div>

      {/* Amount */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">Amount</label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-medium text-sm">$</span>
          <input
            type="number"
            step="0.01"
            min="0.01"
            placeholder="0.00"
            value={form.amount}
            onChange={(e) => handleChange('amount', e.target.value)}
            onBlur={() => handleBlur('amount')}
            className={`${inputClass('amount')} pl-7`}
          />
        </div>
        {errors.amount && touched.amount && (
          <p className="mt-1 text-xs text-red-500">{errors.amount}</p>
        )}
      </div>

      {/* Category */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">Category</label>
        <div className="grid grid-cols-3 gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => handleChange('category', cat)}
              className={`flex flex-col items-center gap-1 p-2.5 rounded-xl border text-xs font-medium transition-all ${
                form.category === cat
                  ? 'border-indigo-400 bg-indigo-50 text-indigo-700'
                  : 'border-gray-200 hover:border-gray-300 text-gray-600 hover:bg-gray-50'
              }`}
            >
              <span className="text-lg">{CATEGORY_ICONS[cat as Category]}</span>
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Description */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1.5">Description</label>
        <input
          type="text"
          placeholder="What was this expense for?"
          value={form.description}
          onChange={(e) => handleChange('description', e.target.value)}
          onBlur={() => handleBlur('description')}
          className={inputClass('description')}
          maxLength={200}
        />
        <div className="flex justify-between mt-1">
          {errors.description && touched.description ? (
            <p className="text-xs text-red-500">{errors.description}</p>
          ) : (
            <span />
          )}
          <p className="text-xs text-gray-400">{form.description.length}/200</p>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex-1 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-60"
        >
          {isSubmitting ? 'Saving...' : initialData ? 'Update Expense' : 'Add Expense'}
        </button>
      </div>
    </form>
  );
}
