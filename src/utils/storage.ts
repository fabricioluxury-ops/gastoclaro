import { createDemoState, createEmptyState } from '../data/demoData';
import { AppState } from '../types';

export const STORAGE_KEY = 'gastoclaro_state_v1';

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
