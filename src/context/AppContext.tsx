import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createDemoState, createEmptyState } from '../data/demoData';
import {
  AppState,
  BudgetConfig,
  Commitment,
  LocationZone,
  ProductPriceRecord,
  SavingsEntry,
  SavingsGoal,
  SectionId,
  ShoppingItem,
  Transaction,
  UserProfile,
} from '../types';
import { toLocalDateString } from '../utils/dateUtils';
import { generateId, roundCurrency } from '../utils/formatters';
import { loadAppState, saveAppState } from '../utils/storage';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface AppContextValue {
  state: AppState;
  today: string;
  activeSection: SectionId;
  setActiveSection: (section: SectionId) => void;
  isTransactionModalOpen: boolean;
  editingTransaction: Transaction | null;
  openNewTransactionModal: (presetType?: 'income' | 'expense') => void;
  presetModalType: 'income' | 'expense';
  openEditTransactionModal: (tx: Transaction) => void;
  closeTransactionModal: () => void;

  // Movimientos
  addTransaction: (input: Omit<Transaction, 'id' | 'createdAt'>) => void;
  updateTransaction: (id: string, updates: Omit<Transaction, 'id' | 'createdAt'>) => void;
  deleteTransaction: (id: string) => void;

  // Presupuesto y compromisos
  updateBudget: (updates: Partial<BudgetConfig>) => void;
  addCommitment: (input: Omit<Commitment, 'id' | 'paid'>) => void;
  toggleCommitmentPaid: (id: string, recordAsExpense: boolean) => void;
  deleteCommitment: (id: string) => void;

  // Ahorro
  updateSavingsGoal: (updates: Partial<SavingsGoal>) => void;
  addSavingsEntry: (input: Omit<SavingsEntry, 'id' | 'createdAt'>) => void;
  deleteSavingsEntry: (id: string) => void;

  // Lista de compras y precios
  addShoppingItems: (items: Array<Omit<ShoppingItem, 'id' | 'purchased'>>) => void;
  toggleShoppingItem: (id: string) => void;
  updateShoppingItemPrice: (id: string, price: number) => void;
  deleteShoppingItem: (id: string) => void;
  clearPurchasedShoppingItems: () => void;
  convertPurchasedShoppingToExpense: () => void;

  addOrUpdateCustomPrice: (record: Omit<ProductPriceRecord, 'id'> & { id?: string }) => void;
  deleteCustomPrice: (id: string) => void;

  // Perfil y datos
  updateProfile: (updates: Partial<UserProfile>) => void;
  setSelectedZone: (zone: LocationZone) => void;
  dismissWelcomeBanner: () => void;
  loadDemoData: () => void;
  resetAllData: () => void;
  importAppState: (imported: AppState) => void;

  // Notificaciones
  toasts: ToastMessage[];
  notify: (text: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeSection, setActiveSection] = useState<SectionId>('inicio');
  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [presetModalType, setPresetModalType] = useState<'income' | 'expense'>('expense');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const today = useMemo(() => toLocalDateString(), []);

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((text: string, type: ToastMessage['type'] = 'success') => {
    const id = generateId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const openNewTransactionModal = useCallback((presetType: 'income' | 'expense' = 'expense') => {
    setEditingTransaction(null);
    setPresetModalType(presetType);
    setIsTransactionModalOpen(true);
  }, []);

  const openEditTransactionModal = useCallback((tx: Transaction) => {
    setEditingTransaction(tx);
    setPresetModalType(tx.type);
    setIsTransactionModalOpen(true);
  }, []);

  const closeTransactionModal = useCallback(() => {
    setIsTransactionModalOpen(false);
    setEditingTransaction(null);
  }, []);

  const addTransaction = useCallback(
    (input: Omit<Transaction, 'id' | 'createdAt'>) => {
      const newTx: Transaction = {
        ...input,
        amount: roundCurrency(input.amount),
        description: input.description.trim(),
        id: generateId('tx'),
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        transactions: [newTx, ...prev.transactions],
      }));
      notify(
        input.type === 'income' ? 'Ingreso registrado correctamente.' : 'Gasto registrado correctamente.',
        'success'
      );
    },
    [notify]
  );

  const updateTransaction = useCallback(
    (id: string, updates: Omit<Transaction, 'id' | 'createdAt'>) => {
      setState((prev) => ({
        ...prev,
        transactions: prev.transactions.map((tx) =>
          tx.id === id
            ? {
                ...tx,
                ...updates,
                amount: roundCurrency(updates.amount),
                description: updates.description.trim(),
              }
            : tx
        ),
      }));
      notify('Movimiento actualizado.', 'success');
    },
    [notify]
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        transactions: prev.transactions.filter((tx) => tx.id !== id),
      }));
      notify('Movimiento eliminado.', 'info');
    },
    [notify]
  );

  const updateBudget = useCallback(
    (updates: Partial<BudgetConfig>) => {
      setState((prev) => ({
        ...prev,
        budget: {
          ...prev.budget,
          ...updates,
          categoryLimits: updates.categoryLimits
            ? { ...prev.budget.categoryLimits, ...updates.categoryLimits }
            : prev.budget.categoryLimits,
        },
      }));
      notify('Presupuesto semanal actualizado.', 'success');
    },
    [notify]
  );

  const addCommitment = useCallback(
    (input: Omit<Commitment, 'id' | 'paid'>) => {
      const item: Commitment = {
        ...input,
        amount: roundCurrency(input.amount),
        title: input.title.trim(),
        id: generateId('com'),
        paid: false,
      };
      setState((prev) => ({
        ...prev,
        commitments: [item, ...prev.commitments],
      }));
      notify('Compromiso pendiente agregado.', 'success');
    },
    [notify]
  );

  const toggleCommitmentPaid = useCallback(
    (id: string, recordAsExpense: boolean) => {
      setState((prev) => {
        const target = prev.commitments.find((c) => c.id === id);
        if (!target) return prev;

        const nextPaid = !target.paid;
        let nextTransactions = prev.transactions;
        let linkedId = target.linkedTransactionId;

        if (nextPaid && recordAsExpense) {
          const newTx: Transaction = {
            id: generateId('tx'),
            type: 'expense',
            amount: target.amount,
            category: target.category,
            description: `Compromiso pagado: ${target.title}`,
            date: toLocalDateString(),
            createdAt: new Date().toISOString(),
          };
          linkedId = newTx.id;
          nextTransactions = [newTx, ...prev.transactions];
        } else if (!nextPaid && target.linkedTransactionId) {
          nextTransactions = prev.transactions.filter(
            (tx) => tx.id !== target.linkedTransactionId
          );
          linkedId = undefined;
        }

        return {
          ...prev,
          transactions: nextTransactions,
          commitments: prev.commitments.map((c) =>
            c.id === id ? { ...c, paid: nextPaid, linkedTransactionId: linkedId } : c
          ),
        };
      });
      notify('Estado del compromiso actualizado.', 'success');
    },
    [notify]
  );

  const deleteCommitment = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        commitments: prev.commitments.filter((c) => c.id !== id),
      }));
      notify('Compromiso eliminado.', 'info');
    },
    [notify]
  );

  const updateSavingsGoal = useCallback(
    (updates: Partial<SavingsGoal>) => {
      setState((prev) => ({
        ...prev,
        savingsGoal: { ...prev.savingsGoal, ...updates },
      }));
      notify('Metas de ahorro guardadas.', 'success');
    },
    [notify]
  );

  const addSavingsEntry = useCallback(
    (input: Omit<SavingsEntry, 'id' | 'createdAt'>) => {
      const entry: SavingsEntry = {
        ...input,
        amount: roundCurrency(input.amount),
        note: input.note.trim(),
        id: generateId('sav'),
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        savingsEntries: [entry, ...prev.savingsEntries],
      }));
      notify(
        input.type === 'deposit' ? 'Aporte de ahorro registrado.' : 'Retiro de ahorro registrado.',
        'success'
      );
    },
    [notify]
  );

  const deleteSavingsEntry = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        savingsEntries: prev.savingsEntries.filter((e) => e.id !== id),
      }));
      notify('Registro de ahorro eliminado.', 'info');
    },
    [notify]
  );

  const addShoppingItems = useCallback(
    (items: Array<Omit<ShoppingItem, 'id' | 'purchased'>>) => {
      if (items.length === 0) return;
      const newItems: ShoppingItem[] = items.map((item) => ({
        ...item,
        id: generateId('shop'),
        purchased: false,
      }));
      setState((prev) => ({
        ...prev,
        shoppingList: [...newItems, ...prev.shoppingList],
      }));
      notify(
        items.length === 1
          ? 'Producto agregado a tu lista de compras.'
          : `${items.length} ingredientes agregados a tu lista de compras.`,
        'success'
      );
    },
    [notify]
  );

  const toggleShoppingItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      shoppingList: prev.shoppingList.map((item) =>
        item.id === id ? { ...item, purchased: !item.purchased } : item
      ),
    }));
  }, []);

  const updateShoppingItemPrice = useCallback((id: string, price: number) => {
    setState((prev) => ({
      ...prev,
      shoppingList: prev.shoppingList.map((item) =>
        item.id === id ? { ...item, estimatedPrice: Math.max(0, roundCurrency(price)) } : item
      ),
    }));
  }, []);

  const deleteShoppingItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      shoppingList: prev.shoppingList.filter((item) => item.id !== id),
    }));
  }, []);

  const clearPurchasedShoppingItems = useCallback(() => {
    setState((prev) => ({
      ...prev,
      shoppingList: prev.shoppingList.filter((item) => !item.purchased),
    }));
    notify('Elementos comprados limpiados de la lista.', 'info');
  }, [notify]);

  const convertPurchasedShoppingToExpense = useCallback(() => {
    setState((prev) => {
      const purchased = prev.shoppingList.filter((i) => i.purchased);
      if (purchased.length === 0) return prev;

      const total = roundCurrency(purchased.reduce((s, i) => s + i.estimatedPrice, 0));
      if (total <= 0) return prev;

      const newTx: Transaction = {
        id: generateId('tx'),
        type: 'expense',
        amount: total,
        category: 'Alimentación',
        description: `Compra de despensa (${purchased.length} productos)`,
        date: toLocalDateString(),
        createdAt: new Date().toISOString(),
      };

      return {
        ...prev,
        transactions: [newTx, ...prev.transactions],
        shoppingList: prev.shoppingList.filter((i) => !i.purchased),
      };
    });
    notify('Compra registrada como gasto en Alimentación.', 'success');
  }, [notify]);

  const addOrUpdateCustomPrice = useCallback(
    (record: Omit<ProductPriceRecord, 'id'> & { id?: string }) => {
      setState((prev) => {
        if (record.id) {
          return {
            ...prev,
            customPrices: prev.customPrices.map((p) =>
              p.id === record.id ? { ...record, id: record.id } : p
            ),
          };
        }
        const created: ProductPriceRecord = {
          ...record,
          id: generateId('price'),
          price: roundCurrency(record.price),
        };
        return {
          ...prev,
          customPrices: [created, ...prev.customPrices],
        };
      });
      notify('Precio guardado en tu comparador local.', 'success');
    },
    [notify]
  );

  const deleteCustomPrice = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        customPrices: prev.customPrices.filter((p) => p.id !== id),
      }));
      notify('Registro de precio eliminado.', 'info');
    },
    [notify]
  );

  const updateProfile = useCallback(
    (updates: Partial<UserProfile>) => {
      setState((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...updates },
      }));
      notify('Perfil actualizado.', 'success');
    },
    [notify]
  );

  const setSelectedZone = useCallback(
    (zone: LocationZone) => {
      setState((prev) => ({
        ...prev,
        profile: { ...prev.profile, selectedZone: zone },
      }));
      notify(`Zona actualizada a ${zone.city}.`, 'info');
    },
    [notify]
  );

  const dismissWelcomeBanner = useCallback(() => {
    setState((prev) => ({ ...prev, hasSeenWelcomeBanner: true }));
  }, []);

  const loadDemoData = useCallback(() => {
    setState({ ...createDemoState(), hasSeenWelcomeBanner: true });
    notify('Datos de ejemplo de estudiante foráneo cargados.', 'success');
  }, [notify]);

  const resetAllData = useCallback(() => {
    setState({ ...createEmptyState(), hasSeenWelcomeBanner: true });
    notify('Todos los registros fueron reiniciados. Puedes empezar desde cero.', 'info');
  }, [notify]);

  const importAppState = useCallback(
    (imported: AppState) => {
      setState(imported);
      notify('Respaldo importado correctamente.', 'success');
    },
    [notify]
  );

  const value: AppContextValue = {
    state,
    today,
    activeSection,
    setActiveSection,
    isTransactionModalOpen,
    editingTransaction,
    openNewTransactionModal,
    presetModalType,
    openEditTransactionModal,
    closeTransactionModal,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    updateBudget,
    addCommitment,
    toggleCommitmentPaid,
    deleteCommitment,
    updateSavingsGoal,
    addSavingsEntry,
    deleteSavingsEntry,
    addShoppingItems,
    toggleShoppingItem,
    updateShoppingItemPrice,
    deleteShoppingItem,
    clearPurchasedShoppingItems,
    convertPurchasedShoppingToExpense,
    addOrUpdateCustomPrice,
    deleteCustomPrice,
    updateProfile,
    setSelectedZone,
    dismissWelcomeBanner,
    loadDemoData,
    resetAllData,
    importAppState,
    toasts,
    notify,
    dismissToast,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe utilizarse dentro de AppProvider');
  return ctx;
}
