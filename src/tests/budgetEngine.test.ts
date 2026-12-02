import { describe, expect, it } from 'vitest';
import { createEmptyState } from '../data/demoData';
import {
  computeWeeklyBudgetSummary,
  computeWeeklyHistory,
  validateTransactionInput,
} from '../utils/budgetEngine';
import { getWeekRange } from '../utils/dateUtils';

describe('dateUtils & getWeekRange', () => {
  it('calcula correctamente la semana iniciando en lunes', () => {
    // 2026-12-02 es miércoles
    const range = getWeekRange('2026-12-02', 1);
    expect(range.start).toBe('2026-11-30');
    expect(range.end).toBe('2026-12-06');
    expect(range.daysElapsed).toBe(3);
    expect(range.daysRemaining).toBe(5);
  });

  it('calcula correctamente la semana iniciando en domingo', () => {
    // 2026-12-02 es miércoles
    const range = getWeekRange('2026-12-02', 0);
    expect(range.start).toBe('2026-11-29');
    expect(range.end).toBe('2026-12-05');
    expect(range.daysElapsed).toBe(4);
    expect(range.daysRemaining).toBe(4);
  });
});

describe('validateTransactionInput', () => {
  it('rechaza montos negativos, cero o descripción vacía', () => {
    const res = validateTransactionInput({
      type: 'expense',
      amount: -50,
      category: 'Alimentación',
      description: ' ',
      date: '2026-12-01',
    });
    expect(res.valid).toBe(false);
    expect(res.errors.amount).toBeDefined();
    expect(res.errors.description).toBeDefined();
  });

  it('acepta un movimiento válido en MXN', () => {
    const res = validateTransactionInput({
      type: 'expense',
      amount: 125.5,
      category: 'Transporte',
      description: 'Pasajes de la semana',
      date: '2026-12-01',
    });
    expect(res.valid).toBe(true);
    expect(res.errors).toEqual({});
  });
});

describe('computeWeeklyBudgetSummary', () => {
  it('descuenta compromisos pendientes para no confundir restante bruto con dinero libre', () => {
    const state = createEmptyState();
    state.budget.weeklyIncome = 1500;
    state.budget.weeklyExpenseLimit = 1500;
    state.budget.weekStartDay = 1;

    // 2026-12-02 es miércoles (quedan 5 días: mié..dom)
    state.transactions = [
      {
        id: 't1',
        type: 'expense',
        amount: 400,
        category: 'Alimentación',
        description: 'Despensa',
        date: '2026-12-01',
        createdAt: '2026-12-01T10:00:00Z',
      },
      {
        id: 't2',
        type: 'income',
        amount: 200,
        category: 'Trabajo',
        description: 'Asesoría',
        date: '2026-12-01',
        createdAt: '2026-12-01T12:00:00Z',
      },
    ];

    state.commitments = [
      {
        id: 'c1',
        title: 'Renta proporcional',
        amount: 300,
        category: 'Renta',
        dueDate: '2026-12-05',
        paid: false,
      },
    ];

    const summary = computeWeeklyBudgetSummary(state, '2026-12-02');
    expect(summary.totalWeeklyIncome).toBe(1700);
    expect(summary.weeklyExpenses).toBe(400);
    expect(summary.grossBalance).toBe(1300);
    expect(summary.budgetRemaining).toBe(1100);
    expect(summary.pendingCommitmentsTotal).toBe(300);
    // Disponible real = min(1300, 1100) - 300 = 800
    expect(summary.spendableBalance).toBe(800);
    // 800 / 5 días restantes = 160
    expect(summary.dailyRecommendedSpend).toBe(160);
    expect(summary.alertLevel).toBe('ok');
  });

  it('activa alerta warning al 75% y danger al superar 100%', () => {
    const state = createEmptyState();
    state.budget.weeklyIncome = 1000;
    state.budget.weeklyExpenseLimit = 1000;
    state.transactions = [
      {
        id: 't1',
        type: 'expense',
        amount: 800,
        category: 'Compras',
        description: 'Material',
        date: '2026-12-01',
        createdAt: '2026-12-01T10:00:00Z',
      },
    ];
    const warn = computeWeeklyBudgetSummary(state, '2026-12-02');
    expect(warn.usagePct).toBe(80);
    expect(warn.alertLevel).toBe('warning');

    state.transactions.push({
      id: 't2',
      type: 'expense',
      amount: 250,
      category: 'Alimentación',
      description: 'Comida',
      date: '2026-12-02',
      createdAt: '2026-12-02T10:00:00Z',
    });
    const danger = computeWeeklyBudgetSummary(state, '2026-12-02');
    expect(danger.usagePct).toBe(105);
    expect(danger.alertLevel).toBe('danger');
    expect(danger.dailyRecommendedSpend).toBe(0);
  });

  it('construye el comparativo de las últimas 4 semanas', () => {
    const state = createEmptyState();
    state.budget.weeklyIncome = 1500;
    state.transactions = [
      {
        id: 't1',
        type: 'expense',
        amount: 300,
        category: 'Alimentación',
        description: 'Semana actual',
        date: '2026-12-01',
        createdAt: '2026-12-01T10:00:00Z',
      },
      {
        id: 't2',
        type: 'expense',
        amount: 450,
        category: 'Alimentación',
        description: 'Semana pasada',
        date: '2026-11-24',
        createdAt: '2026-11-24T10:00:00Z',
      },
    ];
    const history = computeWeeklyHistory(state.transactions, 1500, 1, '2026-12-02', 4);
    expect(history).toHaveLength(4);
    expect(history[3].weekLabel).toBe('Esta semana');
    expect(history[3].expenses).toBe(300);
    expect(history[2].expenses).toBe(450);
  });
});
