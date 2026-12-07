import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from '../data/categories';
import { createDemoState, createEmptyState } from '../data/demoData';
import { AppState, BudgetConfig, CategoryLimits, Transaction, TransactionCategory } from '../types';
import { isValidLocalDate } from './dateUtils';
import { generateId, roundCurrency } from './formatters';

export const STORAGE_KEY = 'gastoclaro_state_v1';

const ALL_VALID_CATEGORIES = new Set<string>([
  ...EXPENSE_CATEGORIES,
  ...INCOME_CATEGORIES,
]);

/**
 * Carga el estado desde localStorage con manejo tolerante a errores o datos corruptos.
 * Si es la primera visita del usuario, inicializa con datos de ejemplo realistas
 * (que el usuario puede reiniciar a blanco en cualquier momento desde Configuración o el banner).
 */
export function loadAppState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createDemoState();
      saveAppState(initial);
      return initial;
    }

    const parsed = JSON.parse(raw) as Partial<AppState>;
    const fallback = createEmptyState();

    return {
      ...fallback,
      ...parsed,
      profile: {
        ...fallback.profile,
        ...(parsed.profile ?? {}),
        selectedZone: parsed.profile?.selectedZone ?? fallback.profile.selectedZone,
      },
      budget: {
        ...fallback.budget,
        ...(parsed.budget ?? {}),
        categoryLimits: {
          ...fallback.budget.categoryLimits,
          ...(parsed.budget?.categoryLimits ?? {}),
        },
      },
      savingsGoal: {
        ...fallback.savingsGoal,
        ...(parsed.savingsGoal ?? {}),
      },
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      commitments: Array.isArray(parsed.commitments) ? parsed.commitments : [],
      savingsEntries: Array.isArray(parsed.savingsEntries) ? parsed.savingsEntries : [],
      shoppingList: Array.isArray(parsed.shoppingList) ? parsed.shoppingList : [],
      customPrices: Array.isArray(parsed.customPrices) ? parsed.customPrices : [],
    };
  } catch {
    return createEmptyState();
  }
}

export function saveAppState(state: AppState): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function exportTransactionsToCSV(state: AppState): string {
  const header = ['Fecha', 'Tipo', 'Categoría', 'Descripción', 'Monto (MXN)'];
  const rows = [...state.transactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((tx) => [
      tx.date,
      tx.type === 'income' ? 'Ingreso' : 'Gasto',
      tx.category,
      `"${tx.description.replace(/"/g, '""')}"`,
      tx.amount.toFixed(2),
    ]);

  return [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
}

export function exportTransactionsToJSON(state: AppState): string {
  return JSON.stringify(
    {
      kind: 'gastoclaro_transactions',
      version: 1,
      exportedAt: new Date().toISOString(),
      transactions: state.transactions,
    },
    null,
    2
  );
}

export function exportBudgetConfigToJSON(state: AppState): string {
  return JSON.stringify(
    {
      kind: 'gastoclaro_budget',
      version: 1,
      exportedAt: new Date().toISOString(),
      budget: state.budget,
      savingsGoal: state.savingsGoal,
    },
    null,
    2
  );
}

export type BackupParseResult =
  | {
      ok: true;
      kindLabel: string;
      summaryText: string;
      nextState: AppState;
    }
  | {
      ok: false;
      error: string;
    };

function validateTransactionList(rawList: unknown): {
  valid: boolean;
  transactions: Transaction[];
  error?: string;
} {
  if (!Array.isArray(rawList)) {
    return { valid: false, transactions: [], error: 'La lista de movimientos no tiene un formato válido.' };
  }

  const sanitized: Transaction[] = [];
  for (let i = 0; i < rawList.length; i++) {
    const item = rawList[i] as Record<string, unknown>;
    if (!item || typeof item !== 'object') {
      return { valid: false, transactions: [], error: `El movimiento #${i + 1} está dañado.` };
    }

    const type = item.type;
    if (type !== 'income' && type !== 'expense') {
      return {
        valid: false,
        transactions: [],
        error: `El movimiento #${i + 1} tiene un tipo inválido (debe ser ingreso o gasto).`,
      };
    }

    const amount = Number(item.amount);
    if (!Number.isFinite(amount) || amount <= 0 || amount > 500000) {
      return {
        valid: false,
        transactions: [],
        error: `El movimiento #${i + 1} tiene un monto inválido.`,
      };
    }

    const description = typeof item.description === 'string' ? item.description.trim() : '';
    if (description.length < 2) {
      return {
        valid: false,
        transactions: [],
        error: `El movimiento #${i + 1} tiene una descripción vacía o muy corta.`,
      };
    }

    const date = typeof item.date === 'string' ? item.date.trim() : '';
    if (!isValidLocalDate(date)) {
      return {
        valid: false,
        transactions: [],
        error: `El movimiento #${i + 1} contiene una fecha inválida (${date || 'vacía'}).`,
      };
    }

    const category = typeof item.category === 'string' ? item.category.trim() : '';
    if (!ALL_VALID_CATEGORIES.has(category)) {
      return {
        valid: false,
        transactions: [],
        error: `El movimiento #${i + 1} usa una categoría desconocida (${category || 'vacía'}).`,
      };
    }

    sanitized.push({
      id: typeof item.id === 'string' && item.id.trim() ? item.id : generateId('tx'),
      type,
      amount: roundCurrency(amount),
      category: category as TransactionCategory,
      description: description.slice(0, 100),
      date,
      createdAt:
        typeof item.createdAt === 'string' && item.createdAt
          ? item.createdAt
          : new Date().toISOString(),
    });
  }

  return { valid: true, transactions: sanitized };
}

function validateBudgetObject(rawBudget: unknown, fallback: BudgetConfig): BudgetConfig | null {
  if (!rawBudget || typeof rawBudget !== 'object') return null;
  const b = rawBudget as Record<string, unknown>;
  const weeklyIncome = Number(b.weeklyIncome);
  const weeklyExpenseLimit = Number(b.weeklyExpenseLimit);
  const weekStartDay = Number(b.weekStartDay);

  if (
    !Number.isFinite(weeklyIncome) ||
    weeklyIncome < 0 ||
    !Number.isFinite(weeklyExpenseLimit) ||
    weeklyExpenseLimit < 0 ||
    !Number.isInteger(weekStartDay) ||
    weekStartDay < 0 ||
    weekStartDay > 6
  ) {
    return null;
  }

  const limits: CategoryLimits = { ...fallback.categoryLimits };
  if (b.categoryLimits && typeof b.categoryLimits === 'object') {
    const rawLimits = b.categoryLimits as Record<string, unknown>;
    for (const cat of EXPENSE_CATEGORIES) {
      if (rawLimits[cat] !== undefined) {
        const val = Number(rawLimits[cat]);
        if (!Number.isFinite(val) || val < 0) return null;
        limits[cat] = roundCurrency(val);
      }
    }
  }

  return {
    weeklyIncome: roundCurrency(weeklyIncome),
    weeklyExpenseLimit: roundCurrency(weeklyExpenseLimit),
    weekStartDay: weekStartDay as BudgetConfig['weekStartDay'],
    categoryLimits: limits,
  };
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result;
}

function parseCSVBackup(rawText: string, currentState: AppState): BackupParseResult {
  const lines = rawText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return {
      ok: false,
      error: 'El archivo CSV está vacío o no contiene registros debajo del encabezado.',
    };
  }

  const headerCols = parseCSVLine(lines[0]).map((c) => c.trim().toLowerCase());
  const expectedPrefix = ['fecha', 'tipo', 'categoría', 'descripción'];
  const matchesHeader = expectedPrefix.every((col, idx) => headerCols[idx]?.startsWith(col));
  if (!matchesHeader || headerCols.length < 5) {
    return {
      ok: false,
      error:
        'El encabezado del CSV no corresponde al formato de GastoClaro (Fecha, Tipo, Categoría, Descripción, Monto).',
    };
  }

  const importedTx: Transaction[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]);
    if (cols.length < 5) {
      return {
        ok: false,
        error: `La fila ${i + 1} del CSV está incompleta.`,
      };
    }

    const [dateRaw, typeRaw, catRaw, descRaw, amountRaw] = cols.map((c) => c.trim());
    const normalizedType =
      typeRaw.toLowerCase() === 'ingreso'
        ? 'income'
        : typeRaw.toLowerCase() === 'gasto'
          ? 'expense'
          : null;

    if (!normalizedType) {
      return {
        ok: false,
        error: `La fila ${i + 1} tiene un tipo inválido ("${typeRaw}"). Debe ser Ingreso o Gasto.`,
      };
    }
    if (!isValidLocalDate(dateRaw)) {
      return {
        ok: false,
        error: `La fila ${i + 1} tiene una fecha inválida ("${dateRaw}").`,
      };
    }
    if (!ALL_VALID_CATEGORIES.has(catRaw)) {
      return {
        ok: false,
        error: `La fila ${i + 1} tiene una categoría no reconocida ("${catRaw}").`,
      };
    }
    if (descRaw.length < 2) {
      return {
        ok: false,
        error: `La fila ${i + 1} tiene una descripción vacía o demasiado corta.`,
      };
    }

    const amount = Number(amountRaw.replace(/[$,\s]/g, ''));
    if (!Number.isFinite(amount) || amount <= 0 || amount > 500000) {
      return {
        ok: false,
        error: `La fila ${i + 1} tiene un monto inválido ("${amountRaw}").`,
      };
    }

    importedTx.push({
      id: generateId('tx'),
      type: normalizedType,
      category: catRaw as TransactionCategory,
      description: descRaw.slice(0, 100),
      date: dateRaw,
      amount: roundCurrency(amount),
      createdAt: new Date().toISOString(),
    });
  }

  return {
    ok: true,
    kindLabel: 'Movimientos en CSV',
    summaryText: `Se importarán ${importedTx.length} movimiento(s) desde el archivo CSV, conservando tu configuración de presupuesto actual.`,
    nextState: {
      ...currentState,
      transactions: importedTx,
    },
  };
}

/**
 * Valida estrictamente un archivo de respaldo (JSON completo, JSON de movimientos,
 * JSON de configuración de presupuesto o CSV de movimientos) antes de aplicarlo.
 */
export function validateAndParseBackup(
  rawText: string,
  fileName: string,
  currentState: AppState
): BackupParseResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { ok: false, error: 'El archivo seleccionado está vacío.' };
  }

  const lowerName = fileName.toLowerCase();
  if (lowerName.endsWith('.csv') || (!trimmed.startsWith('{') && !trimmed.startsWith('['))) {
    if (lowerName.endsWith('.json')) {
      return { ok: false, error: 'El archivo JSON está dañado o no contiene JSON válido.' };
    }
    return parseCSVBackup(trimmed, currentState);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return {
      ok: false,
      error: 'El archivo no tiene una estructura JSON válida. No se realizaron cambios.',
    };
  }

  // Caso 1: Arreglo directo de movimientos o paquete gastoclaro_transactions
  if (
    Array.isArray(parsed) ||
    (typeof parsed === 'object' &&
      parsed !== null &&
      (parsed as Record<string, unknown>).kind === 'gastoclaro_transactions')
  ) {
    const rawList = Array.isArray(parsed)
      ? parsed
      : (parsed as Record<string, unknown>).transactions;
    const txCheck = validateTransactionList(rawList);
    if (!txCheck.valid) {
      return { ok: false, error: txCheck.error ?? 'Movimientos inválidos en el respaldo.' };
    }
    return {
      ok: true,
      kindLabel: 'Respaldo de movimientos (JSON)',
      summaryText: `Se reemplazarán tus movimientos actuales por ${txCheck.transactions.length} movimiento(s) validados, manteniendo tu presupuesto actual.`,
      nextState: {
        ...currentState,
        transactions: txCheck.transactions,
      },
    };
  }

  if (typeof parsed !== 'object' || parsed === null) {
    return { ok: false, error: 'Estructura de respaldo no reconocida.' };
  }

  const obj = parsed as Record<string, unknown>;

  // Caso 2: Respaldo de configuración de presupuesto
  if (obj.kind === 'gastoclaro_budget') {
    const validBudget = validateBudgetObject(obj.budget, currentState.budget);
    if (!validBudget) {
      return {
        ok: false,
        error: 'La configuración de presupuesto en el archivo contiene valores inválidos.',
      };
    }
    return {
      ok: true,
      kindLabel: 'Configuración de presupuesto (JSON)',
      summaryText: `Se actualizará tu presupuesto semanal ($${validBudget.weeklyIncome.toFixed(
        2
      )} ingreso / $${validBudget.weeklyExpenseLimit.toFixed(
        2
      )} límite) conservando tus movimientos actuales.`,
      nextState: {
        ...currentState,
        budget: validBudget,
      },
    };
  }

  // Caso 3: Respaldo completo AppState
  const validBudget = validateBudgetObject(obj.budget, createEmptyState().budget);
  if (!validBudget || !Array.isArray(obj.transactions)) {
    return {
      ok: false,
      error:
        'El archivo JSON no corresponde a un respaldo válido de GastoClaro (faltan presupuesto o movimientos).',
    };
  }

  const txCheck = validateTransactionList(obj.transactions);
  if (!txCheck.valid) {
    return { ok: false, error: txCheck.error ?? 'Movimientos inválidos dentro del respaldo.' };
  }

  const fallback = createEmptyState();
  const rawProfile =
    obj.profile && typeof obj.profile === 'object'
      ? (obj.profile as Partial<AppState['profile']>)
      : {};
  const rawGoal =
    obj.savingsGoal && typeof obj.savingsGoal === 'object'
      ? (obj.savingsGoal as Partial<AppState['savingsGoal']>)
      : {};

  const nextState: AppState = {
    version: 1,
    profile: {
      ...fallback.profile,
      ...rawProfile,
      selectedZone: rawProfile.selectedZone ?? fallback.profile.selectedZone,
    },
    budget: validBudget,
    transactions: txCheck.transactions,
    commitments: Array.isArray(obj.commitments) ? (obj.commitments as AppState['commitments']) : [],
    savingsGoal: {
      ...fallback.savingsGoal,
      ...rawGoal,
    },
    savingsEntries: Array.isArray(obj.savingsEntries)
      ? (obj.savingsEntries as AppState['savingsEntries'])
      : [],
    shoppingList: Array.isArray(obj.shoppingList)
      ? (obj.shoppingList as AppState['shoppingList'])
      : [],
    customPrices: Array.isArray(obj.customPrices)
      ? (obj.customPrices as AppState['customPrices'])
      : [],
    hasSeenWelcomeBanner: true,
  };

  return {
    ok: true,
    kindLabel: 'Respaldo completo de GastoClaro (JSON)',
    summaryText: `Se restaurarán ${nextState.transactions.length} movimiento(s), configuración semanal ($${nextState.budget.weeklyIncome.toFixed(
      2
    )} MXN), metas de ahorro y compromisos.`,
    nextState,
  };
}
