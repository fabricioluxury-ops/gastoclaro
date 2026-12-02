import { ESSENTIAL_CATEGORIES } from '../data/categories';
import { AppState } from '../types';
import { computeWeeklyBudgetSummary } from './budgetEngine';
import { formatShortDate, getMonthRange, getWeekRange, isDateInRange } from './dateUtils';
import { roundCurrency } from './formatters';

export interface SavingsSummary {
  totalSaved: number;
  weeklySaved: number;
  monthlySaved: number;
  weeklyTarget: number;
  monthlyTarget: number;
  weeklyProgressPct: number;
  monthlyProgressPct: number;
  /** Monto máximo prudente a ahorrar esta semana sin descuidar necesidades básicas */
  suggestedSafeWeeklySavings: number;
  essentialSpentThisWeek: number;
  essentialProtectedReserve: number;
  canSaveSafely: boolean;
  safetyExplanation: string;
  suggestions: string[];
  evolutionSeries: { label: string; accumulated: number; delta: number }[];
}

export function computeSavingsSummary(
  state: AppState,
  referenceDate: string
): SavingsSummary {
  const weekRange = getWeekRange(referenceDate, state.budget.weekStartDay);
  const monthRange = getMonthRange(referenceDate);
  const weeklyBudget = computeWeeklyBudgetSummary(state, referenceDate);

  const sortedEntries = [...state.savingsEntries].sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  const totalSaved = roundCurrency(
    sortedEntries.reduce(
      (sum, entry) => sum + (entry.type === 'deposit' ? entry.amount : -entry.amount),
      0
    )
  );

  const weeklySaved = roundCurrency(
    sortedEntries
      .filter((e) => isDateInRange(e.date, weekRange.start, weekRange.end))
      .reduce((sum, e) => sum + (e.type === 'deposit' ? e.amount : -e.amount), 0)
  );

  const monthlySaved = roundCurrency(
    sortedEntries
      .filter((e) => isDateInRange(e.date, monthRange.start, monthRange.end))
      .reduce((sum, e) => sum + (e.type === 'deposit' ? e.amount : -e.amount), 0)
  );

  const weeklyTarget = Math.max(0, state.savingsGoal.weeklyTarget);
  const monthlyTarget = Math.max(0, state.savingsGoal.monthlyTarget);

  const weeklyProgressPct =
    weeklyTarget > 0 ? Math.min(100, Math.round((Math.max(0, weeklySaved) / weeklyTarget) * 100)) : 0;
  const monthlyProgressPct =
    monthlyTarget > 0 ? Math.min(100, Math.round((Math.max(0, monthlySaved) / monthlyTarget) * 100)) : 0;

  // Protección de necesidades básicas:
  // Calcula cuánto se ha gastado en categorías esenciales y cuánto falta del presupuesto esencial
  // proporcional a los días restantes de la semana.
  const essentialBreakdown = weeklyBudget.categoryBreakdown.filter((c) =>
    ESSENTIAL_CATEGORIES.includes(c.category)
  );

  const essentialSpentThisWeek = roundCurrency(
    essentialBreakdown.reduce((sum, c) => sum + c.spent, 0)
  );

  const remainingEssentialPlanned = roundCurrency(
    essentialBreakdown.reduce((sum, c) => sum + Math.max(0, c.limit - c.spent), 0)
  );

  // Compromisos pendientes que también deben respetarse
  const essentialProtectedReserve = roundCurrency(
    remainingEssentialPlanned + weeklyBudget.pendingCommitmentsTotal
  );

  // Excedente realmente libre después de cubrir gastos hechos + reserva esencial restante + compromisos
  const trueSurplusAfterEssentials = roundCurrency(
    weeklyBudget.grossBalance - essentialProtectedReserve
  );

  let suggestedSafeWeeklySavings = 0;
  let canSaveSafely = false;
  let safetyExplanation = '';

  if (weeklyBudget.totalWeeklyIncome <= 0) {
    safetyExplanation =
      'Configura tu ingreso semanal en "Mi presupuesto" para calcular cuánto puedes ahorrar sin afectar tus gastos básicos.';
  } else if (weeklyBudget.spendableBalance <= 0) {
    safetyExplanation =
      'Esta semana no hay margen libre tras cubrir tus gastos y compromisos pendientes. Prioriza alimentación, transporte y escuela antes de apartar ahorro.';
  } else if (trueSurplusAfterEssentials <= 20) {
    // Si ya se cubrió casi todo lo esencial y queda saldo libre en últimos días, permite un micro-ahorro prudente
    if (weekRange.daysRemaining <= 2 && weeklyBudget.spendableBalance >= 60) {
      suggestedSafeWeeklySavings = roundCurrency(
        Math.min(weeklyTarget || 50, weeklyBudget.spendableBalance * 0.25)
      );
      canSaveSafely = suggestedSafeWeeklySavings >= 10;
      safetyExplanation =
        'Estás cerrando la semana con saldo disponible después de compromisos. Puedes apartar un monto pequeño dejando margen para los últimos días.';
    } else {
      safetyExplanation =
        'Tu saldo disponible se requiere para cubrir categorías esenciales (alimentación, transporte, escuela, servicios) en los días restantes. No fuerces el ahorro esta semana.';
    }
  } else {
    canSaveSafely = true;
    const targetOrHalf =
      weeklyTarget > 0
        ? Math.min(weeklyTarget, trueSurplusAfterEssentials * 0.65)
        : trueSurplusAfterEssentials * 0.5;
    suggestedSafeWeeklySavings = Math.max(20, Math.floor(targetOrHalf / 5) * 5);
    safetyExplanation = `Después de considerar tus gastos esenciales planeados y compromisos pendientes, tienes un margen seguro estimado para ahorrar hasta ${Math.round(trueSurplusAfterEssentials)} MXN sin descuidar lo básico.`;
  }

  // Sugerencias prácticas contextuales (nunca sugieren saltarse comidas ni sacrificar lo básico)
  const suggestions: string[] = [
    'Prepara desayunos o cenas sencillas en casa (avena, huevo con verduras o frijoles) en lugar de comprar comida rápida fuera.',
    'Planea tu lista de compras semanal antes de ir al súper o mercado y revisa qué ingredientes ya tienes en tu cocina.',
    'Compara precios de básicos (arroz, frijol, huevo, pollo) entre tienditas, mercados locales y autoservicios de tu zona.',
  ];

  const foodSpent =
    weeklyBudget.categoryBreakdown.find((c) => c.category === 'Alimentación')?.spent ?? 0;
  const foodLimit =
    weeklyBudget.categoryBreakdown.find((c) => c.category === 'Alimentación')?.limit ?? 0;
  if (foodLimit > 0 && foodSpent > foodLimit * 0.85) {
    suggestions.unshift(
      'Tu gasto en alimentación está cerca o arriba de tu límite: apoya los próximos días con recetas económicas de alto rendimiento como lentejas o arroz con pollo.'
    );
  }

  const nonEssentialSpent = weeklyBudget.categoryBreakdown
    .filter((c) => c.category === 'Entretenimiento' || c.category === 'Compras')
    .reduce((s, c) => s + c.spent, 0);
  if (nonEssentialSpent > weeklyBudget.totalWeeklyIncome * 0.15) {
    suggestions.unshift(
      'Tus gastos en compras y entretenimiento superan el 15% de tu ingreso semanal; reducir gastos impulso te dará más margen para ahorrar.'
    );
  }

  if (canSaveSafely && weeklySaved < suggestedSafeWeeklySavings) {
    suggestions.push(
      `Cuando tengas excedente real, aparta primero una cantidad pequeña (por ejemplo $${Math.max(20, suggestedSafeWeeklySavings - Math.max(0, weeklySaved))} MXN) en cuanto recibas tu dinero semanal.`
    );
  }

  // Serie acumulada para gráfica
  let running = 0;
  const groupedByDate = new Map<string, number>();
  for (const entry of sortedEntries) {
    const delta = entry.type === 'deposit' ? entry.amount : -entry.amount;
    groupedByDate.set(entry.date, (groupedByDate.get(entry.date) ?? 0) + delta);
  }

  const evolutionSeries = Array.from(groupedByDate.entries()).map(([date, delta]) => {
    running = roundCurrency(running + delta);
    return {
      label: formatShortDate(date),
      accumulated: Math.max(0, running),
      delta: roundCurrency(delta),
    };
  });

  return {
    totalSaved: Math.max(0, totalSaved),
    weeklySaved,
    monthlySaved,
    weeklyTarget,
    monthlyTarget,
    weeklyProgressPct,
    monthlyProgressPct,
    suggestedSafeWeeklySavings,
    essentialSpentThisWeek,
    essentialProtectedReserve,
    canSaveSafely,
    safetyExplanation,
    suggestions: suggestions.slice(0, 5),
    evolutionSeries,
  };
}
