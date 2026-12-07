import { EXPENSE_CATEGORIES } from '../data/categories';
import { AppState, ExpenseCategory, Transaction, TransactionCategory, TransactionType } from '../types';
import {
  addDays,
  formatShortDate,
  getShortWeekdayLabel,
  getWeekRange,
  isDateInRange,
  isValidLocalDate,
  WeekRange,
} from './dateUtils';
import { roundCurrency } from './formatters';

export interface CategoryBudgetStatus {
  category: ExpenseCategory;
  spent: number;
  limit: number;
  remaining: number;
  usagePct: number;
  status: 'ok' | 'warning' | 'danger';
}

export interface DailySpendingPoint {
  date: string;
  label: string;
  expenses: number;
  income: number;
}

export interface WeeklyBudgetSummary {
  weekRange: WeekRange;
  baseWeeklyIncome: number;
  additionalWeeklyIncome: number;
  totalWeeklyIncome: number;
  weeklyExpenseLimit: number;
  weeklyExpenses: number;
  /** Saldo bruto = Ingresos totales de la semana - Gastos de la semana */
  grossBalance: number;
  /** Restante respecto al límite semanal de gasto */
  budgetRemaining: number;
  /** Compromisos pendientes dentro de la semana (no pagados aún) */
  pendingCommitmentsTotal: number;
  pendingCommitmentsCount: number;
  /** Dinero realmente disponible para gastar libremente descontando compromisos */
  spendableBalance: number;
  /** Cuota diaria sugerida para los días restantes de la semana */
  dailyRecommendedSpend: number;
  /** Porcentaje del presupuesto semanal utilizado */
  usagePct: number;
  alertLevel: 'ok' | 'warning' | 'danger';
  categoryBreakdown: CategoryBudgetStatus[];
  dailySpending: DailySpendingPoint[];
  topCategory: CategoryBudgetStatus | null;
}

export interface WeeklyComparisonPoint {
  weekLabel: string;
  start: string;
  end: string;
  income: number;
  expenses: number;
  balance: number;
}

export interface TransactionValidationResult {
  valid: boolean;
  errors: Partial<Record<'amount' | 'description' | 'category' | 'date', string>>;
}

export function validateTransactionInput(input: {
  type: TransactionType;
  amount: number | string;
  category: TransactionCategory | string;
  description: string;
  date: string;
}): TransactionValidationResult {
  const errors: TransactionValidationResult['errors'] = {};

  if (typeof input.amount === 'string') {
    const trimmed = input.amount.trim();
    if (!trimmed) {
      errors.amount = 'Ingresa una cantidad en pesos mexicanos.';
    } else if (!/^-?\d+(\.\d{1,2})?$/.test(trimmed)) {
      errors.amount = 'Ingresa solo números válidos (ej. 150 o 45.50), sin letras ni símbolos.';
    } else {
      const numericAmount = Number(trimmed);
      if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
        errors.amount = 'La cantidad debe ser mayor a $0.00 MXN.';
      } else if (numericAmount > 500000) {
        errors.amount = 'La cantidad parece demasiado alta; verifica el monto.';
      }
    }
  } else {
    if (!Number.isFinite(input.amount) || input.amount <= 0) {
      errors.amount = 'La cantidad debe ser mayor a $0.00 MXN.';
    } else if (input.amount > 500000) {
      errors.amount = 'La cantidad parece demasiado alta; verifica el monto.';
    }
  }

  if (!input.description || input.description.trim().length < 2) {
    errors.description = 'Escribe una descripción breve (mínimo 2 caracteres).';
  } else if (input.description.trim().length > 100) {
    errors.description = 'La descripción no debe exceder 100 caracteres.';
  }

  if (!input.category || input.category.trim().length === 0) {
    errors.category = 'Selecciona una categoría.';
  }

  if (!isValidLocalDate(input.date)) {
    errors.date = 'Selecciona una fecha calendario válida.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function computeWeeklyBudgetSummary(
  state: AppState,
  referenceDate: string
): WeeklyBudgetSummary {
  const weekRange = getWeekRange(referenceDate, state.budget.weekStartDay);
  const weekTransactions = state.transactions.filter((t) =>
    isDateInRange(t.date, weekRange.start, weekRange.end)
  );

  const additionalWeeklyIncome = roundCurrency(
    weekTransactions
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0)
  );

  const baseWeeklyIncome = roundCurrency(Math.max(0, state.budget.weeklyIncome));
  const totalWeeklyIncome = roundCurrency(baseWeeklyIncome + additionalWeeklyIncome);

  const weeklyExpenses = roundCurrency(
    weekTransactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0)
  );

  const weeklyExpenseLimit = roundCurrency(
    state.budget.weeklyExpenseLimit > 0 ? state.budget.weeklyExpenseLimit : totalWeeklyIncome
  );

  const grossBalance = roundCurrency(totalWeeklyIncome - weeklyExpenses);
  const budgetRemaining = roundCurrency(weeklyExpenseLimit - weeklyExpenses);

  // Compromisos pendientes que corresponden a la semana actual o vencen antes del fin de semana
  const activePendingCommitments = state.commitments.filter(
    (c) => !c.paid && c.dueDate <= weekRange.end
  );
  const pendingCommitmentsTotal = roundCurrency(
    activePendingCommitments.reduce((sum, c) => sum + c.amount, 0)
  );

  // El disponible real toma en cuenta tanto el saldo real de ingresos como el límite de gasto,
  // eligiendo el menor margen para no prometer dinero ya comprometido o fuera del límite.
  const effectiveMargin = Math.min(grossBalance, budgetRemaining);
  const spendableBalance = roundCurrency(effectiveMargin - pendingCommitmentsTotal);

  const dailyRecommendedSpend =
    spendableBalance > 0
      ? roundCurrency(spendableBalance / Math.max(1, weekRange.daysRemaining))
      : 0;

  const usagePct =
    weeklyExpenseLimit > 0
      ? Math.round((weeklyExpenses / weeklyExpenseLimit) * 1000) / 10
      : weeklyExpenses > 0
        ? 100
        : 0;

  let alertLevel: 'ok' | 'warning' | 'danger' = 'ok';
  if (usagePct >= 100 || spendableBalance < 0) {
    alertLevel = 'danger';
  } else if (usagePct >= 75) {
    alertLevel = 'warning';
  }

  const categoryBreakdown: CategoryBudgetStatus[] = EXPENSE_CATEGORIES.map((category) => {
    const spent = roundCurrency(
      weekTransactions
        .filter((t) => t.type === 'expense' && t.category === category)
        .reduce((sum, t) => sum + t.amount, 0)
    );
    const limit = roundCurrency(Math.max(0, state.budget.categoryLimits[category] ?? 0));
    const remaining = roundCurrency(limit - spent);
    const catPct =
      limit > 0 ? Math.round((spent / limit) * 1000) / 10 : spent > 0 ? 100 : 0;

    let status: 'ok' | 'warning' | 'danger' = 'ok';
    if (limit > 0 && spent > limit) {
      status = 'danger';
    } else if (limit > 0 && catPct >= 80) {
      status = 'warning';
    } else if (limit === 0 && spent > 0) {
      status = 'warning';
    }

    return {
      category,
      spent,
      limit,
      remaining,
      usagePct: catPct,
      status,
    };
  });

  const nonZeroCategories = categoryBreakdown
    .filter((c) => c.spent > 0)
    .sort((a, b) => b.spent - a.spent);
  const topCategory = nonZeroCategories.length > 0 ? nonZeroCategories[0] : null;

  const dailySpending: DailySpendingPoint[] = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(weekRange.start, i);
    const dayTx = weekTransactions.filter((t) => t.date === date);
    return {
      date,
      label: getShortWeekdayLabel(date),
      expenses: roundCurrency(
        dayTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
      ),
      income: roundCurrency(
        dayTx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0)
      ),
    };
  });

  return {
    weekRange,
    baseWeeklyIncome,
    additionalWeeklyIncome,
    totalWeeklyIncome,
    weeklyExpenseLimit,
    weeklyExpenses,
    grossBalance,
    budgetRemaining,
    pendingCommitmentsTotal,
    pendingCommitmentsCount: activePendingCommitments.length,
    spendableBalance,
    dailyRecommendedSpend,
    usagePct,
    alertLevel,
    categoryBreakdown,
    dailySpending,
    topCategory,
  };
}

export function computeWeeklyHistory(
  transactions: Transaction[],
  baseWeeklyIncome: number,
  weekStartDay: AppState['budget']['weekStartDay'],
  referenceDate: string,
  weeksCount = 4
): WeeklyComparisonPoint[] {
  const currentRange = getWeekRange(referenceDate, weekStartDay);
  const points: WeeklyComparisonPoint[] = [];

  for (let offset = weeksCount - 1; offset >= 0; offset--) {
    const start = addDays(currentRange.start, -7 * offset);
    const end = addDays(start, 6);
    const weekTx = transactions.filter((t) => isDateInRange(t.date, start, end));

    const extraIncome = weekTx
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const expenses = weekTx
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);

    // Si en semanas pasadas hay movimientos o es la semana actual, incluye el ingreso base semanal
    const hasActivity = weekTx.length > 0 || offset === 0;
    const income = roundCurrency((hasActivity ? baseWeeklyIncome : 0) + extraIncome);
    const cleanExpenses = roundCurrency(expenses);

    points.push({
      weekLabel: offset === 0 ? 'Esta semana' : `${formatShortDate(start)}`,
      start,
      end,
      income,
      expenses: cleanExpenses,
      balance: roundCurrency(income - cleanExpenses),
    });
  }

  return points;
}
