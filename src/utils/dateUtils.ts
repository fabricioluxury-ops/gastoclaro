import { WeekStartDay } from '../types';

/**
 * Convierte un objeto Date a cadena YYYY-MM-DD usando la zona horaria local
 * (evita desplazamientos de día producidos por toISOString() en UTC).
 */
export function toLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Verifica si una cadena YYYY-MM-DD representa una fecha calendario real y válida.
 */
export function isValidLocalDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const parsed = new Date(y, m - 1, d, 0, 0, 0, 0);
  return (
    parsed.getFullYear() === y &&
    parsed.getMonth() === m - 1 &&
    parsed.getDate() === d
  );
}

/**
 * Parsea YYYY-MM-DD como fecha local a las 00:00:00.
 */
export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

export function addDays(dateStr: string, days: number): string {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + days);
  return toLocalDateString(d);
}

export interface WeekRange {
  start: string; // YYYY-MM-DD
  end: string;   // YYYY-MM-DD (inclusivo)
  daysElapsed: number;   // 1..7 si referencia está en la semana
  daysRemaining: number; // incluyendo hoy: 7..1
}

/**
 * Obtiene el rango semanal (7 días) al que pertenece `referenceDate`,
 * respetando el día de inicio configurado por el usuario (0=Dom..6=Sáb).
 */
export function getWeekRange(
  referenceDate: string,
  weekStartDay: WeekStartDay = 1
): WeekRange {
  const ref = parseLocalDate(referenceDate);
  const currentDay = ref.getDay(); // 0..6
  const diffToStart = (currentDay - weekStartDay + 7) % 7;

  const startDate = new Date(ref);
  startDate.setDate(ref.getDate() - diffToStart);

  const endDate = new Date(startDate);
  endDate.setDate(startDate.getDate() + 6);

  const daysElapsed = diffToStart + 1;
  const daysRemaining = 7 - diffToStart;

  return {
    start: toLocalDateString(startDate),
    end: toLocalDateString(endDate),
    daysElapsed,
    daysRemaining,
  };
}

export function isDateInRange(dateStr: string, start: string, end: string): boolean {
  return dateStr >= start && dateStr <= end;
}

export function getMonthRange(referenceDate: string): { start: string; end: string } {
  const ref = parseLocalDate(referenceDate);
  const start = new Date(ref.getFullYear(), ref.getMonth(), 1);
  const end = new Date(ref.getFullYear(), ref.getMonth() + 1, 0);
  return {
    start: toLocalDateString(start),
    end: toLocalDateString(end),
  };
}

export function getShortWeekdayLabel(dateStr: string): string {
  const labels = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  return labels[parseLocalDate(dateStr).getDay()];
}

export function formatReadableDate(dateStr: string): string {
  const months = [
    'ene', 'feb', 'mar', 'abr', 'may', 'jun',
    'jul', 'ago', 'sep', 'oct', 'nov', 'dic',
  ];
  const d = parseLocalDate(dateStr);
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatShortDate(dateStr: string): string {
  const months = [
    'ene', 'feb', 'mar', 'abr', 'may', 'jun',
    'jul', 'ago', 'sep', 'oct', 'nov', 'dic',
  ];
  const d = parseLocalDate(dateStr);
  return `${d.getDate()} ${months[d.getMonth()]}`;
}
