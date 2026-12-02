import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Lightbulb,
  PiggyBank,
  Plus,
  Sparkles,
  TrendingDown,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { StatCard } from '../components/StatCard';
import { useApp } from '../context/AppContext';
import { CATEGORY_BADGE_CLASSES, CATEGORY_COLORS } from '../data/categories';
import { ExpenseCategory } from '../types';
import { computeWeeklyBudgetSummary } from '../utils/budgetEngine';
import { formatShortDate } from '../utils/dateUtils';
import { formatMXN } from '../utils/formatters';
import { generatePersonalizedAdvice } from '../utils/recommendations';
import { computeSavingsSummary } from '../utils/savingsEngine';

export const Dashboard: React.FC = () => {
  const {
    state,
    today,
    setActiveSection,
    openNewTransactionModal,
    dismissWelcomeBanner,
    resetAllData,
  } = useApp();

  const summary = useMemo(() => computeWeeklyBudgetSummary(state, today), [state, today]);
  const savings = useMemo(() => computeSavingsSummary(state, today), [state, today]);
  const adviceList = useMemo(() => generatePersonalizedAdvice(state, today), [state, today]);

  const recentTransactions = useMemo(
    () =>
      [...state.transactions]
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
        .slice(0, 5),
    [state.transactions]
  );

  const pieData = useMemo(
    () =>
      summary.categoryBreakdown
        .filter((c) => c.spent > 0)
        .map((c) => ({
          name: c.category,
          value: c.spent,
          color: CATEGORY_COLORS[c.category],
        })),
    [summary.categoryBreakdown]
  );

  const progressColor =
    summary.alertLevel === 'danger'
      ? 'bg-rose-500'
      : summary.alertLevel === 'warning'
        ? 'bg-amber-500'
        : 'bg-brand-600';

  return (
    <div className="space-y-6">
      {/* Banner inicial de demostración opcional */}
      {!state.hasSeenWelcomeBanner && (
        <div className="rounded-2xl border border-brand-200 bg-brand-50/70 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-brand-600 p-2 text-white shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">
                Bienvenido a GastoClaro — Modo de ejemplo activo
              </p>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                Cargamos movimientos de ejemplo para que explores gráficas, consejos y metas de inmediato.
                Cuando quieras llevar tu propio control, puedes reiniciar los datos en un clic.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={resetAllData}
              className="rounded-xl border border-brand-300 bg-white px-3 py-1.5 text-xs font-semibold text-brand-800 hover:bg-brand-100 transition-colors"
            >
              Empezar en blanco
            </button>
            <button
              type="button"
              onClick={dismissWelcomeBanner}
              className="rounded-xl bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 transition-colors"
            >
              Seguir explorando
            </button>
          </div>
        </div>
      )}

      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600">
            <Calendar className="w-3.5 h-3.5 text-brand-600" />
            Semana del {formatShortDate(summary.weekRange.start)} al{' '}
            {formatShortDate(summary.weekRange.end)}
          </div>
          <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Hola, {state.profile.studentName || 'Estudiante'}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Resumen claro de tu semana financiera y decisiones para los próximos{' '}
            {summary.weekRange.daysRemaining}{' '}
            {summary.weekRange.daysRemaining === 1 ? 'día' : 'días'}.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => openNewTransactionModal('income')}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 shadow-card transition-colors"
          >
            <ArrowDownLeft className="w-4 h-4 text-brand-600" />
            Ingreso
          </button>
          <button
            type="button"
            onClick={() => openNewTransactionModal('expense')}
            className="flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            Registrar gasto
          </button>
        </div>
      </div>

      {/* Alerta de presupuesto si aplica */}
      {summary.alertLevel !== 'ok' && (
        <div
          className={`rounded-2xl border p-4 flex items-start gap-3 ${
            summary.alertLevel === 'danger'
              ? 'border-rose-200 bg-rose-50 text-rose-900'
              : 'border-amber-200 bg-amber-50 text-amber-900'
          }`}
        >
          <AlertTriangle
            className={`w-5 h-5 shrink-0 mt-0.5 ${
              summary.alertLevel === 'danger' ? 'text-rose-600' : 'text-amber-600'
            }`}
          />
          <div className="flex-1 text-sm">
            <p className="font-bold">
              {summary.alertLevel === 'danger'
                ? 'Has alcanzado o superado tu margen semanal'
                : 'Estás cerca del límite de tu presupuesto semanal'}
            </p>
            <p className="mt-0.5 text-xs opacity-90">
              Llevas {formatMXN(summary.weeklyExpenses)} gastados de tu límite de{' '}
              {formatMXN(summary.weeklyExpenseLimit)} ({summary.usagePct}%).{' '}
              {summary.pendingCommitmentsTotal > 0 &&
                `Además tienes ${formatMXN(summary.pendingCommitmentsTotal)} en compromisos pendientes.`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection('presupuesto')}
            className="shrink-0 rounded-xl bg-white/80 px-3 py-1.5 text-xs font-semibold hover:bg-white transition-colors"
          >
            Ajustar
          </button>
        </div>
      )}

      {/* Tarjetas principales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <StatCard
          label="Disponible real de la semana"
          value={formatMXN(summary.spendableBalance)}
          subtitle={
            summary.pendingCommitmentsTotal > 0
              ? `Saldo bruto ${formatMXN(summary.grossBalance)} − ${formatMXN(summary.pendingCommitmentsTotal)} compromisos`
              : `Saldo neto tras tus gastos de la semana`
          }
          icon={<Wallet className="w-5 h-5" />}
          accent={summary.spendableBalance <= 0 ? 'rose' : 'brand'}
          badge={
            summary.pendingCommitmentsCount > 0
              ? `${summary.pendingCommitmentsCount} pendiente${summary.pendingCommitmentsCount > 1 ? 's' : ''}`
              : undefined
          }
        />

        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-card">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Presupuesto semanal usado
              </p>
              <p className="mt-1.5 text-2xl font-extrabold text-slate-900">
                {summary.usagePct}%
              </p>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
              Límite {formatMXN(summary.weeklyExpenseLimit)}
            </span>
          </div>
          <div className="mt-3.5 h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${progressColor}`}
              style={{ width: `${Math.min(100, Math.max(0, summary.usagePct))}%` }}
            />
          </div>
          <p className="mt-2.5 text-xs text-slate-500">
            Gastado {formatMXN(summary.weeklyExpenses)} · Restante del límite:{' '}
            <strong className="text-slate-700">{formatMXN(summary.budgetRemaining)}</strong>
          </p>
        </div>

        <StatCard
          label="Disponible por día restante"
          value={formatMXN(summary.dailyRecommendedSpend)}
          subtitle={`Para cubrir los próximos ${summary.weekRange.daysRemaining} ${
            summary.weekRange.daysRemaining === 1 ? 'día' : 'días'
          } de la semana`}
          icon={<Calendar className="w-5 h-5" />}
          accent="sky"
        />

        <StatCard
          label="Total de ingresos (semana)"
          value={formatMXN(summary.totalWeeklyIncome)}
          subtitle={`Base ${formatMXN(summary.baseWeeklyIncome)} + ${formatMXN(summary.additionalWeeklyIncome)} extras`}
          icon={<ArrowDownLeft className="w-5 h-5" />}
          accent="brand"
        />

        <StatCard
          label="Total de gastos (semana)"
          value={formatMXN(summary.weeklyExpenses)}
          subtitle={
            summary.topCategory
              ? `Mayor gasto: ${summary.topCategory.category} (${formatMXN(summary.topCategory.spent)})`
              : 'Sin gastos registrados esta semana'
          }
          icon={<TrendingDown className="w-5 h-5" />}
          accent="amber"
        />

        <StatCard
          label="Meta de ahorro semanal"
          value={`${formatMXN(Math.max(0, savings.weeklySaved))} / ${formatMXN(savings.weeklyTarget)}`}
          subtitle={`Ahorro acumulado total: ${formatMXN(savings.totalSaved)}`}
          icon={<PiggyBank className="w-5 h-5" />}
          accent="brand"
          badge={`${savings.weeklyProgressPct}%`}
        />
      </div>

      {/* Gráficas del Dashboard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Gastos por día de la semana</h2>
              <p className="text-xs text-slate-500">
                Visualiza qué días concentran mayor gasto para equilibrar tu semana.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('estadisticas')}
              className="text-xs font-semibold text-brand-700 hover:text-brand-800 inline-flex items-center gap-1"
            >
              Más gráficas <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.dailySpending} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 12 }}
                  tickFormatter={(v) => `$${v}`}
                />
                <Tooltip
                  cursor={{ fill: '#f1f5f9' }}
                  formatter={(value: number) => [formatMXN(value), 'Gasto']}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="expenses" fill="#16a34a" radius={[8, 8, 0, 0]} maxBarSize={38} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card flex flex-col">
          <h2 className="text-base font-bold text-slate-900">Distribución de gastos</h2>
          <p className="text-xs text-slate-500 mb-3">Por categoría en la semana actual</p>

          {pieData.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10 text-slate-400">
              <p className="text-sm font-medium text-slate-600">Sin gastos esta semana aún</p>
              <p className="text-xs mt-1">Registra tu primer movimiento para ver la gráfica.</p>
            </div>
          ) : (
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 items-center gap-3">
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={72}
                      paddingAngle={3}
                    >
                      {pieData.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value: number) => formatMXN(value)}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="space-y-2 text-xs">
                {pieData.slice(0, 5).map((item) => (
                  <li key={item.name} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-slate-700 truncate">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="truncate">{item.name}</span>
                    </span>
                    <span className="font-bold text-slate-900 shrink-0">
                      {formatMXN(item.value)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Movimientos recientes y Consejos */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Movimientos recientes */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Movimientos recientes</h2>
              <p className="text-xs text-slate-500">Últimos registros guardados localmente</p>
            </div>
            <button
              type="button"
              onClick={() => setActiveSection('movimientos')}
              className="text-xs font-semibold text-brand-700 hover:text-brand-800 inline-flex items-center gap-1"
            >
              Ver todos <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="rounded-xl bg-slate-50 border border-dashed border-slate-200 p-8 text-center">
              <p className="text-sm font-semibold text-slate-700">No hay movimientos registrados</p>
              <p className="text-xs text-slate-500 mt-1">
                Agrega tu primer ingreso o gasto para comenzar a organizar tu semana.
              </p>
              <button
                type="button"
                onClick={() => openNewTransactionModal('expense')}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
              >
                <Plus className="w-4 h-4" /> Registrar primer movimiento
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentTransactions.map((tx) => (
                <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        tx.type === 'income'
                          ? 'bg-brand-50 text-brand-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {tx.type === 'income' ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {tx.description}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span
                          className={`inline-block rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${
                            tx.type === 'expense'
                              ? CATEGORY_BADGE_CLASSES[tx.category as ExpenseCategory] ??
                                'bg-slate-100 text-slate-700 border-slate-200'
                              : 'bg-brand-50 text-brand-700 border-brand-200'
                          }`}
                        >
                          {tx.category}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {formatShortDate(tx.date)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <span
                    className={`text-sm font-bold shrink-0 ${
                      tx.type === 'income' ? 'text-brand-700' : 'text-slate-900'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatMXN(tx.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Consejos personalizados */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
          <div className="flex items-center gap-2 mb-4">
            <div className="rounded-xl bg-brand-50 p-2 text-brand-700">
              <Lightbulb className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Consejos útiles para ti</h2>
              <p className="text-xs text-slate-500">Calculados con tus datos reales</p>
            </div>
          </div>

          <div className="space-y-3">
            {adviceList.map((item) => {
              const boxClass =
                item.tone === 'warning'
                  ? 'border-amber-200 bg-amber-50/60'
                  : item.tone === 'positive'
                    ? 'border-brand-200 bg-brand-50/50'
                    : 'border-slate-200 bg-slate-50/70';

              return (
                <div key={item.id} className={`rounded-xl border p-3.5 ${boxClass}`}>
                  <div className="flex items-start gap-2.5">
                    {item.tone === 'positive' && (
                      <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1">
                      <p className="text-xs font-bold text-slate-900">{item.title}</p>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.message}</p>
                      {item.actionSection && item.actionLabel && (
                        <button
                          type="button"
                          onClick={() => setActiveSection(item.actionSection!)}
                          className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-brand-700 hover:text-brand-800"
                        >
                          {item.actionLabel} <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
