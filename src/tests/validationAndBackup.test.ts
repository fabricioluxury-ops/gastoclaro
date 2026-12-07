import { describe, expect, it } from 'vitest';
import { createDemoState, createEmptyState } from '../data/demoData';
import { validateTransactionInput } from '../utils/budgetEngine';
import { isValidLocalDate } from '../utils/dateUtils';
import {
  exportBudgetConfigToJSON,
  exportTransactionsToCSV,
  exportTransactionsToJSON,
  validateAndParseBackup,
} from '../utils/storage';

describe('Validaciones estrictas de datos', () => {
  it('rechaza cantidad vacía, cero, negativa y letras en monto', () => {
    for (const badAmount of ['', '   ', '0', '-45', 'abc', '12e3', '50mxn']) {
      const res = validateTransactionInput({
        type: 'expense',
        amount: badAmount,
        category: 'Alimentación',
        description: 'Comida de prueba',
        date: '2026-12-06',
      });
      expect(res.valid).toBe(false);
      expect(res.errors.amount).toBeDefined();
    }
  });

  it('rechaza fechas inválidas incluyendo días inexistentes del calendario', () => {
    expect(isValidLocalDate('2026-02-30')).toBe(false);
    expect(isValidLocalDate('2026-13-01')).toBe(false);
    expect(isValidLocalDate('no-fecha')).toBe(false);
    expect(isValidLocalDate('2026-12-06')).toBe(true);

    const res = validateTransactionInput({
      type: 'income',
      amount: '500',
      category: 'Beca',
      description: 'Beca mensual',
      date: '2026-02-30',
    });
    expect(res.valid).toBe(false);
    expect(res.errors.date).toBeDefined();
  });

  it('rechaza descripción vacía y categoría sin seleccionar', () => {
    const res = validateTransactionInput({
      type: 'expense',
      amount: '80',
      category: '',
      description: '   ',
      date: '2026-12-06',
    });
    expect(res.valid).toBe(false);
    expect(res.errors.description).toBeDefined();
    expect(res.errors.category).toBeDefined();
  });
});

describe('Respaldos: exportación e importación validada', () => {
  it('exporta e importa correctamente respaldo completo JSON, movimientos JSON, configuración y CSV', () => {
    const demo = createDemoState('2026-12-06');
    const empty = createEmptyState();

    // 1. Respaldo completo JSON
    const fullRes = validateAndParseBackup(JSON.stringify(demo), 'respaldo.json', empty);
    expect(fullRes.ok).toBe(true);
    if (fullRes.ok) {
      expect(fullRes.nextState.transactions.length).toBe(demo.transactions.length);
    }

    // 2. Solo movimientos JSON
    const txJson = exportTransactionsToJSON(demo);
    const txRes = validateAndParseBackup(txJson, 'movimientos.json', empty);
    expect(txRes.ok).toBe(true);
    if (txRes.ok) {
      expect(txRes.nextState.transactions.length).toBe(demo.transactions.length);
    }

    // 3. Configuración presupuesto JSON
    const budgetJson = exportBudgetConfigToJSON(demo);
    const budgetRes = validateAndParseBackup(budgetJson, 'presupuesto.json', empty);
    expect(budgetRes.ok).toBe(true);
    if (budgetRes.ok) {
      expect(budgetRes.nextState.budget.weeklyIncome).toBe(demo.budget.weeklyIncome);
    }

    // 4. Movimientos CSV
    const csv = exportTransactionsToCSV(demo);
    const csvRes = validateAndParseBackup(csv, 'movimientos.csv', empty);
    expect(csvRes.ok).toBe(true);
    if (csvRes.ok) {
      expect(csvRes.nextState.transactions.length).toBe(demo.transactions.length);
    }
  });

  it('rechaza archivos corruptos, vacíos o con datos inválidos sin modificar el estado', () => {
    const current = createEmptyState();

    expect(validateAndParseBackup('', 'vacio.json', current).ok).toBe(false);
    expect(validateAndParseBackup('{json roto', 'corrupto.json', current).ok).toBe(false);
    expect(
      validateAndParseBackup('{"otroSistema": true}', 'ajeno.json', current).ok
    ).toBe(false);

    const badTxBackup = JSON.stringify({
      kind: 'gastoclaro_transactions',
      transactions: [
        {
          type: 'expense',
          amount: -100,
          category: 'Alimentación',
          description: 'Inválido',
          date: '2026-12-06',
        },
      ],
    });
    expect(validateAndParseBackup(badTxBackup, 'negativo.json', current).ok).toBe(false);

    const badCsv = 'Col1,Col2\n1,2';
    expect(validateAndParseBackup(badCsv, 'malo.csv', current).ok).toBe(false);
  });
});
