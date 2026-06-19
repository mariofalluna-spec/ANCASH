/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  FileCheck, 
  ClipboardList, 
  CheckCircle, 
  HelpCircle, 
  UserCheck, 
  PenTool, 
  Slash,
  SquareCheck,
  AlertTriangle,
  ThumbsUp,
  ThumbsDown,
  Clock,
  Trash2
} from 'lucide-react';
import { Documento, FiltroTecnicoLegal, UserRole } from '../types';

interface LegalFilterProps {
  documentos: Documento[];
  filtros: FiltroTecnicoLegal[];
  currentRole: UserRole;
  userName: string;
  onSaveFilter: (docId: string, filter: Omit<FiltroTecnicoLegal, 'id' | 'documento_id' | 'deleted_at'>) => void;
  onDeleteFilter: (filterId: string) => void;
  onUpdateDocumentStatus: (docId: string, updates: Partial<Documento>) => void;
}

export default function LegalFilter({
  documentos,
  filtros,
  currentRole,
  userName,
  onSaveFilter,
  onDeleteFilter,
  onUpdateDocumentStatus
}: LegalFilterProps) {
  
  // Selection
  const [selectedDocId, setSelectedDocId] = useState<string>('');

  // Modal state for deleting evaluation
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // Active advisors form state
  const [feasibility, setFeasibility] = useState(false); // Viabilidad técnica
  const [budgetApproved, setBudgetApproved] = useState(false); // Presupuesto Aprobado
  const [normativeMatch, setNormativeMatch] = useState(false); // No colisión de normas
  const [legalComments, setLegalComments] = useState('');
  const [technicalComments, setTechnicalComments] = useState('');
  const [evaluatorSignature, setEvaluatorSignature] = useState('');
  const [filterState, setFilterState] = useState<'Aprobado' | 'Observado' | 'Rechazado' | 'Pendiente'>('Pendiente');

  // Filter out documents in 'En Filtro' state to highlight them, but allow reading all
  const filteredDocsForReview = useMemo(() => {
    return documentos.filter(d => d.estado === 'En Filtro' || d.area_actual === 'Asesoria Legal' || d.area_actual === 'Asesoria Tecnica');
  }, [documentos]);

  const selectedDoc = useMemo(() => {
    return documentos.find(d => d.id === selectedDocId) || null;
  }, [documentos, selectedDocId]);

  // Find existing evaluations
  const activeEvaluacion = useMemo(() => {
    if (!selectedDocId) return null;
    return filtros.find(f => f.documento_id === selectedDocId && f.deleted_at === null) || null;
  }, [filtros, selectedDocId]);

  // Populate form fields if evaluations exist
  React.useEffect(() => {
    if (activeEvaluacion) {
      setFeasibility(activeEvaluacion.viabilidad_tecnica);
      setBudgetApproved(activeEvaluacion.presupuesto_aprobado);
      setNormativeMatch(activeEvaluacion.compatibilidad_normativa);
      setLegalComments(activeEvaluacion.comentarios_legales || '');
      setTechnicalComments(activeEvaluacion.comentarios_tecnicos || '');
      setEvaluatorSignature(activeEvaluacion.firma_evaluador || '');
      setFilterState(activeEvaluacion.estado_filtro);
    } else {
      // Defaults
      setFeasibility(false);
      setBudgetApproved(false);
      setNormativeMatch(false);
      setLegalComments('');
      setTechnicalComments('');
      setEvaluatorSignature(currentRole.includes('Asesor') ? `${userName} (${currentRole})` : '');
      setFilterState('Pendiente');
    }
  }, [activeEvaluacion, selectedDocId, currentRole, userName]);

  // Handle saving the filter
  const handleSaveAssessment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDocId) return;

    if (!evaluatorSignature) {
      alert('Se requiere la firma del evaluador responsable para sellar el dictamen.');
      return;
    }

    onSaveFilter(selectedDocId, {
      viabilidad_tecnica: feasibility,
      presupuesto_aprobado: budgetApproved,
      compatibilidad_normativa: normativeMatch,
      comentarios_legales: legalComments,
      comentarios_tecnicos: technicalComments,
      firma_evaluador: evaluatorSignature,
      fecha_evaluacion: new Date().toISOString(),
      estado_filtro: filterState
    });

    // Automatically transition document stage depending on filter results
    let docUpdates: Partial<Documento> = {};
    if (filterState === 'Aprobado') {
      docUpdates.area_actual = 'Gerencia General'; // Automatically escalate to director
      docUpdates.estado = 'En Filtro';
    } else if (filterState === 'Observado' || filterState === 'Rechazado') {
      docUpdates.estado = 'En Filtro'; // Stays in filter review with warnings
    }

    onUpdateDocumentStatus(selectedDocId, docUpdates);
    alert('Dictamen Técnico-Legal registrado exitosamente. El trámite ha sido actualizado.');
  };

  return (
    <div className="space-y-6" id="filter-panel">
      
      {/* Description banner */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4" id="legal-banner">
        <div className="space-y-1">
          <h2 className="text-md font-semibold text-slate-800 flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-blue-700" />
            Mesa de Filtro Técnico-Legal de Asesores
          </h2>
          <p className="text-xs text-slate-400">
            Marco formal para la depuración normativa, viabilidad de presupuestos y prevención de contingencias administrativas.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="filter-grid">
        
        {/* Left Column: Select Expedientes and view list */}
        <div className="space-y-4" id="review-documents-list">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4">
            <h3 className="text-xs font-mono font-bold text-slate-500 uppercase mb-3">Trazabilidad de Expedientes para Dictamen</h3>
            
            <div className="space-y-2">
              <label className="block text-[10px] font-mono font-medium text-slate-400 uppercase">Seleccione Expediente a Evaluar:</label>
              <select
                value={selectedDocId}
                onChange={e => setSelectedDocId(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg p-2 focus:outline-hidden"
              >
                <option value="">Seleccione un expediente...</option>
                {documentos
                  .filter(d => d.estado !== 'Concluido')
                  .map(d => (
                    <option key={d.id} value={d.id}>
                      {d.numero_documento} - {d.remitente.substring(0, 30)}...
                    </option>
                  ))
                }
              </select>
            </div>
          </div>

          {/* List of documents already evaluated and status */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-4">
            <h3 className="text-xs font-mono font-bold text-slate-500 uppercase mb-3">Expedientes en Evaluación</h3>
            
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {filteredDocsForReview.map(doc => {
                const check = filtros.find(f => f.documento_id === doc.id && f.deleted_at === null);
                return (
                  <div 
                    key={doc.id}
                    onClick={() => setSelectedDocId(doc.id)}
                    className={`p-3 rounded-lg border text-xs cursor-pointer transition-colors ${
                      selectedDocId === doc.id ? 'bg-slate-100/80 border-slate-400 font-medium' : 'bg-slate-50 hover:bg-slate-100 border-slate-100'
                    }`}
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-mono font-bold text-slate-800">{doc.numero_documento}</span>
                      <span className={`text-[9px] px-1.5 py-0.5 rounded ${
                        check?.estado_filtro === 'Aprobado' ? 'bg-emerald-100 text-emerald-800' :
                        check?.estado_filtro === 'Observado' ? 'bg-amber-100 text-amber-800' :
                        check?.estado_filtro === 'Rechazado' ? 'bg-rose-100 text-rose-800' : 'bg-slate-200 text-slate-700'
                      }`}>
                        {check ? check.estado_filtro : 'Sin Evaluar'}
                      </span>
                    </div>
                    <p className="text-slate-500 line-clamp-1 mt-1">{doc.asunto}</p>
                    <div className="mt-2 text-[10px] text-slate-400 font-mono flex justify-between">
                      <span>Área: {doc.area_actual}</span>
                      <span>Plazo: {doc.prioridad}</span>
                    </div>
                  </div>
                );
              })}

              {filteredDocsForReview.length === 0 && (
                <p className="text-xs text-slate-400 italic text-center py-4">No hay expedientes actualmente en el área de Filtro Técnico-Legal.</p>
              )}
            </div>
          </div>
        </div>

        {/* Center & Right Column: Interactive assessment checkoff */}
        <div className="lg:col-span-2 space-y-4" id="assessment-form-pane">
          {selectedDoc ? (
            <form onSubmit={handleSaveAssessment} className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 space-y-6">
              
              {/* Document Overview Header */}
              <div className="border-b border-slate-100 pb-4">
                <span className="text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded font-mono font-bold uppercase">{selectedDoc.area_actual}</span>
                <h3 className="text-sm font-bold text-slate-800 mt-2">{selectedDoc.numero_documento}</h3>
                <p className="text-xs text-slate-600 mt-1">{selectedDoc.asunto}</p>
                <p className="text-[11px] text-slate-400 mt-1">Remitente: <span className="font-semibold">{selectedDoc.remitente}</span></p>
              </div>

              {/* Status Indicator */}
              {activeEvaluacion && (
                <div className={`p-3.5 rounded-lg border text-xs flex items-start gap-2 ${
                  activeEvaluacion.estado_filtro === 'Aprobado' ? 'bg-emerald-50 text-emerald-800 border-emerald-150' :
                  activeEvaluacion.estado_filtro === 'Observado' ? 'bg-amber-50 text-amber-800 border-amber-150' :
                  'bg-rose-50 text-rose-800 border-rose-150'
                }`}>
                  {activeEvaluacion.estado_filtro === 'Aprobado' ? (
                    <CheckCircle className="w-4.5 h-4.5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-4.5 h-4.5 text-amber-600 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="font-semibold">Evaluación Histórica Registrada: {activeEvaluacion.estado_filtro.toUpperCase()}</p>
                    <p className="mt-1 font-normal opacity-90">Evaluación sellada por {activeEvaluacion.firma_evaluador} el {new Date(activeEvaluacion.fecha_evaluacion).toLocaleDateString()}. Puede editar los campos abajo para emitir un nuevo dictamen.</p>
                  </div>
                </div>
              )}

              {/* Checkboxes matrix of compliance */}
              <div className="space-y-4 bg-slate-50/50 p-4 rounded-xl border border-slate-150">
                <h4 className="text-xs font-mono font-bold text-slate-500 uppercase">Lista de Comprobación y Cumplimiento</h4>
                
                <div className="space-y-3">
                  {/* Criterion 1 */}
                  <label className="flex items-start gap-3 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={feasibility}
                      onChange={e => setFeasibility(e.target.checked)}
                      className="mt-1 rounded text-blue-600 focus:ring-blue-500 h-4 w-4 border-slate-350"
                    />
                    <div>
                      <span className="text-xs font-semibold text-slate-800 group-hover:text-blue-700 transition-colors">1. Análisis de Viabilidad Técnica</span>
                      <p className="text-[11px] text-slate-400 font-normal">¿El expediente cumple técnicamente con el flujo propuesto, cuenta con informes de área sustentados y carece de impedimentos físicos en campo?</p>
                    </div>
                  </label>

                  {/* Criterion 2 */}
                  <label className="flex items-start gap-3 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={budgetApproved}
                      onChange={e => setBudgetApproved(e.target.checked)}
                      className="mt-1 rounded text-blue-600 focus:ring-blue-500 h-4 w-4 border-slate-350"
                    />
                    <div>
                      <span className="text-xs font-semibold text-slate-800 group-hover:text-blue-700 transition-colors">2. Presupuesto Habilitado</span>
                      <p className="text-[11px] text-slate-400 font-normal">¿Cuenta con partida de financiamiento viable (Canon, Foncor, etc.) aprobada por la Oficina Regional de Planeamiento y Presupuesto?</p>
                    </div>
                  </label>

                  {/* Criterion 3 */}
                  <label className="flex items-start gap-3 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={normativeMatch}
                      onChange={e => setNormativeMatch(e.target.checked)}
                      className="mt-1 rounded text-blue-600 focus:ring-blue-500 h-4 w-4 border-slate-350"
                    />
                    <div>
                      <span className="text-xs font-semibold text-slate-800 group-hover:text-blue-700 transition-colors">3. No Colisión de Normas (Dictamen Jurídico)</span>
                      <p className="text-[11px] text-slate-400 font-normal">¿La propuesta está en armonía con la Ley de Gobiernos Regionales, Ley de Contrataciones del Estado y ordenanzas vigentes?</p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Textareas for comments */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-mono font-bold text-slate-500 uppercase mb-1">Informe y Sustento Técnico</label>
                  <textarea
                    value={technicalComments}
                    onChange={e => setTechnicalComments(e.target.value)}
                    placeholder="Sustentar viabilidad física, metas logradas, impacto de ingeniería o plazos técnicos..."
                    rows={4}
                    className="w-full text-xs bg-white border border-slate-200 rounded p-2 focus:outline-hidden focus:ring-1 focus:ring-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold text-slate-500 uppercase mb-1">Dictamen y Fundamento Legal</label>
                  <textarea
                    value={legalComments}
                    onChange={e => setLegalComments(e.target.value)}
                    placeholder="Detalle constitucional regional, concordancia legislativa y riesgos regulatorios..."
                    rows={4}
                    className="w-full text-xs bg-white border border-slate-200 rounded p-2 focus:outline-hidden focus:ring-1 focus:ring-slate-800"
                  />
                </div>
              </div>

              {/* Sgning and review State */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-100">
                <div>
                  <label className="block text-[11px] font-mono font-bold text-slate-500 uppercase mb-1">Firma del Evaluador Responsable *</label>
                  <div className="relative">
                    <PenTool className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={evaluatorSignature}
                      onChange={e => setEvaluatorSignature(e.target.value)}
                      placeholder="Ej: Dr. Alberto Rivera Vilca - Asesor Legal Regional"
                      required
                      className="w-full text-xs pl-9 pr-3 py-2 border border-slate-200 rounded focus:outline-hidden focus:ring-1 focus:ring-slate-800 font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold text-slate-500 uppercase mb-1">Sello del Estado del Dictamen</label>
                  <select
                    value={filterState}
                    onChange={e => setFilterState(e.target.value as any)}
                    className="w-full text-xs bg-white border border-slate-200 rounded p-2 focus:outline-hidden font-semibold text-slate-800"
                  >
                    <option value="Pendiente">⏳ Pendiente de Dictamen</option>
                    <option value="Aprobado">🟢 Dictamen APTO / Aprobado</option>
                    <option value="Observado">🟡 Dictamen OBSERVADO</option>
                    <option value="Rechazado">🔴 Dictamen NO APTO / Rechazado</option>
                  </select>
                </div>
              </div>

              {/* Submit actions */}
              <div className="flex justify-between items-center pt-4 border-t border-slate-100">
                <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  Actualizado hoy hace unos instantes.
                </span>

                <div className="flex items-center gap-2">
                  {activeEvaluacion && (
                    <button
                      type="button"
                      onClick={() => setIsDeleteModalOpen(true)}
                      className="bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 font-semibold px-4 py-2 rounded text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Borrar Dictamen
                    </button>
                  )}

                  <button
                    type="submit"
                    className="bg-slate-800 text-white hover:bg-slate-900 font-semibold px-6 py-2 rounded text-xs transition-colors shadow-2xs cursor-pointer"
                  >
                    {activeEvaluacion ? 'Modificar Dictamen <Sellar>' : 'Registrar Dictamen <Sellar>'}
                  </button>
                </div>
              </div>

            </form>
          ) : (
            <div className="bg-slate-50 border-2 border-dashed border-slate-200 text-slate-400 p-12 rounded-xl text-center text-xs" id="no-assessment-card">
              <ClipboardList className="w-10 h-10 mx-auto text-slate-350 mb-3" />
              <p className="font-semibold">Mesa de trabajo de Asesores desocupada</p>
              <p className="mt-1 text-slate-400 font-normal">Seleccione un expediente de la columna izquierda para analizar la viabilidad, revisar regulaciones o sellar con firma digital de Asesor.</p>
            </div>
          )}
        </div>

      </div>

      {/* MODAL: Confirmación de Borrado De Evaluación */}
      {isDeleteModalOpen && activeEvaluacion && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" id="delete-assessment-dialog">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-sm w-full overflow-hidden p-6 space-y-4 font-sans animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start gap-3">
              <div className="bg-rose-50 text-red-600 p-2.5 rounded-full flex items-center justify-center shrink-0 border border-rose-100">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <div className="space-y-1.5 w-full">
                <h3 className="text-sm font-bold text-slate-905 leading-tight">
                  ¿Confirmar eliminación del dictamen?
                </h3>
                <p className="text-xs text-slate-550 leading-relaxed font-normal">
                  ¿Está seguro de que desea eliminar permanentemente este dictamen técnico-legal? <span className="font-semibold text-red-600">Se borrarán absolutamente todos los datos de esta evaluación</span> (comentarios, firmas, lista de cumplimiento) de este expediente.
                </p>
                {selectedDoc && (
                  <div className="bg-slate-50 p-2.5 rounded border border-slate-200 text-[11px] text-slate-700 font-mono font-bold mt-2 truncate">
                    📄 {selectedDoc.numero_documento}
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteFilter(activeEvaluacion.id);
                  // Clear form states
                  setFeasibility(false);
                  setBudgetApproved(false);
                  setNormativeMatch(false);
                  setLegalComments('');
                  setTechnicalComments('');
                  setEvaluatorSignature(currentRole.includes('Asesor') ? `${userName} (${currentRole})` : '');
                  setFilterState('Pendiente');
                  
                  setIsDeleteModalOpen(false);
                  alert('Se eliminó la totalidad del dictamen correctamente. El expediente vuelve a estar Pendiente.');
                }}
                className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer transition-colors shadow-sm"
              >
                Sí, Eliminar Todos los Datos
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
