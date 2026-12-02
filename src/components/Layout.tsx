import React, { useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  LayoutDashboard,
  Menu,
  PiggyBank,
  Plus,
  Settings,
  Utensils,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { SectionId } from '../types';

interface NavItem {
  id: SectionId;
  label: string;
  shortLabel: string;
  icon: React.ReactNode;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'inicio',
    label: 'Inicio',
    shortLabel: 'Inicio',
    icon: <LayoutDashboard className="w-5 h-5" />,
  },
  {
    id: 'presupuesto',
    label: 'Mi presupuesto',
    shortLabel: 'Presupuesto',
    icon: <Wallet className="w-5 h-5" />,
  },
  {
    id: 'movimientos',
    label: 'Movimientos',
    shortLabel: 'Movimientos',
    icon: <ArrowLeftRight className="w-5 h-5" />,
  },
  {
    id: 'alimentacion',
    label: 'Alimentación',
    shortLabel: 'Comida',
    icon: <Utensils className="w-5 h-5" />,
  },
  {
    id: 'ahorro',
    label: 'Plan de ahorro',
    shortLabel: 'Ahorro',
    icon: <PiggyBank className="w-5 h-5" />,
  },
  {
    id: 'estadisticas',
    label: 'Estadísticas',
    shortLabel: 'Gráficas',
    icon: <BarChart3 className="w-5 h-5" />,
  },
  {
    id: 'configuracion',
    label: 'Configuración',
    shortLabel: 'Ajustes',
    icon: <Settings className="w-5 h-5" />,
  },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { activeSection, setActiveSection, openNewTransactionModal, state } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSelectSection = (id: SectionId) => {
    setActiveSection(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Sidebar escritorio */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200/80 z-30">
        <div className="px-6 py-6 flex items-center gap-3 border-b border-slate-100">
          <div className="w-10 h-10 rounded-xl bg-brand-600 text-white flex items-center justify-center font-extrabold text-lg shadow-sm">
            G
          </div>
          <div>
            <span className="block text-lg font-extrabold tracking-tight text-slate-900">
              GastoClaro
            </span>
            <span className="block text-[11px] font-medium text-brand-700">
              Tu dinero, mejor organizado
            </span>
          </div>
        </div>

        <div className="px-4 pt-4 pb-2">
          <button
            type="button"
            onClick={() => openNewTransactionModal('expense')}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 shadow-sm transition-all active:scale-[0.99]"
          >
            <Plus className="w-4 h-4" />
            Registrar movimiento
          </button>
        </div>

        <nav aria-label="Navegación principal" className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectSection(item.id)}
                className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
              >
                <span className={active ? 'text-brand-600' : 'text-slate-400'}>{item.icon}</span>
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="p-4 m-3 rounded-2xl bg-slate-50 border border-slate-200/70">
          <p className="text-xs font-semibold text-slate-800 truncate">
            {state.profile.studentName || 'Estudiante'}
          </p>
          <p className="text-[11px] text-slate-500 truncate mt-0.5">
            {state.profile.selectedZone.city}, {state.profile.selectedZone.state}
          </p>
        </div>
      </aside>

      {/* Topbar móvil / tablet */}
      <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200/80 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center font-extrabold text-base">
            G
          </div>
          <div>
            <span className="block text-base font-extrabold leading-tight text-slate-900">
              GastoClaro
            </span>
            <span className="block text-[11px] text-brand-700 font-medium leading-tight">
              Tu dinero, mejor organizado
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openNewTransactionModal('expense')}
            className="flex items-center gap-1.5 rounded-xl bg-brand-600 px-3 py-2 text-xs font-semibold text-white hover:bg-brand-700 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Registrar</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Abrir menú"
            className="rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-100"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Menú desplegable tablet/móvil */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-x-0 top-[61px] z-30 bg-white border-b border-slate-200 shadow-lg p-3 grid grid-cols-2 sm:grid-cols-3 gap-2 animate-fade-in">
          {NAV_ITEMS.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectSection(item.id)}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-semibold ${
                  active ? 'bg-brand-50 text-brand-700' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className={active ? 'text-brand-600' : 'text-slate-400'}>{item.icon}</span>
                {item.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Contenido principal */}
      <main className="flex-1 lg:pl-64 pb-24 lg:pb-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 animate-fade-in">
          {children}
        </div>
      </main>

      {/* Barra inferior rápida en móvil */}
      <nav
        aria-label="Navegación inferior móvil"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-slate-200 flex items-center justify-around px-1 py-1.5"
      >
        {NAV_ITEMS.slice(0, 5).map((item) => {
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectSection(item.id)}
              className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[11px] font-semibold ${
                active ? 'text-brand-700' : 'text-slate-500'
              }`}
            >
              {item.icon}
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
