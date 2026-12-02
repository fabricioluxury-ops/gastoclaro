import React, { useRef, useState } from 'react';
import {
  Database,
  Download,
  Shield,
  Sparkles,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { useApp } from '../context/AppContext';
import { PRESET_ZONES } from '../data/locations';
import { AppState } from '../types';
import { exportTransactionsToCSV } from '../utils/storage';

export const Settings: React.FC = () => {
  const {
    state,
    today,
    updateProfile,
    setSelectedZone,
    loadDemoData,
    resetAllData,
    importAppState,
    notify,
  } = useApp();

  const [studentName, setStudentName] = useState(state.profile.studentName);
  const [university, setUniversity] = useState(state.profile.university);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [confirmDemoOpen, setConfirmDemoOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      studentName: studentName.trim() || 'Estudiante',
      university: university.trim() || 'Universidad',
    });
  };

  const handleExportJSON = () => {
    const json = JSON.stringify(state, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gastoclaro_respaldo_${today}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Respaldo JSON exportado correctamente.', 'success');
  };

  const handleExportCSV = () => {
    const csv = exportTransactionsToCSV(state);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gastoclaro_movimientos_${today}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Movimientos exportados a CSV.', 'success');
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppState;
        if (
          !parsed ||
          typeof parsed !== 'object' ||
          !parsed.budget ||
          !Array.isArray(parsed.transactions)
        ) {
          throw new Error('Formato inválido');
        }
        importAppState(parsed);
      } catch {
        notify('El archivo seleccionado no es un respaldo válido de GastoClaro.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Configuración</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Personaliza tu perfil, respalda tu información en JSON/CSV o reinicia los datos locales.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Perfil */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card space-y-4"
        >
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-brand-600" />
            <h2 className="text-base font-bold text-slate-900">Perfil del estudiante</h2>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nombre o apodo
            </label>
            <input
              type="text"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Institución educativa
            </label>
            <input
              type="text"
              value={university}
              onChange={(e) => setUniversity(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Ciudad / zona predeterminada
            </label>
            <select
              value={
                PRESET_ZONES.some((z) => z.id === state.profile.selectedZone.id)
                  ? state.profile.selectedZone.id
                  : ''
              }
              onChange={(e) => {
                const zone = PRESET_ZONES.find((z) => z.id === e.target.value);
                if (zone) setSelectedZone(zone);
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm"
            >
              <option value="" disabled>
                {state.profile.selectedZone.name}
              </option>
              {PRESET_ZONES.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Guardar perfil
          </button>
        </form>

        {/* Respaldo y datos */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card space-y-4">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-brand-600" />
            <h2 className="text-base font-bold text-slate-900">Datos y respaldos</h2>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Toda tu información se almacena localmente en tu navegador (<code>localStorage</code>).
            No se envía a servidores ni requiere cuentas. Exporta un respaldo si cambiarás de navegador.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleExportJSON}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="w-4 h-4 text-brand-600" />
              Respaldo completo (JSON)
            </button>
            <button
              type="button"
              onClick={handleExportCSV}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="w-4 h-4 text-sky-600" />
              Movimientos (CSV)
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Upload className="w-4 h-4 text-slate-600" />
              Importar respaldo JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportJSON}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => setConfirmDemoOpen(true)}
              className="flex items-center justify-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-xs font-semibold text-brand-800 hover:bg-brand-100"
            >
              <Sparkles className="w-4 h-4" />
              Cargar datos de ejemplo
            </button>
          </div>

          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="w-full flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
            >
              <Trash2 className="w-4 h-4" />
              Reiniciar todos los datos (empezar en blanco)
            </button>
          </div>
        </div>
      </div>

      {/* Información de privacidad y proyecto */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card flex items-start gap-3">
        <Shield className="w-5 h-5 text-brand-600 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-600 space-y-1 leading-relaxed">
          <p className="font-bold text-slate-900">Privacidad y alcance académico</p>
          <p>
            <strong>GastoClaro</strong> es una aplicación web enfocada en estudiantes universitarios,
            evolucionada a partir del anteproyecto académico de la asignatura de Algoritmos y
            Programación (Ingeniería Mecánica — Instituto Tecnológico de Ciudad Madero).
          </p>
          <p>
            La ubicación del navegador solo se solicita si el usuario la autoriza explícitamente en
            la sección de Precios de la zona. Ninguna credencial o dato financiero personal sale de
            tu dispositivo.
          </p>
        </div>
      </div>

      <ConfirmDialog
        open={confirmResetOpen}
        title="Reiniciar todos los datos"
        description="Se eliminarán tus movimientos, compromisos, ahorros, lista de compras y precios personalizados guardados en este navegador. Esta acción no se puede deshacer."
        confirmLabel="Sí, reiniciar todo"
        onConfirm={() => {
          resetAllData();
          setConfirmResetOpen(false);
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />

      <ConfirmDialog
        open={confirmDemoOpen}
        title="Cargar datos de ejemplo"
        description="Esto reemplazará tus registros actuales con un escenario de ejemplo de un estudiante foráneo en Ciudad Madero para probar todas las funciones."
        confirmLabel="Cargar ejemplo"
        danger={false}
        onConfirm={() => {
          loadDemoData();
          setConfirmDemoOpen(false);
        }}
        onCancel={() => setConfirmDemoOpen(false)}
      />
    </div>
  );
};
