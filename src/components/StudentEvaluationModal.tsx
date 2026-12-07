import React, { useEffect, useState } from 'react';
import { ClipboardCheck, Download, FileText, Users, X } from 'lucide-react';

export interface ParticipantEvaluation {
  id: string;
  alias: string;
  prevMethod: string;
  prevDifficulty: string;
  desiredInfo: string;
  postUseful: string;
  postAlertsHelped: string;
  observations: string;
}

const EVAL_STORAGE_KEY = 'gastoclaro_student_evaluation_v1';

const DEFAULT_PARTICIPANTS: ParticipantEvaluation[] = [
  {
    id: 'p1',
    alias: '',
    prevMethod: '',
    prevDifficulty: '',
    desiredInfo: '',
    postUseful: '',
    postAlertsHelped: '',
    observations: '',
  },
  {
    id: 'p2',
    alias: '',
    prevMethod: '',
    prevDifficulty: '',
    desiredInfo: '',
    postUseful: '',
    postAlertsHelped: '',
    observations: '',
  },
  {
    id: 'p3',
    alias: '',
    prevMethod: '',
    prevDifficulty: '',
    desiredInfo: '',
    postUseful: '',
    postAlertsHelped: '',
    observations: '',
  },
];

interface StudentEvaluationState {
  status: 'pendiente' | 'en_curso' | 'completado';
  period: string;
  summary: string;
  participants: ParticipantEvaluation[];
}

function loadEvaluationState(): StudentEvaluationState {
  try {
    const raw = window.localStorage.getItem(EVAL_STORAGE_KEY);
    if (!raw) {
      return {
        status: 'pendiente',
        period: '',
        summary: '',
        participants: DEFAULT_PARTICIPANTS,
      };
    }
    const parsed = JSON.parse(raw) as Partial<StudentEvaluationState>;
    return {
      status: parsed.status ?? 'pendiente',
      period: parsed.period ?? '',
      summary: parsed.summary ?? '',
      participants:
        Array.isArray(parsed.participants) && parsed.participants.length > 0
          ? parsed.participants
          : DEFAULT_PARTICIPANTS,
    };
  } catch {
    return {
      status: 'pendiente',
      period: '',
      summary: '',
      participants: DEFAULT_PARTICIPANTS,
    };
  }
}

export function buildEvaluationMarkdown(evalState: StudentEvaluationState): string {
  const statusText =
    evalState.status === 'completado'
      ? 'Completada'
      : evalState.status === 'en_curso'
        ? 'En curso'
        : 'Validación pendiente';

  const rows = evalState.participants
    .map((p, idx) => {
      const label = p.alias.trim() || `Participante ${idx + 1} (Pendiente)`;
      const m = p.prevMethod.trim() || '_Por registrar_';
      const d = p.prevDifficulty.trim() || '_Por registrar_';
      const w = p.desiredInfo.trim() || '_Por registrar_';
      const u = p.postUseful.trim() || '_Por registrar_';
      const a = p.postAlertsHelped.trim() || '_Por registrar_';
      const o = p.observations.trim() || '_Por registrar_';
      return `| ${label} | ${m} | ${d} | ${w} | ${u} | ${a} | ${o} |`;
    })
    .join('\n');

  return `# Evaluación de GastoClaro con Otros Estudiantes

- **Estado de la validación:** ${statusText}
- **Periodo de prueba (1 semana):** ${evalState.period.trim() || '_Pendiente por definir_'}

## Cuestionario breve previo al uso
1. ¿Cómo administras actualmente tu dinero durante la semana?
2. ¿Qué dificultades tienes para controlar tus gastos?
3. ¿Qué información te gustaría consultar en una aplicación?

## Formato de retroalimentación posterior (tras 1 semana)
1. ¿Consideras útil registrar tus ingresos y gastos cotidianos?
2. ¿El presupuesto semanal y las alertas te ayudaron a organizarte mejor?
3. ¿Qué observaciones o mejoras sugieres?

## Registro de observaciones por participante

| Participante | Administración previa | Dificultades | Info deseada | ¿Útil registrar movimientos? | ¿Ayudó presupuesto y alertas? | Observaciones |
| --- | --- | --- | --- | --- | --- | --- |
${rows}

## Resumen de resultados
${evalState.summary.trim() || '_Validación pendiente de completar al finalizar la semana de pruebas con los participantes._'}
`;
}

interface StudentEvaluationModalProps {
  open: boolean;
  onClose: () => void;
  onNotify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const StudentEvaluationModal: React.FC<StudentEvaluationModalProps> = ({
  open,
  onClose,
  onNotify,
}) => {
  const [evalState, setEvalState] = useState<StudentEvaluationState>(() => loadEvaluationState());
  const [activeTab, setActiveTab] = useState<'guide' | 'capture'>('guide');

  useEffect(() => {
    try {
      window.localStorage.setItem(EVAL_STORAGE_KEY, JSON.stringify(evalState));
    } catch {
      // Ignorar si almacenamiento no está disponible
    }
  }, [evalState]);

  if (!open) return null;

  const updateParticipant = (
    idx: number,
    field: keyof ParticipantEvaluation,
    value: string
  ) => {
    setEvalState((prev) => ({
      ...prev,
      participants: prev.participants.map((p, i) =>
        i === idx ? { ...p, [field]: value } : p
      ),
    }));
  };

  const handleDownloadMarkdown = () => {
    const md = buildEvaluationMarkdown(evalState);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'GastoClaro_Evaluacion_Estudiantes.md';
    a.click();
    URL.revokeObjectURL(url);
    onNotify('Formato de evaluación descargado en Markdown.', 'success');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="eval-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-0 sm:p-4 animate-fade-in"
    >
      <div className="w-full sm:max-w-3xl rounded-t-3xl sm:rounded-2xl bg-white p-6 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto animate-slide-up">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
              <Users className="w-3.5 h-3.5" />
              {evalState.status === 'pendiente'
                ? 'Validación pendiente con otros estudiantes'
                : evalState.status === 'en_curso'
                  ? 'Pruebas en curso'
                  : 'Validación completada'}
            </span>
            <h2 id="eval-modal-title" className="mt-2 text-lg font-extrabold text-slate-900">
              Protocolo de pruebas con compañeros (1 semana)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Formato para aplicar con 2 o 3 compañeros que administren un presupuesto semanal.
              No contiene respuestas ficticias.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar evaluación"
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 inline-flex gap-1.5 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors ${
              activeTab === 'guide' ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600'
            }`}
          >
            Cuestionarios previo y posterior
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('capture')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors ${
              activeTab === 'capture' ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600'
            }`}
          >
            Bitácora de participantes (3)
          </button>
        </div>

        {activeTab === 'guide' ? (
          <div className="mt-4 space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <FileText className="w-4 h-4 text-brand-600" />
                1. Cuestionario breve previo al uso
              </div>
              <ol className="list-decimal list-inside text-xs text-slate-700 space-y-1.5">
                <li>¿Cómo administras actualmente tu dinero durante la semana?</li>
                <li>¿Qué dificultades tienes para controlar tus gastos cotidianos?</li>
                <li>¿Qué información te gustaría poder consultar en una aplicación de gastos?</li>
              </ol>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <ClipboardCheck className="w-4 h-4 text-brand-600" />
                2. Formato de retroalimentación posterior (después de 1 semana)
              </div>
              <ol className="list-decimal list-inside text-xs text-slate-700 space-y-1.5">
                <li>¿Consideras útil registrar tus ingresos y gastos en GastoClaro? ¿Por qué?</li>
                <li>
                  ¿El presupuesto semanal y las alertas al acercarte o superar el límite te ayudaron
                  a organizarte mejor?
                </li>
                <li>¿Qué mejorarías en la claridad de los resúmenes, gráficas o filtros?</li>
              </ol>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-950">
              <strong>Nota académica:</strong> Esta sección permanece sin datos inventados hasta que
              registres las respuestas reales de tus 2 o 3 compañeros tras probar la aplicación.
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Estado de la validación
                </label>
                <select
                  value={evalState.status}
                  onChange={(e) =>
                    setEvalState((prev) => ({
                      ...prev,
                      status: e.target.value as StudentEvaluationState['status'],
                    }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs font-semibold"
                >
                  <option value="pendiente">Validación pendiente</option>
                  <option value="en_curso">En curso (semana de prueba)</option>
                  <option value="completado">Completada</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Periodo de prueba
                </label>
                <input
                  type="text"
                  placeholder="Ej. Pendiente / 7 al 14 de diciembre"
                  value={evalState.period}
                  onChange={(e) =>
                    setEvalState((prev) => ({ ...prev, period: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="space-y-3">
              {evalState.participants.map((p, idx) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-slate-200 p-3.5 space-y-2.5 bg-slate-50/40"
                >
                  <p className="text-xs font-bold text-slate-800">
                    Participante {idx + 1} (vacío hasta recibir respuesta real)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Iniciales o alias (cuando participe)"
                      value={p.alias}
                      onChange={(e) => updateParticipant(idx, 'alias', e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="¿Cómo administraba antes su dinero?"
                      value={p.prevMethod}
                      onChange={(e) => updateParticipant(idx, 'prevMethod', e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Dificultades para controlar gastos"
                      value={p.prevDifficulty}
                      onChange={(e) => updateParticipant(idx, 'prevDifficulty', e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Información que le gustaría consultar"
                      value={p.desiredInfo}
                      onChange={(e) => updateParticipant(idx, 'desiredInfo', e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="¿Le fue útil registrar movimientos?"
                      value={p.postUseful}
                      onChange={(e) => updateParticipant(idx, 'postUseful', e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="¿Presupuesto y alertas le ayudaron?"
                      value={p.postAlertsHelped}
                      onChange={(e) => updateParticipant(idx, 'postAlertsHelped', e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Observaciones y sugerencias del participante"
                    value={p.observations}
                    onChange={(e) => updateParticipant(idx, 'observations', e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                  />
                </div>
              ))}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Resumen general de resultados (completar al finalizar la semana)
              </label>
              <textarea
                rows={3}
                placeholder="Pendiente de completar con los resultados reales de los participantes..."
                value={evalState.summary}
                onChange={(e) => setEvalState((prev) => ({ ...prev, summary: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs"
              />
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-wrap justify-between items-center gap-2 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-2 text-xs font-bold text-brand-800 hover:bg-brand-100"
          >
            <Download className="w-4 h-4" />
            Descargar formato (.md)
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
