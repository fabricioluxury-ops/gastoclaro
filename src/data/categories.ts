import { CategoryLimits, ExpenseCategory, IncomeCategory } from '../types';

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Alimentación',
  'Transporte',
  'Escuela',
  'Renta',
  'Servicios',
  'Higiene personal',
  'Entretenimiento',
  'Compras',
  'Otros',
];

export const INCOME_CATEGORIES: IncomeCategory[] = [
  'Apoyo semanal',
  'Beca',
  'Trabajo',
  'Ingreso extra',
  'Otros ingresos',
];

/** Categorías prioritarias que el plan de ahorro nunca recomienda recortar por debajo de lo básico */
export const ESSENTIAL_CATEGORIES: ExpenseCategory[] = [
  'Alimentación',
  'Transporte',
  'Escuela',
  'Renta',
  'Servicios',
  'Higiene personal',
];

export const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  Alimentación: '#16a34a',
  Transporte: '#0284c7',
  Escuela: '#7c3aed',
  Renta: '#ea580c',
  Servicios: '#d97706',
  'Higiene personal': '#0d9488',
  Entretenimiento: '#db2777',
  Compras: '#4f46e5',
  Otros: '#64748b',
};

export const CATEGORY_BADGE_CLASSES: Record<ExpenseCategory, string> = {
  Alimentación: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Transporte: 'bg-sky-50 text-sky-700 border-sky-200',
  Escuela: 'bg-violet-50 text-violet-700 border-violet-200',
  Renta: 'bg-orange-50 text-orange-700 border-orange-200',
  Servicios: 'bg-amber-50 text-amber-700 border-amber-200',
  'Higiene personal': 'bg-teal-50 text-teal-700 border-teal-200',
  Entretenimiento: 'bg-pink-50 text-pink-700 border-pink-200',
  Compras: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Otros: 'bg-slate-100 text-slate-700 border-slate-200',
};

/** Distribución orientativa para un presupuesto semanal ejemplo de $1,500 MXN */
export const DEFAULT_CATEGORY_LIMITS: CategoryLimits = {
  Alimentación: 550,
  Transporte: 200,
  Escuela: 150,
  Renta: 0,
  Servicios: 100,
  'Higiene personal': 100,
  Entretenimiento: 120,
  Compras: 80,
  Otros: 50,
};

export const WEEKDAY_NAMES: { value: 0 | 1 | 2 | 3 | 4 | 5 | 6; label: string }[] = [
  { value: 1, label: 'Lunes' },
  { value: 2, label: 'Martes' },
  { value: 3, label: 'Miércoles' },
  { value: 4, label: 'Jueves' },
  { value: 5, label: 'Viernes' },
  { value: 6, label: 'Sábado' },
  { value: 0, label: 'Domingo' },
];
