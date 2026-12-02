import React from 'react';
import { Layout } from './components/Layout';
import { ToastContainer } from './components/ToastContainer';
import { TransactionModal } from './components/TransactionModal';
import { AppProvider, useApp } from './context/AppContext';
import { Budget } from './pages/Budget';
import { Dashboard } from './pages/Dashboard';
import { Food } from './pages/Food';
import { Savings } from './pages/Savings';
import { Settings } from './pages/Settings';
import { Statistics } from './pages/Statistics';
import { Transactions } from './pages/Transactions';

const MainRouter: React.FC = () => {
  const { activeSection } = useApp();

  const renderPage = () => {
    switch (activeSection) {
      case 'inicio':
        return <Dashboard />;
      case 'presupuesto':
        return <Budget />;
      case 'movimientos':
        return <Transactions />;
      case 'alimentacion':
        return <Food />;
      case 'ahorro':
        return <Savings />;
      case 'estadisticas':
        return <Statistics />;
      case 'configuracion':
        return <Settings />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <Layout>
      {renderPage()}
      <TransactionModal />
      <ToastContainer />
    </Layout>
  );
};

export function App() {
  return (
    <AppProvider>
      <MainRouter />
    </AppProvider>
  );
}

export default App;
