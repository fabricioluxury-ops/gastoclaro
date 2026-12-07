import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Plus,
  ShieldAlert,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EXPENSE_CATEGORIES, WEEKDAY_NAMES } from '../data/categories';
import { CategoryLimits, ExpenseCategory, WeekStartDay } from '../types';
import { computeWeeklyBudgetSummary } from '../utils/budgetEngine';
import { formatShortDate, isValidLocalDate } from '../utils/dateUtils';
import { formatMXN } from '../utils/formatters';

export const Budget: React.FC = () => {
  const {
    state,
    today,
    updateBudget,
    addCommitment,
    toggleCommitmentPaid,
    deleteCommitment,
    openNewTransactionModal,
    notify,
  } = useApp();

  const summary = useMemo(() => computeWeeklyBudgetSummary(state, today), [state, today]);

  const [weeklyIncome, setWeeklyIncome] = useState(String(state.budget.weeklyIncome));
  const [weeklyLimit, setWeeklyLimit] = useState(String(state.budget.weeklyExpenseLimit));
  const [weekStartDay, setWeekStartDay] = useState<WeekStartDay>(state.budget.weekStartDay);
  const [categoryLimits, setCategoryLimits] = useState<CategoryLimits>(state.budget.categoryLimits);

  // Compromiso pendiente
  const [comTitle, setComTitle] = useState('');
  const [comAmount, setComAmount] = useState('');
  const [comCategory, setComCategory] = useState<ExpenseCategory>('Transporte');
  const [comDate, setComDate] = useState(summary.weekRange.end);

  useEffect(() => {
    setWeeklyIncome(String(state.budget.weeklyIncome));
    setWeeklyLimit(String(state.budget.weeklyExpenseLimit));
    setWeekStartDay(state.budget.weekStartDay);
    setCategoryLimits(state.budget.categoryLimits);
  }, [state.budget]);

  const totalCategoryAllocated = useMemo(
    () => EXPENSE_CATEGORIES.reduce((sum, cat) => sum + (Number(categoryLimits[cat]) || 0), 0),
    [categoryLimits]
  );

  const handleSaveBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const incomeTrim = weeklyIncome.trim();
    const limitTrim = weeklyLimit.trim();

    if (!incomeTrim || !/^\d+(\.\d{1,2})?$/.test(incomeTrim)) {
      notify('El ingreso semanal debe ser una cantidad numérica válida (ej. 1500).', 'error');
      return;
    }
    if (!limitTrim || !/^\d+(\.\d{1,2})?$/.test(limitTrim)) {
      notify('El límite semanal debe ser una cantidad numérica válida (ej. 1350).', 'error');
      return;
    }

    const incomeNum = Number(incomeTrim);
    const limitNum = Number(limitTrim);

    const sanitizedLimits: CategoryLimits = { ...categoryLimits };
    for (const cat of EXPENSE_CATEGORIES) {
      const val = Number(sanitizedLimits[cat]);
      if (!Number.isFinite(val) || val < 0) {
        notify(`El límite de ${cat} no puede ser negativo ni contener letras.`, 'error');
        return;
      }
      sanitizedLimits[cat] = val;
    }

    updateBudget({
      weeklyIncome: incomeNum,
      weeklyExpenseLimit: limitNum,
      weekStartDay,
      categoryLimits: sanitizedLimits,
    });
  };

  const handleAddCommitment = (e: React.FormEvent) => {
    e.preventDefault();
    const amtTrim = comAmount.trim();
    if (!comTitle.trim() || comTitle.trim().length < 2) {
      notify('Escribe un concepto claro (mínimo 2 caracteres) para el compromiso.', 'error');
      return;
    }
    if (!amtTrim || !/^\d+(\.\d{1,2})?$/.test(amtTrim) || Number(amtTrim) <= 0) {
      notify('Ingresa un monto numérico mayor a $0.00 MXN para el compromiso.', 'error');
      return;
    }
    const targetDate = comDate || summary.weekRange.end;
    if (!isValidLocalDate(targetDate)) {
      notify('Selecciona una fecha válida para el compromiso.', 'error');
      return;
    }
    addCommitment({
      title: comTitle.trim(),
      amount: Number(amtTrim),
      category: comCategory,
      dueDate: targetDate,
    });
    setComTitle('');
    setComAmount('');
  };

  const budgetStatusLabel =
    summary.alertLevel === 'danger'
      ? 'Límite semanal alcanzado o superado'
      : summary.alertLevel === 'warning'
        ? 'Cerca del límite semanal'
        : 'Dentro del presupuesto semanal';

  const budgetStatusClass =
    summary.alertLevel === 'danger'
      ? 'border-rose-200 bg-rose-50 text-rose-900'
      : summary.alertLevel === 'warning'
        ? 'border-amber-200 bg-amber-50 text-amber-900'
        : 'border-brand-200 bg-brand-50/70 text-brand-950';

  const progressBarClass =
    summary.alertLevel === 'danger'
      ? 'bg-rose-500'
      : summary.alertLevel === 'warning'
        ? 'bg-amber-500'
        : 'bg-brand-600';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Mi presupuesto</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Organiza cuánto recibes a la semana, tus límites por categoría y compromisos pendientes.
          </p>
        </div>
        <button
          type="button"
          onClick={() => openNewTransactionModal('income')}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Registrar ingreso extra
        </button>
      </div>

      {/* Estado global del presupuesto semanal y barra de alerta */}
      <div className={`rounded-2xl border p-5 shadow-card ${budgetStatusClass}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            {summary.alertLevel === 'ok' ? (
              <CheckCircle2 className="w-5 h-5 text-brand-700 shrink-0" />
            ) : (
              <AlertTriangle
                className={`w-5 h-5 shrink-0 ${
                  summary.alertLevel === 'danger' ? 'text-rose-600' : 'text-amber-600'
                }`}
              />
            )}
            <div>
              <p className="text-sm font-extrabold">{budgetStatusLabel}</p>
              <p className="text-xs opacity-85">
                Inicial {formatMXN(summary.baseWeeklyIncome)} + extras{' '}
                {formatMXN(summary.additionalWeeklyIncome)} · Gastado{' '}
                {formatMXN(summary.weeklyExpenses)} de {formatMXN(summary.weeklyExpenseLimit)} (
                {summary.usagePct}%)
              </p>
            </div>
          </div>
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-white/80 text-slate-800 self-start sm:self-center">
            {summary.usagePct}% utilizado
          </span>
        </div>
        <div className="mt-3 h-2.5 w-full rounded-full bg-white/70 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${progressBarClass}`}
            style={{ width: `${Math.min(100, Math.max(0, summary.usagePct))}%` }}
          />
        </div>
      </div>

      {/* Resumen claro: Saldo bruto vs Disponible real */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Restante bruto de la semana
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
            {formatMXN(summary.grossBalance)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Ingresos totales ({formatMXN(summary.totalWeeklyIncome)}) − Gastado (
            {formatMXN(summary.weeklyExpenses)})
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/40 p-5 shadow-card">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
            Compromisos pendientes
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-amber-900">
            {formatMXN(summary.pendingCommitmentsTotal)}
          </p>
          <p className="mt-1 text-xs text-amber-800/80">
            Dinero reservado para pagos fijos o previstos antes del{' '}
            {formatShortDate(summary.weekRange.end)}
          </p>
        </div>

        <div
          className={`rounded-2xl border p-5 shadow-card ${
            summary.spendableBalance <= 0
              ? 'border-rose-200 bg-rose-50/60'
              : 'border-brand-200 bg-brand-50/50'
          }`}
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">
            Disponible real para gastar
          </p>
          <p
            className={`mt-1.5 text-2xl font-extrabold ${
              summary.spendableBalance <= 0 ? 'text-rose-700' : 'text-brand-800'
            }`}
          >
            {formatMXN(summary.spendableBalance)}
          </p>
          <p className="mt-1 text-xs text-slate-600">
            Equivale a <strong>{formatMXN(summary.dailyRecommendedSpend)}/día</strong> los próximos{' '}
            {summary.weekRange.daysRemaining}{' '}
            {summary.weekRange.daysRemaining === 1 ? 'día' : 'días'}
          </p>
        </div>
      </div>

      {/* Formulario principal de presupuesto + límites por categoría */}
      <form onSubmit={handleSaveBudget} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card space-y-4">
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-brand-50 p-2 text-brand-700">
              <Wallet className="w-4 h-4" />
            </div>
            <h2 className="text-base font-bold text-slate-900">Configuración semanal</h2>
          </div>

          <div>
            <label htmlFor="budget-income" className="block text-xs font-semibold text-slate-700 mb-1">
              Ingreso semanal fijo / mesada (MXN)
            </label>
            <input
              id="budget-income"
              type="number"
              min="0"
              step="10"
              value={weeklyIncome}
              onChange={(e) => setWeeklyIncome(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
          </div>

          <div>
            <label htmlFor="budget-limit" className="block text-xs font-semibold text-slate-700 mb-1">
              Límite máximo de gasto semanal (MXN)
            </label>
            <input
              id="budget-limit"
              type="number"
              min="0"
              step="10"
              value={weeklyLimit}
              onChange={(e) => setWeeklyLimit(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Consejo: Si recibes {formatMXN(Number(weeklyIncome) || 0)} y quieres apartar ahorro, pon
              un límite menor (ej. {formatMXN(Math.max(0, (Number(weeklyIncome) || 0) - 150))}).
            </p>
          </div>

          <div>
            <label htmlFor="budget-day" className="block text-xs font-semibold text-slate-700 mb-1">
              Día en que inicia tu semana
            </label>
            <select
              id="budget-day"
              value={weekStartDay}
              onChange={(e) => setWeekStartDay(Number(e.target.value) as WeekStartDay)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-900 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20"
            >
              {WEEKDAY_NAMES.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 text-xs space-y-1">
            <div className="flex justify-between text-slate-600">
              <span>Suma asignada a categorías:</span>
              <span className="font-bold text-slate-900">{formatMXN(totalCategoryAllocated)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Diferencia vs límite semanal:</span>
              <span
                className={`font-bold ${
                  (Number(weeklyLimit) || 0) - totalCategoryAllocated < 0
                    ? 'text-amber-700'
                    : 'text-brand-700'
                }`}
              >
                {formatMXN((Number(weeklyLimit) || 0) - totalCategoryAllocated)}
              </span>
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 shadow-sm transition-colors"
          >
            Guardar configuración de presupuesto
          </button>
        </div>

        {/* Distribución y progreso por categorías */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
          <h2 className="text-base font-bold text-slate-900">
            Límites y avance por categoría (esta semana)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Ajusta cuánto destinas a cada rubro; las alertas aparecen automáticamente al acercarte al límite.
          </p>

          <div className="space-y-3.5">
            {summary.categoryBreakdown.map((item) => {
              const barColor =
                item.status === 'danger'
                  ? 'bg-rose-500'
                  : item.status === 'warning'
                    ? 'bg-amber-500'
                    : 'bg-brand-600';

              return (
                <div
                  key={item.category}
                  className="rounded-xl border border-slate-100 bg-slate-50/60 p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-800">{item.category}</span>
                      {item.status === 'danger' && item.limit > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                          <AlertTriangle className="w-3 h-3" /> Superado
                        </span>
                      )}
                      {item.status === 'warning' && item.limit > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                          Cerca del límite
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500">
                        Gastado: <strong className="text-slate-900">{formatMXN(item.spent)}</strong>
                      </span>
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-slate-400">Límite $</span>
                        <input
                          type="number"
                          min="0"
                          step="10"
                          aria-label={`Límite semanal para ${item.category}`}
                          value={categoryLimits[item.category]}
                          onChange={(e) =>
                            setCategoryLimits((prev) => ({
                              ...prev,
                              [item.category]: Number(e.target.value) || 0,
                            }))
                          }
                          className="w-20 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-900 text-right focus:border-brand-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  {item.limit > 0 && (
                    <div className="mt-2 h-1.5 w-full rounded-full bg-slate-200/70 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                        style={{ width: `${Math.min(100, item.usagePct)}%` }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </form>

      {/* Compromisos pendientes de la semana */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
        <div className="flex items-start gap-2.5 mb-4">
          <div className="rounded-xl bg-amber-50 p-2 text-amber-700">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Gastos y compromisos pendientes de la semana
            </h2>
            <p className="text-xs text-slate-500">
              Registra pagos que aún no realizas (pasajes del fin de semana, renta, internet, copias)
              para que GastoClaro no los confunda con dinero libre para gastar.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleAddCommitment}
          className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 mb-5"
        >
          <input
            type="text"
            placeholder="Ej. Pasajes del fin o internet"
            value={comTitle}
            onChange={(e) => setComTitle(e.target.value)}
            className="sm:col-span-4 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm focus:border-brand-500 focus:bg-white focus:outline-none"
          />
          <input
            type="number"
            min="1"
            step="1"
            placeholder="Monto MXN"
            value={comAmount}
            onChange={(e) => setComAmount(e.target.value)}
            className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm focus:border-brand-500 focus:bg-white focus:outline-none"
          />
          <select
            value={comCategory}
            onChange={(e) => setComCategory(e.target.value as ExpenseCategory)}
            className="sm:col-span-3 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm focus:border-brand-500 focus:bg-white focus:outline-none"
          >
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={comDate}
            onChange={(e) => setComDate(e.target.value)}
            className="sm:col-span-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm focus:border-brand-500 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            className="sm:col-span-1 rounded-xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white hover:bg-slate-800 flex items-center justify-center"
            title="Agregar compromiso"
          >
            <Plus className="w-4 h-4" />
          </button>
        </form>

        {state.commitments.length === 0 ? (
          <p className="text-xs text-slate-500 py-3">
            No tienes compromisos pendientes registrados.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {state.commitments.map((com) => (
              <div
                key={com.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => toggleCommitmentPaid(com.id, true)}
                    className={`rounded-lg p-1 transition-colors ${
                      com.paid ? 'text-brand-600' : 'text-slate-400 hover:text-brand-600'
                    }`}
                    title={
                      com.paid
                        ? 'Marcar como pendiente'
                        : 'Marcar como pagado y registrar gasto'
                    }
                  >
                    {com.paid ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : (
                      <Circle className="w-5 h-5" />
                    )}
                  </button>
                  <div>
                    <p
                      className={`text-sm font-semibold ${
                        com.paid ? 'line-through text-slate-400' : 'text-slate-900'
                      }`}
                    >
                      {com.title}
                    </p>
                    <p className="text-xs text-slate-500">
                      {com.category} · Fecha límite {formatShortDate(com.dueDate)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 self-end sm:self-auto">
                  <span
                    className={`text-sm font-bold ${
                      com.paid ? 'text-slate-400' : 'text-slate-900'
                    }`}
                  >
                    {formatMXN(com.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteCommitment(com.id)}
                    aria-label={`Eliminar compromiso ${com.title}`}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
