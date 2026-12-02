import React, { useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../data/categories';
import { TransactionCategory, TransactionType } from '../types';
import { validateTransactionInput } from '../utils/budgetEngine';

export const TransactionModal: React.FC = () => {
  const {
    isTransactionModalOpen,
    editingTransaction,
    presetModalType,
    closeTransactionModal,
    addTransaction,
    updateTransaction,
    today,
  } = useApp();

  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState<TransactionCategory>('Alimentación');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(today);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isTransactionModalOpen) return;
    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmount(String(editingTransaction.amount));
      setCategory(editingTransaction.category);
      setDescription(editingTransaction.description);
      setDate(editingTransaction.date);
    } else {
      setType(presetModalType);
      setAmount('');
      setCategory(presetModalType === 'income' ? 'Apoyo semanal' : 'Alimentación');
      setDescription('');
      setDate(today);
    }
    setErrors({});
  }, [isTransactionModalOpen, editingTransaction, presetModalType, today]);

  if (!isTransactionModalOpen) return null;

  const categories = type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    setCategory(nextType === 'expense' ? EXPENSE_CATEGORIES[0] : INCOME_CATEGORIES[0]);
    setErrors({});
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateTransactionInput({
      type,
      amount,
      category,
      description,
      date,
    });

    if (!validation.valid) {
      setErrors(validation.errors as Record<string, string>);
      return;
    }

    const payload = {
      type,
      amount: Number(amount),
      category,
      description: description.trim(),
      date,
    };

    if (editingTransaction) {
      updateTransaction(editingTransaction.id, payload);
    } else {
      addTransaction(payload);
    }
    closeTransactionModal();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-0 sm:p-4 animate-fade-in"
    >
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white p-6 shadow-xl border border-slate-200 animate-slide-up max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <div>
            <h2 id="tx-modal-title" className="text-lg font-bold text-slate-900">
              {editingTransaction ? 'Editar movimiento' : 'Registrar movimiento'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Los cambios actualizan tu presupuesto y saldo automáticamente.
            </p>
          </div>
          <button
            type="button"
            onClick={closeTransactionModal}
            aria-label="Cerrar ventana"
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          {/* Selector de tipo */}
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => handleTypeChange('expense')}
              className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition-all ${
                type === 'expense'
                  ? 'bg-white text-rose-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowUpRight className="w-4 h-4" />
              Gasto
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('income')}
              className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition-all ${
                type === 'income'
                  ? 'bg-white text-brand-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowDownLeft className="w-4 h-4" />
              Ingreso
            </button>
          </div>

          {/* Monto */}
          <div>
            <label htmlFor="tx-amount" className="block text-xs font-semibold text-slate-700 mb-1.5">
              Monto (MXN)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-semibold">
                $
              </span>
              <input
                id="tx-amount"
                type="number"
                step="0.01"
                min="0.01"
                inputMode="decimal"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-8 pr-14 py-2.5 text-base font-semibold text-slate-900 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                MXN
              </span>
            </div>
            {errors.amount && <p className="mt-1 text-xs text-rose-600">{errors.amount}</p>}
          </div>

          {/* Categoría y Fecha */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="tx-category"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Categoría
              </label>
              <select
                id="tx-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as TransactionCategory)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              {errors.category && <p className="mt-1 text-xs text-rose-600">{errors.category}</p>}
            </div>

            <div>
              <label htmlFor="tx-date" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Fecha
              </label>
              <input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
              {errors.date && <p className="mt-1 text-xs text-rose-600">{errors.date}</p>}
            </div>
          </div>

          {/* Descripción */}
          <div>
            <label
              htmlFor="tx-description"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Descripción
            </label>
            <input
              id="tx-description"
              type="text"
              maxLength={100}
              placeholder={
                type === 'expense'
                  ? 'Ej. Comida económica, copias, pasaje ruta...'
                  : 'Ej. Apoyo semanal, asesoría, beca...'
              }
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
            {errors.description && (
              <p className="mt-1 text-xs text-rose-600">{errors.description}</p>
            )}
          </div>

          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={closeTransactionModal}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 shadow-sm transition-colors"
            >
              {editingTransaction ? 'Guardar cambios' : 'Guardar movimiento'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
