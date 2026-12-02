export type SectionId =
  | 'inicio'
  | 'presupuesto'
  | 'movimientos'
  | 'alimentacion'
  | 'ahorro'
  | 'estadisticas'
  | 'configuracion';

export type TransactionType = 'income' | 'expense';

export type ExpenseCategory =
  | 'Alimentación'
  | 'Transporte'
  | 'Escuela'
  | 'Renta'
  | 'Servicios'
  | 'Higiene personal'
  | 'Entretenimiento'
  | 'Compras'
  | 'Otros';

export type IncomeCategory =
  | 'Apoyo semanal'
  | 'Beca'
  | 'Trabajo'
  | 'Ingreso extra'
  | 'Otros ingresos';

export type TransactionCategory = ExpenseCategory | IncomeCategory;

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: TransactionCategory;
  description: string;
  /** Formato local YYYY-MM-DD */
  date: string;
  createdAt: string;
}

export type WeekStartDay = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = Domingo, 1 = Lunes, etc.

export type CategoryLimits = Record<ExpenseCategory, number>;

export interface Commitment {
  id: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  dueDate: string;
  paid: boolean;
  /** ID del movimiento generado si el usuario marcó el compromiso como pagado con registro */
  linkedTransactionId?: string;
}

export interface BudgetConfig {
  weeklyIncome: number;
  weeklyExpenseLimit: number;
  weekStartDay: WeekStartDay;
  categoryLimits: CategoryLimits;
}

export interface SavingsEntry {
  id: string;
  type: 'deposit' | 'withdrawal';
  amount: number;
  note: string;
  date: string;
  createdAt: string;
}

export interface SavingsGoal {
  weeklyTarget: number;
  monthlyTarget: number;
  goalName: string;
}

export type MealTime = 'Desayuno' | 'Comida' | 'Cena';

export interface RecipeIngredient {
  id: string;
  name: string;
  quantity: string;
  estimatedCost: number;
  alternative?: string;
}

export interface Recipe {
  id: string;
  title: string;
  mealTime: MealTime;
  prepMinutes: number;
  servings: number;
  estimatedTotalCost: number;
  nutritionBalance: string;
  summary: string;
  ingredients: RecipeIngredient[];
  steps: string[];
  tips: string;
}

export interface ShoppingItem {
  id: string;
  name: string;
  quantity: string;
  estimatedPrice: number;
  purchased: boolean;
  fromRecipe?: string;
}

export type PriceSourceType = 'estimated' | 'user' | 'verified';

export interface ProductPriceRecord {
  id: string;
  productId: string;
  productName: string;
  unit: string;
  category: 'Básicos' | 'Proteína' | 'Frutas y verduras' | 'Lácteos y pan';
  storeName: string;
  city: string;
  price: number;
  sourceType: PriceSourceType;
  updatedAt: string;
  notes?: string;
}

export interface LocationZone {
  id: string;
  name: string;
  city: string;
  state: string;
  lat: number;
  lon: number;
  isGeolocation?: boolean;
}

export interface NearbyStore {
  id: string;
  name: string;
  categoryLabel: string;
  lat: number;
  lon: number;
  distanceKm: number;
  address?: string;
  osmUrl: string;
}

export interface UserProfile {
  studentName: string;
  university: string;
  selectedZone: LocationZone;
}

export interface AppState {
  version: number;
  profile: UserProfile;
  budget: BudgetConfig;
  transactions: Transaction[];
  commitments: Commitment[];
  savingsGoal: SavingsGoal;
  savingsEntries: SavingsEntry[];
  shoppingList: ShoppingItem[];
  customPrices: ProductPriceRecord[];
  hasSeenWelcomeBanner: boolean;
}

export interface Recommendation {
  id: string;
  tone: 'positive' | 'warning' | 'info' | 'tip';
  title: string;
  message: string;
  actionSection?: SectionId;
  actionLabel?: string;
}
