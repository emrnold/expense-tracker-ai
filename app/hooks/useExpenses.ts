'use client';

import { useState, useEffect, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Expense, Category } from '../types';
import { STORAGE_KEY } from '../lib/constants';
import { getTodayISO } from '../lib/utils';

export interface ExpenseFormData {
  date: string;
  amount: string;
  category: Category;
  description: string;
}

const DEFAULT_FORM: ExpenseFormData = {
  date: getTodayISO(),
  amount: '',
  category: 'Food',
  description: '',
};

export function useExpenses() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        setExpenses(JSON.parse(stored));
      }
    } catch {
      // ignore parse errors
    }
    setIsLoaded(true);
  }, []);

  // Persist to localStorage whenever expenses change (after initial load)
  useEffect(() => {
    if (!isLoaded) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
  }, [expenses, isLoaded]);

  const addExpense = useCallback((data: ExpenseFormData): Expense => {
    const now = new Date().toISOString();
    const expense: Expense = {
      id: uuidv4(),
      date: data.date,
      amount: parseFloat(data.amount),
      category: data.category,
      description: data.description.trim(),
      createdAt: now,
      updatedAt: now,
    };
    setExpenses((prev) => [expense, ...prev].sort((a, b) => b.date.localeCompare(a.date)));
    return expense;
  }, []);

  const updateExpense = useCallback((id: string, data: ExpenseFormData) => {
    setExpenses((prev) =>
      prev
        .map((e) =>
          e.id === id
            ? {
                ...e,
                date: data.date,
                amount: parseFloat(data.amount),
                category: data.category,
                description: data.description.trim(),
                updatedAt: new Date().toISOString(),
              }
            : e
        )
        .sort((a, b) => b.date.localeCompare(a.date))
    );
  }, []);

  const deleteExpense = useCallback((id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const clearAll = useCallback(() => {
    setExpenses([]);
  }, []);

  return {
    expenses,
    isLoaded,
    addExpense,
    updateExpense,
    deleteExpense,
    clearAll,
    DEFAULT_FORM,
  };
}
