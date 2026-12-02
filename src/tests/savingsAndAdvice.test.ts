import { describe, expect, it } from 'vitest';
import { createEmptyState } from '../data/demoData';
import { generatePersonalizedAdvice } from '../utils/recommendations';
import { computeSavingsSummary } from '../utils/savingsEngine';

describe('computeSavingsSummary', () => {
  it('protege necesidades básicas y no sugiere ahorrar cuando no hay margen libre', () => {
    const state = createEmptyState();
    state.budget.weeklyIncome = 1000;
    state.budget.weeklyExpenseLimit = 1000;
    state.transactions = [
      {
        id: 'e1',
        type: 'expense',
        amount: 980,
        category: 'Renta',
        description: 'Renta y servicios',
        date: '2026-12-01',
        createdAt: '2026-12-01T10:00:00Z',
      },
    ];

    const summary = computeSavingsSummary(state, '2026-12-02');
    expect(summary.canSaveSafely).toBe(false);
    expect(summary.suggestedSafeWeeklySavings).toBe(0);
  });

  it('calcula ahorro acumulado y sugiere monto prudente cuando existe excedente seguro', () => {
    const state = createEmptyState();
    state.budget.weeklyIncome = 2000;
    state.budget.weeklyExpenseLimit = 1850;
    state.savingsGoal.weeklyTarget = 150;
    state.savingsGoal.monthlyTarget = 600;
    state.savingsEntries = [
      {
        id: 's1',
        type: 'deposit',
        amount: 200,
        note: 'Mes pasado',
        date: '2026-11-20',
        createdAt: '2026-11-20T10:00:00Z',
      },
      {
        id: 's2',
        type: 'deposit',
        amount: 100,
        note: 'Esta semana',
        date: '2026-12-01',
        createdAt: '2026-12-01T10:00:00Z',
      },
      {
        id: 's3',
        type: 'withdrawal',
        amount: 50,
        note: 'Copias urgentes',
        date: '2026-12-02',
        createdAt: '2026-12-02T10:00:00Z',
      },
    ];

    const summary = computeSavingsSummary(state, '2026-12-02');
    expect(summary.totalSaved).toBe(250);
    expect(summary.weeklySaved).toBe(50);
    expect(summary.canSaveSafely).toBe(true);
    expect(summary.suggestedSafeWeeklySavings).toBeGreaterThan(0);
  });
});

describe('generatePersonalizedAdvice', () => {
  it('detecta incremento en gasto de alimentación respecto a la semana anterior', () => {
    const state = createEmptyState();
    state.budget.weeklyIncome = 1500;
    state.budget.weeklyExpenseLimit = 1350;
    state.transactions = [
      {
        id: 'prev',
        type: 'expense',
        amount: 200,
        category: 'Alimentación',
        description: 'Comida semana anterior',
        date: '2026-11-24',
        createdAt: '2026-11-24T10:00:00Z',
      },
      {
        id: 'curr',
        type: 'expense',
        amount: 350,
        category: 'Alimentación',
        description: 'Comida esta semana',
        date: '2026-12-01',
        createdAt: '2026-12-01T10:00:00Z',
      },
    ];

    const advice = generatePersonalizedAdvice(state, '2026-12-02');
    const foodWarning = advice.find((a) => a.id === 'food-up');
    expect(foodWarning).toBeDefined();
    expect(foodWarning?.message).toContain('75%');
  });
});
