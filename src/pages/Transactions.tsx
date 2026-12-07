import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  Edit3,
  Filter,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useApp } from '../context/AppContext';
import {
  CATEGORY_BADGE_CLASSES,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
} from '../data/categories';
import { ExpenseCategory, Transaction } from '../types';
import { addDays, getMonthRange, getWeekRange, isDateInRange, formatReadableDate } from '../utils/dateUtils';
import { formatMXN, roundCurrency } from '../utils/formatters';
import { exportTransactionsToCSV, exportTransactionsToJSON } from '../utils/storage';

type DatePreset = 'all' | 'this_week' | 'last_week' | 'this_month' | 'custom';

export const Transactions: React.FC = () => {
  const {
    state,
    today,
    openNewTransactionModal,
    openEditTransactionModal,
    deleteTransaction,
    notify,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [pendingDelete, setPendingDelete] = useState<Transaction | null>(null);

  const allCategories = useMemo(() => {
    if (typeFilter === 'expense') return EXPENSE_CATEGORIES;
    if (typeFilter === 'income') return INCOME_CATEGORIES;
    return [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];
  }, [typeFilter]);

  const filteredTransactions = useMemo(() => {
    const currentWeek = getWeekRange(today, state.budget.weekStartDay);
    const lastWeekStart = addDays(currentWeek.start, -7);
    const lastWeekEnd = addDays(currentWeek.end, -7);
    const currentMonth = getMonthRange(today);

    return [...state.transactions]
      .filter((tx) => {
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.trim().toLowerCase();
          if (
            !tx.description.toLowerCase().includes(q) &&
            !tx.category.toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        if (datePreset === 'this_week') {
          return isDateInRange(tx.date, currentWeek.start, currentWeek.end);
        }
        if (datePreset === 'last_week') {
          return isDateInRange(tx.date, lastWeekStart, lastWeekEnd);
        }
        if (datePreset === 'this_month') {
          return isDateInRange(tx.date, currentMonth.start, currentMonth.end);
        }
        if (datePreset === 'custom') {
          if (customFrom && tx.date < customFrom) return false;
          if (customTo && tx.date > customTo) return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [
    state.transactions,
    state.budget.weekStartDay,
    today,
    typeFilter,
    categoryFilter,
    searchQuery,
    datePreset,
    customFrom,
    customTo,
  ]);

  const totals = useMemo(() => {
    const income = roundCurrency(
      filteredTransactions
        .filter((t) => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0)
    );
    const expenses = roundCurrency(
      filteredTransactions
        .filter((t) => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0)
    );
    return { income, expenses, net: roundCurrency(income - expenses) };
  }, [filteredTransactions]);

  const resetFilters = () => {
    setSearchQuery('');
    setTypeFilter('all');
    setCategoryFilter('all');
    setDatePreset('all');
    setCustomFrom('');
    setCustomTo('');
  };

  const handleExportCSV = () => {
    const csv = exportTransactionsToCSV(state);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gastoclaro_movimientos_${today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Movimientos exportados a CSV.', 'success');
  };

  const handleExportJSON = () => {
    const json = exportTransactionsToJSON(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gastoclaro_movimientos_${today}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Movimientos exportados a JSON.', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Movimientos</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Registra, edita, elimina y filtra todos tus ingresos y gastos en pesos mexicanos.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-card"
          >
            <Download className="w-3.5 h-3.5 text-brand-600" />
            CSV
          </button>
          <button
            type="button"
            onClick={handleExportJSON}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-card"
          >
            <Download className="w-3.5 h-3.5 text-sky-600" />
            JSON
          </button>
          <button
            type="button"
            onClick={() => openNewTransactionModal('income')}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 shadow-card"
          >
            + Ingreso
          </button>
          <button
            type="button"
            onClick={() => openNewTransactionModal('expense')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Registrar gasto
          </button>
        </div>
      </div>

      {/* Filtros */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-card space-y-3.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
            <Filter className="w-3.5 h-3.5" /> Filtros
          </span>
          {(searchQuery ||
            typeFilter !== 'all' ||
            categoryFilter !== 'all' ||
            datePreset !== 'all') && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-semibold text-brand-700 hover:underline"
            >
              Limpiar filtros
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar descripción..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-9 pr-3 py-2 text-sm focus:border-brand-500 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            aria-label="Filtrar por tipo"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value as 'all' | 'income' | 'expense');
              setCategoryFilter('all');
            }}
            className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm focus:border-brand-500 focus:bg-white focus:outline-none"
          >
            <option value="all">Todos los tipos</option>
            <option value="expense">Solo gastos</option>
            <option value="income">Solo ingresos</option>
          </select>

          <select
            aria-label="Filtrar por categoría"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm focus:border-brand-500 focus:bg-white focus:outline-none"
          >
            <option value="all">Todas las categorías</option>
            {allCategories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por fecha"
            value={datePreset}
            onChange={(e) => setDatePreset(e.target.value as DatePreset)}
            className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm focus:border-brand-500 focus:bg-white focus:outline-none"
          >
            <option value="all">Todas las fechas</option>
            <option value="this_week">Esta semana</option>
            <option value="last_week">Semana pasada</option>
            <option value="this_month">Este mes</option>
            <option value="custom">Rango personalizado</option>
          </select>
        </div>

        {datePreset === 'custom' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Desde</label>
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Hasta</label>
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}
      </div>

      {/* Totales filtrados */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-card flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">Ingresos filtrados</span>
          <span className="text-base font-extrabold text-brand-700">
            {formatMXN(totals.income)}
          </span>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-card flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">Gastos filtrados</span>
          <span className="text-base font-extrabold text-rose-600">
            {formatMXN(totals.expenses)}
          </span>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-card flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">
            Movimientos ({filteredTransactions.length})
          </span>
          <span className="text-base font-extrabold text-slate-900">
            {formatMXN(totals.net)}
          </span>
        </div>
      </div>

      {/* Lista de movimientos */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-card overflow-hidden">
        {filteredTransactions.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-slate-700">
              No hay movimientos que coincidan con tus filtros
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Prueba limpiando los filtros o registra un nuevo ingreso o gasto.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredTransactions.map((tx) => (
              <div
                key={tx.id}
                className="px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
              >
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      tx.type === 'income'
                        ? 'bg-brand-50 text-brand-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {tx.type === 'income' ? (
                      <ArrowDownLeft className="w-5 h-5" />
                    ) : (
                      <ArrowUpRight className="w-5 h-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{tx.description}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <span
                        className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                          tx.type === 'expense'
                            ? CATEGORY_BADGE_CLASSES[tx.category as ExpenseCategory] ??
                              'bg-slate-100 text-slate-700 border-slate-200'
                            : 'bg-brand-50 text-brand-700 border-brand-200'
                        }`}
                      >
                        {tx.category}
                      </span>
                      <span className="text-xs text-slate-500">{formatReadableDate(tx.date)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3">
                  <span
                    className={`text-base font-extrabold ${
                      tx.type === 'income' ? 'text-brand-700' : 'text-slate-900'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatMXN(tx.amount)}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditTransactionModal(tx)}
                      aria-label={`Editar ${tx.description}`}
                      className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(tx)}
                      aria-label={`Eliminar ${tx.description}`}
                      className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Eliminar movimiento"
        description={
          pendingDelete
            ? `¿Seguro que deseas eliminar "${pendingDelete.description}" por ${formatMXN(pendingDelete.amount)}? El saldo y presupuesto se actualizarán al instante.`
            : ''
        }
        confirmLabel="Sí, eliminar"
        onConfirm={() => {
          if (pendingDelete) deleteTransaction(pendingDelete.id);
          setPendingDelete(null);
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
};
