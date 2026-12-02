import { DEFAULT_CATEGORY_LIMITS } from './categories';
import { PRESET_ZONES } from './locations';
import { AppState } from '../types';
import { addDays, getWeekRange, toLocalDateString } from '../utils/dateUtils';

export function createEmptyState(): AppState {
  return {
    version: 1,
    profile: {
      studentName: 'Estudiante',
      university: 'Instituto Tecnológico de Ciudad Madero',
      selectedZone: PRESET_ZONES[0],
    },
    budget: {
      weeklyIncome: 1500,
      weeklyExpenseLimit: 1350,
      weekStartDay: 1,
      categoryLimits: { ...DEFAULT_CATEGORY_LIMITS },
    },
    transactions: [],
    commitments: [],
    savingsGoal: {
      weeklyTarget: 150,
      monthlyTarget: 600,
      goalName: 'Fondo de emergencia escolar',
    },
    savingsEntries: [],
    shoppingList: [],
    customPrices: [],
    hasSeenWelcomeBanner: false,
  };
}

export function createDemoState(referenceDate: string = toLocalDateString()): AppState {
  const weekRange = getWeekRange(referenceDate, 1);
  const w0 = weekRange.start;
  const wMinus1 = addDays(w0, -7);
  const wMinus2 = addDays(w0, -14);

  const safeDateInCurrentWeek = (offsetFromStart: number) => {
    const candidate = addDays(w0, offsetFromStart);
    return candidate > referenceDate ? referenceDate : candidate;
  };

  return {
    version: 1,
    profile: {
      studentName: 'Eric Fabricio',
      university: 'Instituto Tecnológico de Ciudad Madero',
      selectedZone: PRESET_ZONES[0],
    },
    budget: {
      weeklyIncome: 1500,
      weeklyExpenseLimit: 1350,
      weekStartDay: 1,
      categoryLimits: { ...DEFAULT_CATEGORY_LIMITS },
    },
    transactions: [
      // Semana actual
      {
        id: 'demo-tx-1',
        type: 'expense',
        amount: 215,
        category: 'Alimentación',
        description: 'Despensa básica (huevo, arroz, frijol, tomate, tortillas)',
        date: safeDateInCurrentWeek(0),
        createdAt: new Date().toISOString(),
      },
      {
        id: 'demo-tx-2',
        type: 'expense',
        amount: 64,
        category: 'Transporte',
        description: 'Recarga / pasajes de ruta al Tecnológico',
        date: safeDateInCurrentWeek(0),
        createdAt: new Date().toISOString(),
      },
      {
        id: 'demo-tx-3',
        type: 'expense',
        amount: 85,
        category: 'Escuela',
        description: 'Impresiones y material para práctica de laboratorio',
        date: safeDateInCurrentWeek(1),
        createdAt: new Date().toISOString(),
      },
      {
        id: 'demo-tx-4',
        type: 'expense',
        amount: 95,
        category: 'Alimentación',
        description: 'Pollo, verduras y fruta de temporada en mercado',
        date: safeDateInCurrentWeek(1),
        createdAt: new Date().toISOString(),
      },
      {
        id: 'demo-tx-5',
        type: 'income',
        amount: 200,
        category: 'Trabajo',
        description: 'Asesoría de cálculo a compañero',
        date: safeDateInCurrentWeek(1),
        createdAt: new Date().toISOString(),
      },
      {
        id: 'demo-tx-6',
        type: 'expense',
        amount: 72,
        category: 'Higiene personal',
        description: 'Jabón, pasta dental y detergente',
        date: referenceDate,
        createdAt: new Date().toISOString(),
      },
      // Semana -1
      {
        id: 'demo-tx-7',
        type: 'expense',
        amount: 490,
        category: 'Alimentación',
        description: 'Despensa y comidas de la semana pasada',
        date: addDays(wMinus1, 1),
        createdAt: new Date().toISOString(),
      },
      {
        id: 'demo-tx-8',
        type: 'expense',
        amount: 140,
        category: 'Transporte',
        description: 'Pasajes de la semana',
        date: addDays(wMinus1, 2),
        createdAt: new Date().toISOString(),
      },
      {
        id: 'demo-tx-9',
        type: 'expense',
        amount: 120,
        category: 'Servicios',
        description: 'Recarga celular y parte proporcional de internet',
        date: addDays(wMinus1, 3),
        createdAt: new Date().toISOString(),
      },
      {
        id: 'demo-tx-10',
        type: 'expense',
        amount: 110,
        category: 'Entretenimiento',
        description: 'Salida con amigos el fin de semana',
        date: addDays(wMinus1, 5),
        createdAt: new Date().toISOString(),
      },
      // Semana -2
      {
        id: 'demo-tx-11',
        type: 'expense',
        amount: 530,
        category: 'Alimentación',
        description: 'Compras de comida y desayunos',
        date: addDays(wMinus2, 1),
        createdAt: new Date().toISOString(),
      },
      {
        id: 'demo-tx-12',
        type: 'expense',
        amount: 155,
        category: 'Transporte',
        description: 'Transporte urbano semanal',
        date: addDays(wMinus2, 2),
        createdAt: new Date().toISOString(),
      },
      {
        id: 'demo-tx-13',
        type: 'expense',
        amount: 240,
        category: 'Escuela',
        description: 'Cuaderno profesional y copias del semestre',
        date: addDays(wMinus2, 3),
        createdAt: new Date().toISOString(),
      },
      {
        id: 'demo-tx-14',
        type: 'income',
        amount: 150,
        category: 'Ingreso extra',
        description: 'Venta de apuntes / material usado',
        date: addDays(wMinus2, 4),
        createdAt: new Date().toISOString(),
      },
    ],
    commitments: [
      {
        id: 'demo-com-1',
        title: 'Pasajes para jueves a sábado',
        amount: 75,
        category: 'Transporte',
        dueDate: addDays(w0, 5),
        paid: false,
      },
      {
        id: 'demo-com-2',
        title: 'Cooperación internet / luz del cuarto',
        amount: 120,
        category: 'Servicios',
        dueDate: addDays(w0, 6),
        paid: false,
      },
    ],
    savingsGoal: {
      weeklyTarget: 150,
      monthlyTarget: 600,
      goalName: 'Fondo para materiales y emergencias',
    },
    savingsEntries: [
      {
        id: 'demo-sav-1',
        type: 'deposit',
        amount: 120,
        note: 'Sobrante de hace 2 semanas',
        date: addDays(wMinus2, 6),
        createdAt: new Date().toISOString(),
      },
      {
        id: 'demo-sav-2',
        type: 'deposit',
        amount: 150,
        note: 'Meta semanal cumplida',
        date: addDays(wMinus1, 6),
        createdAt: new Date().toISOString(),
      },
      {
        id: 'demo-sav-3',
        type: 'deposit',
        amount: 80,
        note: 'Aporte inicial de esta semana',
        date: safeDateInCurrentWeek(1),
        createdAt: new Date().toISOString(),
      },
    ],
    shoppingList: [
      {
        id: 'demo-shop-1',
        name: 'Avena en hojuelas (500 g)',
        quantity: '1 bolsa',
        estimatedPrice: 24,
        purchased: false,
      },
      {
        id: 'demo-shop-2',
        name: 'Plátano Tabasco',
        quantity: '1 kg',
        estimatedPrice: 24,
        purchased: false,
      },
      {
        id: 'demo-shop-3',
        name: 'Lentejas secas',
        quantity: '500 g',
        estimatedPrice: 28,
        purchased: false,
      },
    ],
    customPrices: [
      {
        id: 'demo-price-1',
        productId: 'huevo-blanco',
        productName: 'Huevo blanco',
        unit: 'kg (aprox. 16 pzas)',
        category: 'Proteína',
        storeName: 'Mercado Municipal de Cd. Madero',
        city: 'Ciudad Madero',
        price: 44,
        sourceType: 'user',
        updatedAt: referenceDate,
        notes: 'Ejemplo de precio registrado manualmente para comparación.',
      },
    ],
    hasSeenWelcomeBanner: false,
  };
}
