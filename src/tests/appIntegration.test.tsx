import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '../App';
import { STORAGE_KEY } from '../utils/storage';

describe('GastoClaro integración UI y persistencia', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('muestra el dashboard, permite navegar a todas las secciones y registrar un gasto persistente', () => {
    render(<App />);

    // Dashboard inicial visible
    expect(screen.getByText(/Disponible real de la semana/i)).toBeInTheDocument();

    // Abrir modal de registro de gasto
    const registerBtns = screen.getAllByRole('button', { name: /Registrar gasto/i });
    fireEvent.click(registerBtns[0]);

    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText(/Monto \(MXN\)/i), {
      target: { value: '120' },
    });
    fireEvent.change(within(dialog).getByLabelText(/Descripción/i), {
      target: { value: 'Tacos y agua fresca en prueba' },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: /Guardar movimiento/i }));

    // Verifica que aparece en recientes y se guardó en localStorage
    expect(screen.getByText('Tacos y agua fresca en prueba')).toBeInTheDocument();
    const rawSaved = window.localStorage.getItem(STORAGE_KEY);
    expect(rawSaved).toContain('Tacos y agua fresca en prueba');

    // Navegar a Movimientos y filtrar por texto
    const navButtons = screen.getAllByRole('button', { name: /Movimientos/i });
    fireEvent.click(navButtons[0]);
    fireEvent.change(screen.getByPlaceholderText(/Buscar descripción/i), {
      target: { value: 'Tacos y agua fresca' },
    });
    expect(screen.getByText('Tacos y agua fresca en prueba')).toBeInTheDocument();

    // Navegar a Alimentación y abrir detalle de receta
    const foodButtons = screen.getAllByRole('button', { name: /Alimentación/i });
    fireEvent.click(foodButtons[0]);
    expect(screen.getByText(/Alimentación y precios locales/i)).toBeInTheDocument();

    const recipeBtn = screen.getAllByRole('button', {
      name: /Ver ingredientes y preparación/i,
    })[0];
    fireEvent.click(recipeBtn);
    expect(screen.getByText(/Preparación paso a paso/i)).toBeInTheDocument();
  });
});
