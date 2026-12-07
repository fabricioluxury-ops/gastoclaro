import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ClipboardCheck,
  Database,
  Download,
  Shield,
  Sparkles,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { StudentEvaluationModal } from '../components/StudentEvaluationModal';
import { useApp } from '../context/AppContext';
import { PRESET_ZONES } from '../data/locations';
import { AppState } from '../types';
import {
  exportBudgetConfigToJSON,
  exportTransactionsToCSV,
  exportTransactionsToJSON,
  validateAndParseBackup,
} from '../utils/storage';

interface PendingImport {
  kindLabel: string;
  summaryText: string;
  nextState: AppState;
}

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
  const [pendingImport, setPendingImport] = useState<PendingImport | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [evalModalOpen, setEvalModalOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      studentName: studentName.trim() || 'Estudiante',
      university: university.trim() || 'Universidad',
    });
  };

  const triggerDownload = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJSON = () => {
    triggerDownload(
      JSON.stringify(state, null, 2),
      `gastoclaro_respaldo_completo_${today}.json`,
      'application/json'
    );
    notify('Respaldo completo JSON exportado correctamente.', 'success');
  };

  const handleExportTransactionsJSON = () => {
    triggerDownload(
      exportTransactionsToJSON(state),
      `gastoclaro_movimientos_${today}.json`,
      'application/json'
    );
    notify('Movimientos exportados a JSON.', 'success');
  };

  const handleExportBudgetJSON = () => {
    triggerDownload(
      exportBudgetConfigToJSON(state),
      `gastoclaro_presupuesto_${today}.json`,
      'application/json'
    );
    notify('Configuración de presupuesto exportada a JSON.', 'success');
  };

  const handleExportCSV = () => {
    triggerDownload(
      exportTransactionsToCSV(state),
      `gastoclaro_movimientos_${today}.csv`,
      'text/csv;charset=utf-8;'
    );
    notify('Movimientos exportados a CSV.', 'success');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);

    const reader = new FileReader();
    reader.onload = () => {
      const result = validateAndParseBackup(String(reader.result ?? ''), file.name, state);
      if (!result.ok) {
        setImportError(result.error);
        notify(result.error, 'error');
        return;
      }
      setPendingImport({
        kindLabel: result.kindLabel,
        summaryText: result.summaryText,
        nextState: result.nextState,
      });
    };
    reader.onerror = () => {
      const msg = 'No se pudo leer el archivo seleccionado.';
      setImportError(msg);
      notify(msg, 'error');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Configuración</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Personaliza tu perfil, respalda o restaura tu información en JSON/CSV y gestiona el
          formato de validación con estudiantes.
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

        {/* Respaldo y restauración */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card space-y-4">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-brand-600" />
            <h2 className="text-base font-bold text-slate-900">Respaldo y restauración</h2>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Toda tu información se guarda localmente en <code>localStorage</code>. Descarga un
            respaldo para no perder tus datos si limpias el navegador o cambias de equipo.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleExportJSON}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="w-4 h-4 text-brand-600" />
              Respaldo completo (JSON)
            </button>
            <button
              type="button"
              onClick={handleExportTransactionsJSON}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="w-4 h-4 text-brand-600" />
              Solo movimientos (JSON)
            </button>
            <button
              type="button"
              onClick={handleExportCSV}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="w-4 h-4 text-sky-600" />
              Movimientos (CSV)
            </button>
            <button
              type="button"
              onClick={handleExportBudgetJSON}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Download className="w-4 h-4 text-violet-600" />
              Config. presupuesto (JSON)
            </button>
          </div>

          <div className="pt-1 space-y-2.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full flex items-center justify-center gap-2 rounded-xl border border-brand-300 bg-brand-50/70 px-4 py-2.5 text-xs font-bold text-brand-800 hover:bg-brand-100"
            >
              <Upload className="w-4 h-4" />
              Importar respaldo (JSON o CSV validado)
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.csv,application/json,text/csv"
              onChange={handleImportFile}
              className="hidden"
            />
            {importError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 flex items-start gap-2 text-xs text-rose-800">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{importError}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setConfirmDemoOpen(true)}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Sparkles className="w-4 h-4 text-brand-600" />
              Cargar datos de ejemplo
            </button>
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-3 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
            >
              <Trash2 className="w-4 h-4" />
              Reiniciar todos los datos
            </button>
          </div>
        </div>
      </div>

      {/* Evaluación con otros estudiantes (Observación del profesor) */}
      <div className="rounded-2xl border border-amber-200/80 bg-white p-5 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-amber-50 p-2.5 text-amber-700 shrink-0">
            <ClipboardCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">
                Evaluación con otros estudiantes
              </h2>
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                Validación pendiente
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Contiene el cuestionario breve previo, el formato de retroalimentación posterior y la
              bitácora para registrar observaciones reales de 2 a 3 compañeros durante una semana de
              uso.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setEvalModalOpen(true)}
          className="shrink-0 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800"
        >
          Abrir formato de evaluación
        </button>
      </div>

      {/* Información de privacidad y proyecto */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card flex items-start gap-3">
        <Shield className="w-5 h-5 text-brand-600 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-600 space-y-1 leading-relaxed">
          <p className="font-bold text-slate-900">Privacidad y alcance académico</p>
          <p>
            <strong>GastoClaro</strong> es un prototipo educativo desarrollado para la asignatura de
            Algoritmos y Programación (Ingeniería Mecánica — Instituto Tecnológico de Ciudad
            Madero), sin servidores remotos, sin cuentas de usuario ni integraciones bancarias.
          </p>
          <p>
            La ubicación del navegador solo se solicita si el usuario la autoriza explícitamente en
            la sección de Precios de la zona.
          </p>
        </div>
      </div>

      <ConfirmDialog
        open={pendingImport !== null}
        title={`Confirmar importación: ${pendingImport?.kindLabel ?? ''}`}
        description={
          pendingImport
            ? `${pendingImport.summaryText} ¿Deseas reemplazar tus datos actuales?`
            : ''
        }
        confirmLabel="Sí, importar respaldo"
        danger={false}
        onConfirm={() => {
          if (pendingImport) {
            importAppState(pendingImport.nextState);
          }
          setPendingImport(null);
        }}
        onCancel={() => setPendingImport(null)}
      />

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

      <StudentEvaluationModal
        open={evalModalOpen}
        onClose={() => setEvalModalOpen(false)}
        onNotify={notify}
      />
    </div>
  );
};
