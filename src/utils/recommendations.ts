import { AppState, Recommendation } from '../types';
import { computeWeeklyBudgetSummary } from './budgetEngine';
import { addDays, isDateInRange } from './dateUtils';
import { formatMXN } from './formatters';
import { computeSavingsSummary } from './savingsEngine';

/**
 * Motor determinístico de consejos personalizados basado en los registros reales del usuario.
 */
export function generatePersonalizedAdvice(
  state: AppState,
  referenceDate: string
): Recommendation[] {
  const current = computeWeeklyBudgetSummary(state, referenceDate);
  const prevStart = addDays(current.weekRange.start, -7);
  const prevEnd = addDays(current.weekRange.end, -7);

  const prevExpenses = state.transactions.filter(
    (t) => t.type === 'expense' && isDateInRange(t.date, prevStart, prevEnd)
  );

  const advice: Recommendation[] = [];

  // 1. Comparación de Alimentación vs semana anterior
  const currFood =
    current.categoryBreakdown.find((c) => c.category === 'Alimentación')?.spent ?? 0;
  const prevFood = prevExpenses
    .filter((t) => t.category === 'Alimentación')
    .reduce((s, t) => s + t.amount, 0);

  if (prevFood > 0 && currFood > prevFood * 1.15) {
    const diffPct = Math.round(((currFood - prevFood) / prevFood) * 100);
    advice.push({
      id: 'food-up',
      tone: 'warning',
      title: 'Gasto en alimentación más alto que la semana pasada',
      message: `Esta semana has gastado ${diffPct}% más en Alimentación (${formatMXN(currFood)} vs ${formatMXN(prevFood)}). Revisa las recetas económicas para equilibrar los próximos días.`,
      actionSection: 'alimentacion',
      actionLabel: 'Ver comidas económicas',
    });
  } else if (currFood > 0 && prevFood > 0 && currFood <= prevFood) {
    advice.push({
      id: 'food-ok',
      tone: 'positive',
      title: 'Buen control en alimentación',
      message: `Llevas ${formatMXN(currFood)} en Alimentación, igual o por debajo de la semana anterior (${formatMXN(prevFood)}).`,
    });
  }

  // 2. Presupuesto restante vs días restantes
  const daysLeft = current.weekRange.daysRemaining;
  if (current.spendableBalance <= 0 && current.totalWeeklyIncome > 0) {
    advice.push({
      id: 'over-budget',
      tone: 'warning',
      title: 'Margen semanal agotado o comprometido',
      message:
        current.pendingCommitmentsTotal > 0
          ? `Tienes ${formatMXN(current.pendingCommitmentsTotal)} en compromisos pendientes y tu saldo libre quedó en ${formatMXN(current.spendableBalance)}. Evita gastos no esenciales en los próximos ${daysLeft} días.`
          : `Has alcanzado tu presupuesto de esta semana. Revisa tus movimientos para identificar qué categoría impulsó el gasto.`,
      actionSection: 'presupuesto',
      actionLabel: 'Revisar presupuesto',
    });
  } else if (current.totalWeeklyIncome > 0) {
    advice.push({
      id: 'daily-pace',
      tone: 'info',
      title: `Cobertura para los próximos ${daysLeft} ${daysLeft === 1 ? 'día' : 'días'}`,
      message: `Tu disponible real de ${formatMXN(current.spendableBalance)} debe cubrir ${daysLeft} ${daysLeft === 1 ? 'día restante' : 'días restantes'} (${formatMXN(current.dailyRecommendedSpend)} por día).`,
      actionSection: 'presupuesto',
      actionLabel: 'Ver detalle semanal',
    });
  }

  // 3. Compromisos pendientes
  if (current.pendingCommitmentsCount > 0) {
    advice.push({
      id: 'pending-commitments',
      tone: 'tip',
      title: `${current.pendingCommitmentsCount} ${current.pendingCommitmentsCount === 1 ? 'compromiso pendiente' : 'compromisos pendientes'}`,
      message: `Recuerda apartar ${formatMXN(current.pendingCommitmentsTotal)} para tus pagos pendientes de esta semana antes de disponer del resto.`,
      actionSection: 'presupuesto',
      actionLabel: 'Gestionar compromisos',
    });
  }

  // 4. Estado general dentro del presupuesto
  if (current.weeklyExpenses > 0 && current.usagePct <= 75 && current.spendableBalance > 0) {
    advice.push({
      id: 'within-budget',
      tone: 'positive',
      title: 'Vas dentro de tu presupuesto semanal',
      message: `Has utilizado ${current.usagePct}% de tu límite semanal (${formatMXN(current.weeklyExpenses)} de ${formatMXN(current.weeklyExpenseLimit)}).`,
    });
  }

  // 5. Planificación de comidas / ahorro
  const savings = computeSavingsSummary(state, referenceDate);
  if (savings.canSaveSafely && savings.weeklySaved < savings.suggestedSafeWeeklySavings) {
    advice.push({
      id: 'safe-save',
      tone: 'tip',
      title: 'Oportunidad de ahorro seguro',
      message: `Tu flujo actual permite apartar alrededor de ${formatMXN(savings.suggestedSafeWeeklySavings)} esta semana sin comprometer tus necesidades básicas.`,
      actionSection: 'ahorro',
      actionLabel: 'Ir al Plan de ahorro',
    });
  }

  if (state.shoppingList.length === 0) {
    advice.push({
      id: 'meal-plan-tip',
      tone: 'tip',
      title: 'Organiza tus compras de la semana',
      message:
        'Podrías planificar 3 o 4 comidas económicas desde la sección Alimentación para armar tu lista de compras y evitar compras repetidas.',
      actionSection: 'alimentacion',
      actionLabel: 'Planificar comidas',
    });
  }

  return advice.slice(0, 4);
}
