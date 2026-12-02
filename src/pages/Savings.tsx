import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Lightbulb,
  PiggyBank,
  ShieldCheck,
  Target,
  Trash2,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { formatReadableDate } from '../utils/dateUtils';
import { formatMXN } from '../utils/formatters';
import { computeSavingsSummary } from '../utils/savingsEngine';

export const Savings: React.FC = () => {
  const { state, today, updateSavingsGoal, addSavingsEntry, deleteSavingsEntry, notify } =
    useApp();

  const summary = useMemo(() => computeSavingsSummary(state, today), [state, today]);

  const [goalName, setGoalName] = useState(state.savingsGoal.goalName);
  const [weeklyTarget, setWeeklyTarget] = useState(String(state.savingsGoal.weeklyTarget));
  const [monthlyTarget, setMonthlyTarget] = useState(String(state.savingsGoal.monthlyTarget));

  const [entryType, setEntryType] = useState<'deposit' | 'withdrawal'>('deposit');
  const [entryAmount, setEntryAmount] = useState('');
  const [entryNote, setEntryNote] = useState('');
  const [entryDate, setEntryDate] = useState(today);

  useEffect(() => {
    setGoalName(state.savingsGoal.goalName);
    setWeeklyTarget(String(state.savingsGoal.weeklyTarget));
    setMonthlyTarget(String(state.savingsGoal.monthlyTarget));
  }, [state.savingsGoal]);

  const handleSaveGoals = (e: React.FormEvent) => {
    e.preventDefault();
    const w = Number(weeklyTarget);
    const m = Number(monthlyTarget);
    if (!Number.isFinite(w) || w < 0 || !Number.isFinite(m) || m < 0) {
      notify('Las metas de ahorro deben ser cantidades válidas iguales o mayores a $0.', 'error');
      return;
    }
    updateSavingsGoal({
      goalName: goalName.trim() || 'Mi ahorro estudiantil',
      weeklyTarget: w,
      monthlyTarget: m,
    });
  };

  const handleAddSavings = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(entryAmount);
    if (!Number.isFinite(num) || num <= 0) {
      notify('Ingresa un monto mayor a $0 MXN.', 'error');
      return;
    }
    if (entryType === 'withdrawal' && num > summary.totalSaved) {
      notify(
        `No puedes retirar ${formatMXN(num)} porque tu ahorro acumulado es ${formatMXN(summary.totalSaved)}.`,
        'error'
      );
      return;
    }

    addSavingsEntry({
      type: entryType,
      amount: num,
      note:
        entryNote.trim() ||
        (entryType === 'deposit' ? 'Aporte al ahorro semanal' : 'Uso de fondo de ahorro'),
      date: entryDate || today,
    });
    setEntryAmount('');
    setEntryNote('');
  };

  const sortedEntries = useMemo(
    () =>
      [...state.savingsEntries].sort(
        (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
      ),
    [state.savingsEntries]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Plan de ahorro inteligente
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Ahorra pequeñas cantidades según tu margen real, protegiendo siempre alimentación,
          transporte y escuela.
        </p>
      </div>

      {/* Tarjetas de progreso */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-brand-200 bg-brand-50/50 p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-brand-800">
              Ahorro acumulado total
            </span>
            <PiggyBank className="w-5 h-5 text-brand-700" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">
            {formatMXN(summary.totalSaved)}
          </p>
          <p className="mt-1 text-xs text-slate-600">{state.savingsGoal.goalName}</p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Meta semanal
            </span>
            <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700">
              {summary.weeklyProgressPct}%
            </span>
          </div>
          <p className="mt-2 text-xl font-extrabold text-slate-900">
            {formatMXN(Math.max(0, summary.weeklySaved))}{' '}
            <span className="text-sm font-semibold text-slate-400">
              / {formatMXN(summary.weeklyTarget)}
            </span>
          </p>
          <div className="mt-3 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-brand-600 transition-all duration-500"
              style={{ width: `${summary.weeklyProgressPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Meta mensual
            </span>
            <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-bold text-sky-700">
              {summary.monthlyProgressPct}%
            </span>
          </div>
          <p className="mt-2 text-xl font-extrabold text-slate-900">
            {formatMXN(Math.max(0, summary.monthlySaved))}{' '}
            <span className="text-sm font-semibold text-slate-400">
              / {formatMXN(summary.monthlyTarget)}
            </span>
          </p>
          <div className="mt-3 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-sky-600 transition-all duration-500"
              style={{ width: `${summary.monthlyProgressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Diagnóstico inteligente de capacidad de ahorro */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div
              className={`rounded-xl p-2.5 shrink-0 ${
                summary.canSaveSafely
                  ? 'bg-brand-50 text-brand-700'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Capacidad segura de ahorro esta semana:{' '}
                <span className="text-brand-700">
                  {formatMXN(summary.suggestedSafeWeeklySavings)}
                </span>
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                {summary.safetyExplanation}
              </p>
              <p className="text-[11px] text-slate-400 mt-1.5">
                Gastos esenciales ya realizados: {formatMXN(summary.essentialSpentThisWeek)} · Reserva
                protegida restante (esenciales + compromisos):{' '}
                {formatMXN(summary.essentialProtectedReserve)}
              </p>
            </div>
          </div>

          {summary.canSaveSafely && summary.suggestedSafeWeeklySavings > 0 && (
            <button
              type="button"
              onClick={() => {
                setEntryType('deposit');
                setEntryAmount(String(summary.suggestedSafeWeeklySavings));
                setEntryNote('Aporte sugerido según margen seguro');
              }}
              className="shrink-0 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-700"
            >
              Usar monto sugerido ({formatMXN(summary.suggestedSafeWeeklySavings)})
            </button>
          )}
        </div>
      </div>

      {/* Formularios: Registrar ahorro y Configurar metas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleAddSavings}
          className="lg:col-span-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card space-y-4"
        >
          <h2 className="text-base font-bold text-slate-900">Registrar movimiento de ahorro</h2>

          <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setEntryType('deposit')}
              className={`rounded-lg py-2 text-xs font-bold flex items-center justify-center gap-1.5 ${
                entryType === 'deposit' ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600'
              }`}
            >
              <ArrowDownLeft className="w-4 h-4" /> Guardar ahorro
            </button>
            <button
              type="button"
              onClick={() => setEntryType('withdrawal')}
              className={`rounded-lg py-2 text-xs font-bold flex items-center justify-center gap-1.5 ${
                entryType === 'withdrawal' ? 'bg-white text-amber-700 shadow-sm' : 'text-slate-600'
              }`}
            >
              <ArrowUpRight className="w-4 h-4" /> Usar ahorro
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Monto (MXN)
              </label>
              <input
                type="number"
                min="1"
                step="1"
                placeholder="Ej. 50"
                value={entryAmount}
                onChange={(e) => setEntryAmount(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Fecha</label>
              <input
                type="date"
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nota</label>
            <input
              type="text"
              placeholder="Ej. Lo que ahorré cocinando en casa esta semana"
              value={entryNote}
              onChange={(e) => setEntryNote(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
          >
            {entryType === 'deposit' ? 'Registrar ahorro' : 'Registrar retiro'}
          </button>
        </form>

        <form
          onSubmit={handleSaveGoals}
          className="lg:col-span-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card space-y-4"
        >
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-brand-600" />
            <h2 className="text-base font-bold text-slate-900">Configurar metas de ahorro</h2>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nombre o propósito de tu ahorro
            </label>
            <input
              type="text"
              value={goalName}
              onChange={(e) => setGoalName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Meta semanal (MXN)
              </label>
              <input
                type="number"
                min="0"
                step="10"
                value={weeklyTarget}
                onChange={(e) => setWeeklyTarget(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Meta mensual (MXN)
              </label>
              <input
                type="number"
                min="0"
                step="20"
                value={monthlyTarget}
                onChange={(e) => setMonthlyTarget(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm font-semibold"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Guardar metas
          </button>
        </form>
      </div>

      {/* Evolución y recomendaciones */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
          <h2 className="text-base font-bold text-slate-900">Evolución del ahorro acumulado</h2>
          <p className="text-xs text-slate-500 mb-4">Crecimiento neto de tus aportes en el tiempo</p>

          {summary.evolutionSeries.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-xs text-slate-400">
              Registra tu primer aporte para visualizar la gráfica.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={summary.evolutionSeries}
                  margin={{ top: 8, right: 8, left: -14, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="savingsFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#16a34a" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#16a34a" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="label" tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${v}`} />
                  <Tooltip
                    formatter={(value: number) => [formatMXN(value), 'Ahorro acumulado']}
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
                    fill="url(#savingsFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
          <div className="flex items-center gap-2 mb-3">
            <Lightbulb className="w-4 h-4 text-brand-700" />
            <h2 className="text-base font-bold text-slate-900">Recomendaciones para ahorrar mejor</h2>
          </div>
          <ul className="space-y-2.5">
            {summary.suggestions.map((tip, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 rounded-xl bg-slate-50 border border-slate-100 p-3 text-xs text-slate-700 leading-relaxed"
              >
                <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Historial de ahorro */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card">
        <h2 className="text-base font-bold text-slate-900 mb-3">Historial de movimientos de ahorro</h2>
        {sortedEntries.length === 0 ? (
          <p className="text-xs text-slate-500">Aún no hay aportes o retiros de ahorro.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {sortedEntries.map((entry) => (
              <div key={entry.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{entry.note}</p>
                  <p className="text-xs text-slate-500">{formatReadableDate(entry.date)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`text-sm font-extrabold ${
                      entry.type === 'deposit' ? 'text-brand-700' : 'text-amber-700'
                    }`}
                  >
                    {entry.type === 'deposit' ? '+' : '-'}
                    {formatMXN(entry.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteSavingsEntry(entry.id)}
                    aria-label="Eliminar movimiento de ahorro"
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
