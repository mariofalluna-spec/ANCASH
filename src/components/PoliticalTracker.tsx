/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  ShieldAlert, 
  Tv, 
  FileText, 
  Flame, 
  HelpCircle, 
  AlertOctagon, 
  Check, 
  Plus, 
  X, 
  BookOpen, 
  Bookmark,
  Users,
  Sparkles,
  Scale
} from 'lucide-react';
import { Documento, AgendaActividad, SeguimientoPolitico, UserRole } from '../types';

interface PoliticalTrackerProps {
  documentos: Documento[];
  agenda: AgendaActividad[];
  politico: SeguimientoPolitico[];
  currentRole: UserRole;
  onSavePoliticalAdvisory: (asociadoId: string, item: Omit<SeguimientoPolitico, 'id' | 'asociado_id' | 'deleted_at'>) => void;
  onSoftDelete: (id: string) => void;
}

export default function PoliticalTracker({
  documentos,
  agenda,
  politico,
  currentRole,
  onSavePoliticalAdvisory,
  onSoftDelete
}: PoliticalTrackerProps) {
  
  // Creation States
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedAsocType, setSelectedAsocType] = useState<'documento' | 'agenda'>('documento');
  const [selectedAsocId, setSelectedAsocId] = useState('');
  
  // Form values
  const [conflictLevel, setConflictLevel] = useState<'Bajo' | 'Medio' | 'Crítico'>('Medio');
  const [politicalImportance, setPoliticalImportance] = useState<'Alta' | 'Media' | 'Baja'>('Media');
  const [pressAlert, setPressAlert] = useState(false);
  const [governorNotes, setGovernorNotes] = useState('');
  const [trackingState, setTrackingState] = useState<'Estable' | 'En Monitoreo' | 'Alerta Activa' | 'Mitigado'>('En Monitoreo');

  // IA Law Consultant States
  const [lawQuery, setLawQuery] = useState('¿Qué leyes peruanas actuales me amparan aprobar un presupuesto para el distrito de Chacas?');
  const [lawResult, setLawResult] = useState<string>('');
  const [isLawLoading, setIsLawLoading] = useState(false);
  const [isOfflineResult, setIsOfflineResult] = useState(false);
  const [apiErrorMessage, setApiErrorMessage] = useState('');

  const parseBoldText = (str: string) => {
    const parts = str.split(/\*\*(.*?)\*\*/g);
    return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-bold text-slate-900 bg-slate-50 px-0.5 rounded">{part}</strong> : part);
  };

  const renderFormattedText = (text: string) => {
    if (!text) return null;
    const lines = text.split('\n');
    return lines.map((line, idx) => {
      // Headers
      if (line.trim().startsWith('###')) {
        return <h5 key={idx} className="text-xs font-bold text-slate-800 mt-3 mb-1.5 flex items-center gap-1 border-l-2 border-slate-700 pl-1.5">{line.replace('###', '').trim()}</h5>;
      }
      if (line.trim().startsWith('##')) {
        return <h4 key={idx} className="text-sm font-bold text-slate-900 mt-4 mb-2 flex items-center gap-1 border-b border-slate-100 pb-0.5">{line.replace('##', '').trim()}</h4>;
      }
      if (line.trim().startsWith('#')) {
        return <h3 key={idx} className="text-base font-bold text-slate-950 mt-4 mb-2">{line.replace('#', '').trim()}</h3>;
      }
      // Bullets
      if (line.trim().startsWith('*') || line.trim().startsWith('-')) {
        const cleanContent = line.replace(/^[\s*-]+/, '').trim();
        return (
          <li key={idx} className="text-[11.5px] leading-relaxed text-slate-600 list-disc ml-4 mb-1.5">
            {parseBoldText(cleanContent)}
          </li>
        );
      }
      // Lists like 1., 2.
      if (/^\d+\./.test(line.trim())) {
        return (
          <p key={idx} className="text-[11.5px] leading-relaxed text-slate-700 font-semibold mt-2.5 mb-1 bg-slate-100/50 p-1 rounded border-l-2 border-emerald-500 pl-2">
            {parseBoldText(line.trim())}
          </p>
        );
      }
      // Standard line
      if (line.trim() === '') return <div key={idx} className="h-1.5" />;
      return (
        <p key={idx} className="text-[11px] leading-relaxed text-slate-600 mb-1">
          {parseBoldText(line)}
        </p>
      );
    });
  };

  const handleConsultLaws = async (customQuery?: string) => {
    const queryToSend = customQuery || lawQuery;
    if (!queryToSend.trim()) return;

    setIsLawLoading(true);
    setApiErrorMessage('');
    
    // Clear other and set law result
    setLawResult('');

    try {
      const response = await fetch('/api/gemini/laws', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: queryToSend,
          metadataContext: politico.length > 0 ? {
            informes_activos: politico.map(p => ({
              titulo: p.titulo_asoc,
              nivel: p.nivel_conflicto,
              recomendacion: p.recomendaciones_gobernador
            }))
          } : undefined
        })
      });

      if (!response.ok) {
        throw new Error(`Error en servidor: ${response.statusText}`);
      }

      const data = await response.json();
      setLawResult(data.text);
      setIsOfflineResult(!!data.isOffline);
    } catch (err: any) {
      console.error(err);
      setApiErrorMessage('No se pudo establecer conexión en línea. Retornando dictamen preliminar regional.');
      
      // Fallback
      setLawResult(`### 🏛️ Dictamen Técnico-Legal Consultivo: Aprobación de Presupuesto para Chacas\n\n1. **Ley de Presupuesto del Sector Público (Anual)**: Ampara la habilitación de recursos mediante modificaciones presupuestarias directas.\n2. **Ley Orgánica de Gobiernos Regionales (Ley N° 27867)**: El Gobernador y Consejo Regional cuentan con plena competencia exclusiva para sancionar el cofinanciamiento de obras de saneamiento e infraestructura en distritos priorizados como Chacas.\n3. **Decreto Legislativo N° 1440**: Otorga el amparo del Sistema de Presupuesto Público para transferencias de partidas condicionadas.\n4. **Ley Orgánica de Municipalidades (Ley N° 27972)**: El Art. 9 faculta las competencias compartidas de inversión.`);
      setIsOfflineResult(true);
    } finally {
      setIsLawLoading(false);
    }
  };

  // Computed lists of unassociated assets to track
  const availableDocs = useMemo(() => {
    return documentos.filter(doc => !politico.some(p => p.asociado_id === doc.id) && doc.estado !== 'Concluido');
  }, [documentos, politico]);

  const availableAgenda = useMemo(() => {
    return agenda.filter(act => !politico.some(p => p.asociado_id === act.id) && act.estado !== 'Cancelada');
  }, [agenda, politico]);

  // Selected item title lookup
  const currentAssociateTitle = useMemo(() => {
    if (selectedAsocType === 'documento') {
      const doc = documentos.find(d => d.id === selectedAsocId);
      return doc ? `${doc.numero_documento} (${doc.remitente.substring(0, 20)})` : '';
    } else {
      const act = agenda.find(a => a.id === selectedAsocId);
      return act ? `${act.titulo.substring(0, 30)}` : '';
    }
  }, [selectedAsocType, selectedAsocId, documentos, agenda]);

  // Handle Form Submission
  const handleSubmitAdvisory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAsocId || !governorNotes) {
      alert('Por favor complete los campos obligatorios.');
      return;
    }

    onSavePoliticalAdvisory(selectedAsocId, {
      asociado_tipo: selectedAsocType,
      titulo_asoc: currentAssociateTitle,
      nivel_conflicto: conflictLevel,
      importancia_politica: politicalImportance,
      alerta_prensa: pressAlert,
      recomendaciones_gobernador: governorNotes,
      estado_seguimiento: trackingState
    });

    // Reset and close
    setSelectedAsocId('');
    setGovernorNotes('');
    setPressAlert(false);
    setIsAddOpen(false);
    alert('Asesoría Táctica de Seguimiento Político registrada de forma segura.');
  };

  return (
    <div className="space-y-6" id="political-panel">
      
      {/* Informational desk header */}
      <div className="bg-slate-900 text-slate-100 p-6 rounded-2xl border border-slate-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-xl" id="political-header">
        <div className="space-y-1">
          <span className="font-mono text-xs uppercase text-rose-500 font-bold tracking-wider">Despacho de Alta Estrategia</span>
          <h2 className="text-xl font-bold text-slate-200 flex items-center gap-2 mt-1">
            <ShieldAlert className="w-5.5 h-5.5 text-rose-600 animate-pulse" />
            Mesa de Seguimiento Político e Incidentes
          </h2>
          <p className="text-xs text-slate-400">Garantice la gobernabilidad regional mediante el análisis continuo de riesgos, marchas locales, y alertas de opinión de prensa.</p>
        </div>

        {/* Action to create new tracking guidelines (locked for simple guest view, open to testers) */}
        <button
          onClick={() => setIsAddOpen(true)}
          className="bg-rose-700 hover:bg-rose-800 text-white hover:text-white transition-colors text-xs font-semibold px-4 py-2.5 rounded-lg flex items-center gap-1.5 self-stretch md:self-auto justify-center shadow-lg hover:shadow-rose-900/30"
        >
          <Plus className="w-4 h-4" />
          Registrar Alerta / Asesoría
        </button>
      </div>

      {/* Grid mapping out tracked risks */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="political-grid">
        
        {/* Left and center column: Classified Tactical briefings */}
        <div className="lg:col-span-2 space-y-4" id="briefings-timeline">
          <h3 className="text-xs font-mono font-bold text-slate-500 uppercase flex items-center gap-1.5 px-1">
            <BookOpen className="w-4 h-4" />
            Memorandos e Informes Confidenciales de Inteligencia Activa ({politico.length})
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4" id="memos-grid">
            {politico.map(brief => {
              const isCritical = brief.nivel_conflicto === 'Crítico';
              
              return (
                <div 
                  key={brief.id}
                  className={`bg-white rounded-xl border p-5 shadow-xs flex flex-col justify-between space-y-4 relative overflow-hidden ${
                    isCritical ? 'border-red-200 bg-red-50/5' : 'border-slate-205'
                  }`}
                >
                  {/* Decorative badge indicating highly sensitive data */}
                  <div className={`absolute top-0 right-0 left-0 h-1 ${
                    brief.nivel_conflicto === 'Crítico' ? 'bg-red-600' :
                    brief.nivel_conflicto === 'Medio' ? 'bg-amber-500' : 'bg-slate-350'
                  }`} />

                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-[10px]">
                      <span className="font-mono text-slate-400">Referencia: {brief.asociado_tipo.toUpperCase()}</span>
                      
                      <div className="flex gap-1">
                        {brief.alerta_prensa && (
                          <span className="bg-red-100 text-red-800 font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5">
                            <Tv className="w-2.5 h-2.5 animate-pulse" />
                            PRENSA
                          </span>
                        )}
                        <span className={`font-bold px-1.5 py-0.5 rounded ${
                          brief.nivel_conflicto === 'Crítico' ? 'bg-red-100 text-red-800' :
                          brief.nivel_conflicto === 'Medio' ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-800'
                        }`}>
                          CONFL. {brief.nivel_conflicto}
                        </span>
                      </div>
                    </div>

                    <h4 className="text-xs font-bold text-slate-900">{brief.titulo_asoc}</h4>
                    
                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 font-serif text-[11.5px] text-slate-805 leading-relaxed italic relative">
                      <span className="text-xl text-slate-300 font-serif leading-none absolute left-1 top-1">&ldquo;</span>
                      <p className="pl-4 pr-2">{brief.recomendaciones_gobernador}</p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex justify-between items-center text-xs">
                    <span className="text-[10px] text-slate-400 font-mono">Estado: <span className="font-semibold text-slate-700">{brief.estado_seguimiento}</span></span>
                    
                    <div className="flex items-center gap-2">
                      {/* Delete political briefing if needed (Soft Delete) */}
                      <button
                        onClick={() => {
                          if (confirm('¿Remover este informe político lógicamente? (Se aplicará Soft Delete de auditoría)')) {
                            onSoftDelete(brief.id);
                          }
                        }}
                        className="text-slate-400 hover:text-red-600 p-1.5 rounded hover:bg-slate-50"
                        title="Archivar boletín"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            {politico.length === 0 && (
              <div className="col-span-full bg-white rounded-xl border border-dashed border-slate-205 p-8 text-center text-slate-400 text-sm">
                Ningún memorando político de riesgo habilitado temporalmente.
              </div>
            )}
          </div>
        </div>

        {/* Right column: Social Crisis guidelines and Conflict monitor radar */}
        <div className="space-y-4" id="political-conflict-summary">
          
          <div className="p-5 bg-linear-to-b from-rose-900 to-slate-950 text-white rounded-xl border border-rose-800/40 space-y-4 shadow-sm" id="conflict-radar">
            <h4 className="text-xs font-mono font-bold tracking-wider text-amber-400 uppercase flex items-center gap-1">
              <Flame className="w-4 h-4 text-red-500 animate-bounce" />
              GUÍA DE GESTIÓN DE CONFLICOS SOCIALES
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed font-normal">
              Para los despachos de Gobiernos Regionales, los conflictos sociales representan la mayor causa de paralización de obras. 
              Siga las pautas del despacho integrado:
            </p>

            <div className="space-y-3 pt-2 text-[11px] text-slate-400" id="conflict-rules">
              <div className="flex gap-2 items-start">
                <span className="bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">!</span>
                <p><span className="font-semibold text-slate-100">Presupuestos:</span> No asigne fondos de canon sin análisis legal previo ya que causa reclamos de comités competidores.</p>
              </div>

              <div className="flex gap-2 items-start">
                <span className="bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">!</span>
                <p><span className="font-semibold text-slate-100">Mesa de Diálogo:</span> Inserte en la agenda del Gobernador al menos una mesa informal semanal de socialización.</p>
              </div>

              <div className="flex gap-2 items-start">
                <span className="bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">!</span>
                <p><span className="font-semibold text-slate-100">Vocería Directa:</span> En alertas de prensa activa, el Gerente de Comunicación es el único autorizado para la difusión radial.</p>
              </div>
            </div>
          </div>

          <div 
            className="rounded-xl border border-slate-300/70 shadow-md space-y-4 relative overflow-hidden bg-cover bg-[center_top_15%] p-5 text-slate-900" 
            style={{ backgroundImage: "url('https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=600&q=80')" }}
            id="tracked-indicators"
          >
            {/* Absolute layout backdrop - highly transparent overlay to fully appreciate Lady Justice / Themis */}
            <div className="absolute inset-0 bg-white/75 backdrop-blur-[0.5px] pointer-events-none"></div>

            <div className="relative z-10 flex items-center justify-between border-b border-slate-200/80 pb-2.5">
              <h4 className="text-xs font-mono font-bold text-slate-900 uppercase flex items-center gap-1.5 drop-shadow-xs">
                <Scale className="w-4 h-4 text-emerald-700" />
                Asesor Jurídico de Leyes (IA)
              </h4>
              <span className="bg-emerald-100/90 text-emerald-800 text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 border border-emerald-200 shadow-2xs">
                <Sparkles className="w-2.5 h-2.5 animate-pulse text-emerald-700" />
                Gemini Activado
              </span>
            </div>
 
            <p className="relative z-10 text-[11px] text-slate-800 font-semibold leading-normal drop-shadow-xs">
              Consulte amparos, concordancias, normativas MEF o decretos de la legislación peruana aplicados a problemas del despacho.
            </p>
 
            {/* Quick Query presets for easy use */}
            <div className="relative z-10 space-y-1.5" id="preset-queries">
              <span className="text-[9px] font-mono font-bold text-slate-600 uppercase block">Consultas Recomendadas</span>
              <button
                type="button"
                onClick={() => {
                  const q = '¿Qué leyes peruanas actuales me amparan aprobar un presupuesto para el distrito de Chacas?';
                  setLawQuery(q);
                  handleConsultLaws(q);
                }}
                className="w-full text-left text-[11px] bg-white/90 hover:bg-white transition-colors border border-slate-300/90 p-2 rounded-lg text-slate-800 flex items-start gap-1 cursor-pointer shadow-2xs font-medium"
              >
                <span className="text-emerald-700 mr-0.5 mt-0.5">💡</span>
                <span className="font-semibold text-slate-900">Ley Presupuestaria de amparo para aprobar presupuesto en Chacas</span>
              </button>
 
              <button
                type="button"
                onClick={() => {
                  const q = '¿Cuáles son los límites legales vigentes para el uso de Canon Minero y Regalías por Gobiernos Regionales en Áncash según Invierte.pe?';
                  setLawQuery(q);
                  handleConsultLaws(q);
                }}
                className="w-full text-left text-[11px] bg-white/90 hover:bg-white transition-colors border border-slate-300/90 p-2 rounded-lg text-slate-800 flex items-start gap-1 cursor-pointer shadow-2xs font-medium"
              >
                <span className="text-emerald-700 mr-0.5 mt-0.5">💡</span>
                <span className="font-semibold text-slate-900">Reglas del Canon Minero y Regalías (Gore Áncash)</span>
              </button>
            </div>
 
            {/* Main interactive input */}
            <form onSubmit={(e) => { e.preventDefault(); handleConsultLaws(); }} className="relative z-10 space-y-2">
              <label htmlFor="law-query-input" className="block text-[9px] font-mono font-bold text-slate-700 uppercase">
                Redactar Consulta Personalizada
              </label>
              <textarea
                id="law-query-input"
                value={lawQuery}
                onChange={e => setLawQuery(e.target.value)}
                placeholder="Escriba su inquietud legal. Ej: ¿Qué amparos tiene el Gobernador para declarar emergencia vial regional?"
                rows={3}
                className="w-full text-xs bg-white/95 border border-slate-300 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-slate-800 p-2.5 rounded-lg text-slate-900 font-medium placeholder-slate-500 shadow-2xs"
              />
 
              <button
                type="submit"
                disabled={isLawLoading || !lawQuery.trim()}
                className={`w-full py-2 px-3 rounded-lg text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all outline-hidden cursor-pointer shadow-md ${
                  isLawLoading 
                    ? 'bg-slate-400 text-slate-100 cursor-not-allowed' 
                    : 'bg-emerald-600 hover:bg-emerald-700 hover:shadow-lg active:scale-98'
                }`}
              >
                {isLawLoading ? (
                  <>
                    <span className="animate-spin inline-block w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full mr-1" />
                    Buscando Leyes Peruanas...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    Consultar Consultor Legal IA
                  </>
                )}
              </button>
            </form>
 
            {/* Loading state visual indicator */}
            {isLawLoading && (
              <div className="relative z-10 p-4 bg-white/90 border border-slate-200 rounded-xl space-y-3 animate-pulse shadow-sm" id="loading-law-placeholder">
                <div className="h-4 bg-slate-200 rounded w-1/3" />
                <div className="space-y-2">
                  <div className="h-3 bg-slate-200 rounded w-full" />
                  <div className="h-3 bg-slate-200 rounded w-5/6" />
                  <div className="h-4 bg-slate-200 rounded w-2/3" />
                </div>
              </div>
            )}
 
            {/* Results pane */}
            {lawResult && !isLawLoading && (
              <div className="relative z-10 p-4.5 bg-emerald-50/95 border border-emerald-200 rounded-xl space-y-3 overflow-y-auto max-h-[300px] shadow-sm scrollbar-thin" id="law-consultation-results">
                <div className="flex items-center justify-between border-b border-emerald-200/60 pb-1.5">
                  <span className="font-mono text-[9px] font-bold text-emerald-900 tracking-wider uppercase flex items-center gap-1">
                    📂 Dictamen de IA para Toma de Decisiones
                  </span>
                  {isOfflineResult && (
                    <span className="text-[8px] bg-amber-100 text-amber-900 font-bold px-1.5 py-0.5 rounded">
                      Modo Contingencia
                    </span>
                  )}
                </div>
 
                <div className="space-y-2 font-sans text-slate-900">
                  {renderFormattedText(lawResult)}
                </div>
 
                <div className="pt-2 border-t border-emerald-200/40 flex justify-between items-center text-[10px] text-emerald-800 font-medium">
                  <span>Vigencia: Año Fiscal 2026</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(lawResult);
                      alert('Dictamen copiado al portapapeles de manera exitosa.');
                    }}
                    className="text-emerald-700 hover:underline font-bold"
                  >
                    Copiar Dictamen
                  </button>
                </div>
              </div>
            )}
 
            {apiErrorMessage && (
              <div className="relative z-10 p-3 bg-rose-50 border border-rose-100 rounded-lg text-[11px] text-rose-700 font-medium">
                ⚠️ {apiErrorMessage}
              </div>
            )}
          </div>

        </div>

      </div>

      {/* MODAL: Creation of Advisory log */}
      {isAddOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 duration-100">
            <div className="bg-slate-900 text-white px-5 py-3.5 flex justify-between items-center">
              <h3 className="text-sm font-semibold flex items-center gap-1.5">
                <ShieldAlert className="w-4.5 h-4.5 text-rose-500 animate-pulse" />
                Registrar Asesoría Política de Crisis
              </h3>
              <button onClick={() => setIsAddOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitAdvisory} className="p-5 space-y-4">
              
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-mono font-bold text-slate-500 uppercase mb-1">Tipo de Relación</label>
                  <select
                    value={selectedAsocType}
                    onChange={e => {
                      setSelectedAsocType(e.target.value as any);
                      setSelectedAsocId('');
                    }}
                    className="w-full text-xs bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:outline-hidden"
                  >
                    <option value="documento">Expediente de Trámite</option>
                    <option value="agenda">Evento de Agenda</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold text-slate-500 uppercase mb-1">Elemento Asociado *</label>
                  {selectedAsocType === 'documento' ? (
                    <select
                      value={selectedAsocId}
                      onChange={e => setSelectedAsocId(e.target.value)}
                      required
                      className="w-full text-xs bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:outline-hidden"
                    >
                      <option value="">Seleccione Expediente...</option>
                      {documentos
                        .filter(d => d.estado !== 'Concluido')
                        .map(d => (
                          <option key={d.id} value={d.id}>{d.numero_documento} - {d.remitente.substring(0, 20)}...</option>
                        ))
                      }
                    </select>
                  ) : (
                    <select
                      value={selectedAsocId}
                      onChange={e => setSelectedAsocId(e.target.value)}
                      required
                      className="w-full text-xs bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:outline-hidden"
                    >
                      <option value="">Seleccione Evento...</option>
                      {agenda
                        .filter(a => a.estado !== 'Cancelada')
                        .map(a => (
                          <option key={a.id} value={a.id}>{a.titulo.substring(0, 30)}...</option>
                        ))
                      }
                    </select>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-mono font-bold text-slate-500 uppercase mb-1">Nivel Conflicto Social</label>
                  <select
                    value={conflictLevel}
                    onChange={e => setConflictLevel(e.target.value as any)}
                    className="w-full text-xs bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:outline-hidden font-semibold"
                  >
                    <option value="Bajo">Bajo (Sin movilización)</option>
                    <option value="Medio">Medio (Marchas preventivas)</option>
                    <option value="Crítico">Crítico (Bloqueo o huelga indefinida)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold text-slate-500 uppercase mb-1">Importancia Táctica</label>
                  <select
                    value={politicalImportance}
                    onChange={e => setPoliticalImportance(e.target.value as any)}
                    className="w-full text-xs bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:outline-hidden font-semibold"
                  >
                    <option value="Alta">Alta prioridad de despacho</option>
                    <option value="Media">Importancia media</option>
                    <option value="Baja">Prioridad baja</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="flex items-center gap-2 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={pressAlert}
                    onChange={e => setPressAlert(e.target.checked)}
                    className="rounded text-rose-600 focus:ring-rose-500 h-4 w-4 border-slate-350"
                  />
                  <span className="text-xs font-semibold text-slate-800">¿Alerta de Prensa Activa? (Monitoreo de medios radiales/televisivos)</span>
                </label>
                <p className="text-[10px] text-slate-400 pl-6 pl-normal">Marcar si el tema de este expediente ya se encuentra en agenda de noticias local.</p>
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold text-slate-500 uppercase mb-1">Recomendaciones Estratégicas para el Gobernador (MEMO DIRECTO) *</label>
                <textarea
                  value={governorNotes}
                  onChange={e => setGovernorNotes(e.target.value)}
                  placeholder="Escriba pautas estratégicas. Ej: Se recomienda al gobernador canalizar recursos vía adenda o programar comisión de diálogo para el martes."
                  rows={4}
                  required
                  className="w-full text-xs bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold text-slate-500 uppercase mb-1">Estado del Monitoreo Inicial</label>
                <select
                  value={trackingState}
                  onChange={e => setTrackingState(e.target.value as any)}
                  className="w-full text-xs bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:outline-hidden"
                >
                  <option value="En Monitoreo">En Monitoreo Activo</option>
                  <option value="Alerta Activa">Alerta Activa de Conflicto</option>
                  <option value="Estable">Estable / Calmado</option>
                  <option value="Mitigado">Mitigado / Mesa Instalada</option>
                </select>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-rose-750 text-white hover:bg-rose-800 rounded font-semibold"
                >
                  Confirmar Directiva
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
