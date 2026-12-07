import React, { useMemo } from 'react';
import { Award, BarChart3, Download, TrendingUp, Wallet } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { StatCard } from '../components/StatCard';
import { useApp } from '../context/AppContext';
import { CATEGORY_COLORS } from '../data/categories';
import {
  computeWeeklyBudgetSummary,
  computeWeeklyHistory,
} from '../utils/budgetEngine';
import { formatMXN, roundCurrency } from '../utils/formatters';
import { computeSavingsSummary } from '../utils/savingsEngine';
import { exportTransactionsToCSV } from '../utils/storage';

export const Statistics: React.FC = () => {
  const { state, today, notify } = useApp();

  const currentWeek = useMemo(() => computeWeeklyBudgetSummary(state, today), [state, today]);
  const weeklyHistory = useMemo(
    () =>
      computeWeeklyHistory(
        state.transactions,
        state.budget.weeklyIncome,
        state.budget.weekStartDay,
        today,
        4
      ),
    [state.transactions, state.budget.weeklyIncome, state.budget.weekStartDay, today]
  );
  const savings = useMemo(() => computeSavingsSummary(state, today), [state, today]);

  const allTimeStats = useMemo(() => {
    const totalTxIncome = roundCurrency(
      state.transactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0)
    );
    const totalTxExpenses = roundCurrency(
      state.transactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
    );

    const byCategory = new Map<string, number>();
    for (const tx of state.transactions) {
      if (tx.type !== 'expense') continue;
      byCategory.set(tx.category, roundCurrency((byCategory.get(tx.category) ?? 0) + tx.amount));
    }
    const categoryArray = Array.from(byCategory.entries())
      .map(([name, value]) => ({
        name,
        value,
        color: CATEGORY_COLORS[name as keyof typeof CATEGORY_COLORS] ?? '#64748b',
        pct: totalTxExpenses > 0 ? Math.round((value / totalTxExpenses) * 100) : 0,
      }))
      .sort((a, b) => b.value - a.value);

    return {
      totalTxIncome,
      totalTxExpenses,
      categoryArray,
      topCategory: categoryArray[0] ?? null,
    };
  }, [state.transactions]);

  const weeklyCategoryBars = useMemo(
    () =>
      currentWeek.categoryBreakdown
        .filter((c) => c.spent > 0)
        .sort((a, b) => b.spent - a.spent)
        .map((c) => ({
          name: c.category,
          spent: c.spent,
          limit: c.limit,
          color: CATEGORY_COLORS[c.category] ?? '#16a34a',
        })),
    [currentWeek.categoryBreakdown]
  );

  const handleDownloadCSV = () => {
    const csv = exportTransactionsToCSV(state);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `gastoclaro_movimientos_${today}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    notify('Archivo CSV descargado.', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Estadísticas y análisis
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Compara tus semanas, identifica en qué categoría gastas más y observa tu ahorro.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadCSV}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 shadow-card"
        >
          <Download className="w-4 h-4 text-brand-600" />
          Exportar historial (CSV)
        </button>
      </div>

      {/* KPIs de análisis */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Gastos de esta semana"
          value={formatMXN(currentWeek.weeklyExpenses)}
          subtitle={`Límite semanal: ${formatMXN(currentWeek.weeklyExpenseLimit)}`}
          icon={<BarChart3 className="w-5 h-5" />}
          accent="amber"
        />
        <StatCard
          label="Ingresos de esta semana"
          value={formatMXN(currentWeek.totalWeeklyIncome)}
          subtitle="Base semanal + ingresos extra"
          icon={<Wallet className="w-5 h-5" />}
          accent="brand"
        />
        <StatCard
          label="Mayor categoría histórica"
          value={allTimeStats.topCategory ? allTimeStats.topCategory.name : 'Sin datos'}
          subtitle={
            allTimeStats.topCategory
              ? `${formatMXN(allTimeStats.topCategory.value)} (${allTimeStats.topCategory.pct}% del total)`
              : 'Registra gastos para analizar'
          }
          icon={<Award className="w-5 h-5" />}
          accent="sky"
        />
        <StatCard
          label="Ahorro acumulado"
          value={formatMXN(savings.totalSaved)}
          subtitle={`${state.savingsEntries.length} movimiento(s) de ahorro`}
          icon={<TrendingUp className="w-5 h-5" />}
          accent="brand"
        />
      </div>

      {/* Comparación entre semanas */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
        <h2 className="text-base font-bold text-slate-900">
          Comparación entre semanas (últimas 4 semanas)
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Ingresos semanales estimados (base + extras) frente a gastos reales registrados
        </p>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeklyHistory} margin={{ top: 10, right: 12, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis
                dataKey="weekLabel"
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
                formatter={(value: number, name: string) => [
                  formatMXN(value),
                  name === 'income' ? 'Ingresos' : 'Gastos',
                ]}
                contentStyle={{
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0',
                  fontSize: '12px',
                }}
              />
              <Legend
                formatter={(val) => (val === 'income' ? 'Ingresos' : 'Gastos')}
                wrapperStyle={{ fontSize: '12px' }}
              />
              <Bar dataKey="income" fill="#16a34a" radius={[6, 6, 0, 0]} maxBarSize={36} />
              <Bar dataKey="expenses" fill="#f59e0b" radius={[6, 6, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Resumen de gastos por categoría (semana actual) */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Resumen de gastos por categoría (esta semana)
            </h2>
            <p className="text-xs text-slate-500">
              Identifica rápidamente en qué rubros se concentra tu gasto de la semana actual
            </p>
          </div>
          <span className="text-xs font-bold text-slate-700 bg-slate-100 rounded-full px-3 py-1 self-start sm:self-center">
            Total semana: {formatMXN(currentWeek.weeklyExpenses)}
          </span>
        </div>

        {weeklyCategoryBars.length === 0 ? (
          <div className="h-44 flex items-center justify-center text-xs text-slate-400">
            Sin gastos registrados en la semana actual.
          </div>
        ) : (
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={weeklyCategoryBars}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 20, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis
                  type="number"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 12 }}
                  tickFormatter={(v) => `$${v}`}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={118}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#334155', fontSize: 12, fontWeight: 600 }}
                />
                <Tooltip
                  formatter={(value: number) => [formatMXN(value), 'Gastado esta semana']}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="spent" radius={[0, 8, 8, 0]} maxBarSize={26} animationDuration={350}>
                  {weeklyCategoryBars.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Distribución histórica y evolución de ahorro */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
          <h2 className="text-base font-bold text-slate-900">
            Distribución histórica por categoría
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Total acumulado de gastos: {formatMXN(allTimeStats.totalTxExpenses)}
          </p>

          {allTimeStats.categoryArray.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-slate-400">
              No hay gastos registrados todavía.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={allTimeStats.categoryArray}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={78}
                      paddingAngle={2}
                      animationDuration={350}
                    >
                      {allTimeStats.categoryArray.map((item) => (
                        <Cell key={item.name} fill={item.color} />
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
                {allTimeStats.categoryArray.map((cat) => (
                  <li key={cat.name} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 truncate text-slate-700">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="truncate">{cat.name}</span>
                    </span>
                    <span className="font-bold text-slate-900 shrink-0">
                      {formatMXN(cat.value)} ({cat.pct}%)
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
          <h2 className="text-base font-bold text-slate-900">Evolución del ahorro</h2>
          <p className="text-xs text-slate-500 mb-4">Comportamiento del fondo de ahorro</p>

          {savings.evolutionSeries.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-xs text-slate-400">
              Registra aportes en Plan de ahorro para ver la evolución.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={savings.evolutionSeries}
                  margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="statsSavings" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#16a34a" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#16a34a" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="label" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
                  <Tooltip
                    formatter={(value: number) => [formatMXN(value), 'Acumulado']}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="accumulated"
                    stroke="#16a34a"
                    strokeWidth={2.5}
                    fill="url(#statsSavings)"
                    animationDuration={350}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
