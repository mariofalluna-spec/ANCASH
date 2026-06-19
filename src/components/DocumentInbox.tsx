/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  Search, 
  Plus, 
  FileText, 
  CornerDownRight, 
  Trash2, 
  AlertTriangle, 
  History, 
  CheckCircle,
  HelpCircle,
  UserCheck,
  X,
  FileCheck
} from 'lucide-react';
import { Documento, UserRole, HistorialTurnos } from '../types';

interface DocumentInboxProps {
  documentos: Documento[];
  historialByDoc: Record<string, HistorialTurnos[]>;
  currentRole: UserRole;
  userName: string;
  onCreateDocument: (doc: Omit<Documento, 'id' | 'deleted_at'>) => void;
  onUpdateDocument: (id: string, updates: Partial<Documento>) => void;
  onDeriveDocument: (id: string, areaDestino: string, obs: string) => void;
  onSoftDelete: (id: string) => void;
}

export default function DocumentInbox({
  documentos,
  historialByDoc,
  currentRole,
  userName,
  onCreateDocument,
  onUpdateDocument,
  onDeriveDocument,
  onSoftDelete
}: DocumentInboxProps) {
  
  // Search and Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [filterArea, setFilterArea] = useState('Todas');
  const [filterPriority, setFilterPriority] = useState('Todas');
  const [filterEstado, setFilterEstado] = useState('Todos');
  const [activeTabFolder, setActiveTabFolder] = useState<'principal' | 'resueltos'>('principal');

  // Days remaining helper for sorting expiring documents first
  const getDaysRemaining = (limitIso: string) => {
    const today = new Date('2026-06-03T00:00:00Z').getTime();
    const lDate = new Date(limitIso).getTime();
    const diff = lDate - today;
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  // Modal control states
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<Documento | null>(null);
  const [isDeriveOpen, setIsDeriveOpen] = useState(false);
  const [deriveArea, setDeriveArea] = useState('Asesoria Legal');
  const [deriveObs, setDeriveObs] = useState('');
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);

  // New Document form state
  const [newNum, setNewNum] = useState('');
  const [newRemitente, setNewRemitente] = useState('');
  const [newAsunto, setNewAsunto] = useState('');
  const [newPlazo, setNewPlazo] = useState(15);
  const [newPrioridad, setNewPrioridad] = useState<'Alta' | 'Media' | 'Baja'>('Media');
  const [newArea, setNewArea] = useState<'Mesa de Partes' | 'Asesoria Legal' | 'Asesoria Tecnica' | 'Gerencia General' | 'Gobernacion'>('Mesa de Partes');

  // Trigger auto document ID
  const generateDocId = () => {
    const year = new Date().getFullYear();
    const randNum = Math.floor(1000 + Math.random() * 9000);
    setNewNum(`EXP-${year}-${randNum}`);
  };

  // Pre-generate ID when modal opens
  React.useEffect(() => {
    if (isCreateOpen) {
      generateDocId();
    }
  }, [isCreateOpen]);

  // Handle document submission
  const handleSubmitNewDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRemitente || !newAsunto) {
      alert('Por favor llene todos los campos requeridos');
      return;
    }

    const today = new Date();
    const limitDate = new Date();
    limitDate.setDate(today.getDate() + newPlazo);

    onCreateDocument({
      numero_documento: newNum,
      remitente: newRemitente,
      asunto: newAsunto,
      fecha_registro: today.toISOString(),
      plazo_dias: newPlazo,
      fecha_limite: limitDate.toISOString(),
      area_actual: newArea,
      prioridad: newPrioridad,
      estado: 'Pendiente',
      creado_por: userName,
      asociado_a_agenda: false
    });

    // Reset fields & close
    setNewRemitente('');
    setNewAsunto('');
    setNewPlazo(15);
    setIsCreateOpen(false);
  };

  // Route / Derive submission
  const handleSubmitDerive = () => {
    if (!selectedDoc) return;
    onDeriveDocument(selectedDoc.id, deriveArea as any, deriveObs);
    setIsDeriveOpen(false);
    setDeriveObs('');
    // Refresh selected frame if applicable
    setSelectedDoc(prev => prev ? { ...prev, area_actual: deriveArea as any, estado: 'Derivado' } : null);
  };

  // Complete document status
  const handleCompleteDoc = (docId: string) => {
    onUpdateDocument(docId, { estado: 'Concluido', area_actual: 'Archivo' });
    setSelectedDoc(prev => prev ? { ...prev, estado: 'Concluido', area_actual: 'Archivo' } : null);
  };

  // Filter & Sort computations
  const filteredDocs = useMemo(() => {
    let docs = documentos.filter(doc => {
      // Filter by folder selection: concluidos go to 'resueltos' tab, other active states stay in 'principal'
      if (activeTabFolder === 'resueltos') {
        if (doc.estado !== 'Concluido') return false;
      } else {
        if (doc.estado === 'Concluido') return false;
      }

      // 1. Text Search
      const matchesText = 
        doc.numero_documento.toLowerCase().includes(searchTerm.toLowerCase()) ||
        doc.remitente.toLowerCase().includes(searchTerm.toLowerCase()) ||
        doc.asunto.toLowerCase().includes(searchTerm.toLowerCase());

      // 2. Area classification
      const matchesArea = filterArea === 'Todas' || doc.area_actual === filterArea;

      // 3. Priority filter
      const matchesPriority = filterPriority === 'Todas' || doc.prioridad === filterPriority;

      // 4. Status filter matching
      let matchesEstado = true;
      if (activeTabFolder === 'principal') {
        matchesEstado = filterEstado === 'Todos' || doc.estado === filterEstado;
        if (filterEstado === 'Concluido') {
          matchesEstado = false; // "Concluido" can't appear in principal
        }
      }

      return matchesText && matchesArea && matchesPriority && matchesEstado;
    });

    // Sort documents
    if (activeTabFolder === 'resueltos') {
      // Sort concluded documents by fecha_registro descending (newest first)
      return docs.sort((a, b) => new Date(b.fecha_registro).getTime() - new Date(a.fecha_registro).getTime());
    } else {
      // Sort active documents: Vencidos first, then Críticos, then Prevención, then Green.
      // Ascending order of days remaining perfectly aligns negative (expired) first, then small (critical), then warning, then healthy.
      return docs.sort((a, b) => {
        const daysA = getDaysRemaining(a.fecha_limite);
        const daysB = getDaysRemaining(b.fecha_limite);

        if (daysA !== daysB) {
          return daysA - daysB; // Ascending: negative first (-5 < -1 < 0 < 2 < 10)
        }

        // Sub-sort by Priority weight (Alta, Media, Baja) descending
        const prioWeight = { 'Alta': 3, 'Media': 2, 'Baja': 1 };
        const weightA = prioWeight[a.prioridad] || 0;
        const weightB = prioWeight[b.prioridad] || 0;
        if (weightA !== weightB) {
          return weightB - weightA;
        }

        // Sub-sort by registration date descending (newer registration first if same days & priority)
        return new Date(b.fecha_registro).getTime() - new Date(a.fecha_registro).getTime();
      });
    }
  }, [documentos, activeTabFolder, searchTerm, filterArea, filterPriority, filterEstado]);

  // Traffic lamp compute
  const getTrafficDetails = (limitIso: string, estado: string) => {
    if (estado === 'Concluido') {
      return { 
        color: 'text-emerald-700 bg-emerald-100 border-emerald-200', 
        label: 'Resuelto',
        days: 0,
        icon: '🟢'
      };
    }
    
    // Evaluate against today (assuming system date: 2026-06-03)
    const today = new Date('2026-06-03T00:00:00Z').getTime();
    const lDate = new Date(limitIso).getTime();
    const diff = lDate - today;
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));

    if (days < 0) {
      return {
        color: 'text-red-700 bg-red-150 border-red-300 font-bold',
        label: `Vencido (${Math.abs(days)}d)`,
        days,
        icon: '🔴'
      };
    } else if (days <= 2) {
      return {
        color: 'text-rose-700 bg-rose-50 border-rose-200 animate-pulse font-semibold',
        label: `Crítico (${days}d)`,
        days,
        icon: '🚨'
      };
    } else if (days <= 5) {
      return {
        color: 'text-amber-800 bg-amber-50 border-amber-200 font-medium',
        label: `Prevención (${days}d)`,
        days,
        icon: '🟡'
      };
    } else {
      return {
        color: 'text-teal-700 bg-teal-50 border-teal-100',
        label: `${days} días hábiles`,
        days,
        icon: '🟢'
      };
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 bg-gradient-to-br from-blue-50 via-sky-50 to-blue-50/60 p-5 md:p-6 rounded-2xl border border-blue-150 shadow-xs" id="inbox-panel">
      
      {/* LEFT & CENTER: Documents Inbox list */}
      <div className="lg:col-span-2 space-y-4" id="inbox-list-col">
        
        {/* Filter bar card */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs" id="filter-box">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Buscar por expediente, remitente o asunto..."
                className="w-full text-sm pl-9 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-slate-800"
              />
            </div>
            
            {/* Quick access: Create document */}
            <button
              onClick={() => setIsCreateOpen(true)}
              className="bg-slate-800 text-white hover:bg-slate-900 transition-colors text-xs font-semibold px-4 py-2 rounded-lg flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Nuevo Expediente
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 mt-3" id="secondary-selectors">
            <div>
              <label className="block text-[10px] font-mono font-medium text-slate-400 uppercase mb-1">Área Actual</label>
              <select
                value={filterArea}
                onChange={e => setFilterArea(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded px-2 py-1.5 focus:outline-hidden focus:bg-white"
              >
                <option value="Todas">Todas las Áreas</option>
                <option value="Mesa de Partes">Mesa de Partes</option>
                <option value="Asesoria Legal">Asesoría Legal</option>
                <option value="Asesoria Tecnica">Asesoría Técnica</option>
                <option value="Gerencia General">Gerencia General</option>
                <option value="Gobernacion">Gobernación</option>
                <option value="Archivo">Archivo</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-mono font-medium text-slate-400 uppercase mb-1">Prioridad</label>
              <select
                value={filterPriority}
                onChange={e => setFilterPriority(e.target.value)}
                className="w-full text-xs bg-slate-50 border border-slate-200 rounded px-2 py-1.5 focus:outline-hidden focus:bg-white"
              >
                <option value="Todas">Todas</option>
                <option value="Alta">Alta</option>
                <option value="Media">Media</option>
                <option value="Baja">Baja</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-mono font-medium text-slate-400 uppercase mb-1">Estado</label>
              {activeTabFolder === 'resueltos' ? (
                <div className="w-full text-xs bg-emerald-50 border border-emerald-100 text-emerald-700 rounded px-2 py-1.5 font-bold text-center">
                  Consolidado Resuelto
                </div>
              ) : (
                <select
                  value={filterEstado}
                  onChange={e => setFilterEstado(e.target.value)}
                  className="w-full text-xs bg-slate-50 border border-slate-200 rounded px-2 py-1.5 focus:outline-hidden focus:bg-white"
                >
                  <option value="Todos">Todos Activos</option>
                  <option value="Pendiente">Pendiente</option>
                  <option value="En Filtro">En Filtro</option>
                  <option value="Derivado">Derivado</option>
                </select>
              )}
            </div>
          </div>
        </div>

        {/* TABS / SUB CARPETAS DE BANDEJA */}
        <div className="flex bg-slate-100 p-1 rounded-xl gap-1 border border-slate-200/60" id="inbox-folder-tabs">
          <button
            onClick={() => {
              setActiveTabFolder('principal');
              setFilterEstado('Todos');
              if (selectedDoc?.estado === 'Concluido') {
                setSelectedDoc(null);
              }
            }}
            type="button"
            className={`flex-1 py-1.5 px-3 rounded-lg flex items-center justify-center gap-2 text-xs font-bold transition-all border cursor-pointer ${
              activeTabFolder === 'principal'
                ? 'bg-white text-slate-800 border-slate-200 shadow-xs font-semibold'
                : 'bg-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-200/40 border-transparent'
            }`}
            id="tab-inbox-principal"
          >
            <span>📁 Bandeja Principal (En Trámite)</span>
            <span className="bg-slate-200 text-slate-700 text-[10px] font-bold px-1.5 py-0.5 rounded-full font-mono">
              {documentos.filter(d => d.estado !== 'Concluido').length}
            </span>
          </button>

          <button
            onClick={() => {
              setActiveTabFolder('resueltos');
              if (selectedDoc && selectedDoc.estado !== 'Concluido') {
                setSelectedDoc(null);
              }
            }}
            type="button"
            className={`flex-1 py-1.5 px-3 rounded-lg flex items-center justify-center gap-2 text-xs font-bold transition-all border cursor-pointer ${
              activeTabFolder === 'resueltos'
                ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm font-semibold'
                : 'bg-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-200/40 border-transparent'
            }`}
            id="tab-inbox-resueltos"
          >
            <span>📥 Subcarpeta: Resueltos / Archivados</span>
            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full font-mono ${
              activeTabFolder === 'resueltos' ? 'bg-emerald-800 text-emerald-100' : 'bg-slate-200 text-slate-705'
            }`}>
              {documentos.filter(d => d.estado === 'Concluido').length}
            </span>
          </button>
        </div>

        {/* Documents count and list */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden" id="documents-table">
          <div className="bg-slate-50 py-2.5 px-4 border-b border-slate-200 flex justify-between items-center text-xs text-slate-500 font-mono">
            <span>{filteredDocs.length} Expedientes encontrados</span>
            <div className="flex gap-4">
              <span>🟢 En Plazo</span>
              <span>🟡 Crítico / Advertencia</span>
              <span>🔴 Vencido</span>
            </div>
          </div>

          <div className="divide-y divide-slate-100">
            {filteredDocs.map(doc => {
              const traffic = getTrafficDetails(doc.fecha_limite, doc.estado);
              const isSelected = selectedDoc?.id === doc.id;

              return (
                <div 
                  key={doc.id}
                  onClick={() => setSelectedDoc(doc)}
                  className={`p-4 hover:bg-blue-50/50 transition-colors cursor-pointer flex justify-between items-start gap-4 ${
                    isSelected ? 'bg-blue-50 border-l-4 border-blue-600' : ''
                  }`}
                >
                  <div className="space-y-1 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                        {doc.numero_documento}
                      </span>
                      <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded-xs ${
                        doc.prioridad === 'Alta' ? 'bg-rose-100 text-rose-800' : 
                        doc.prioridad === 'Media' ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-700'
                      }`}>
                        {doc.prioridad}
                      </span>
                      <span className="text-[11px] text-slate-500/80 bg-slate-50 border border-slate-200 px-1.5 py-0.2 rounded font-mono">
                        {doc.area_actual}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        doc.estado === 'Concluido' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' :
                        doc.estado === 'En Filtro' ? 'bg-blue-100 text-blue-800 border-blue-200' :
                        doc.estado === 'Derivado' ? 'bg-purple-100 text-purple-800 border-purple-200' :
                        'bg-slate-100 text-slate-700 border-slate-200'
                      }`}>
                        {doc.estado}
                      </span>
                    </div>

                    <h4 className="text-sm font-semibold text-slate-800 line-clamp-1">{doc.asunto}</h4>
                    <p className="text-xs text-slate-500 truncate">
                      Remitente: <span className="font-medium text-slate-600">{doc.remitente}</span> • Recibido: {new Date(doc.fecha_registro).toLocaleDateString()}
                    </p>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="text-[10px] bg-slate-50 text-slate-500 border border-slate-200 px-1.5 py-0.5 rounded flex items-center gap-1 font-medium">
                        <span className="font-mono text-[9px] font-bold text-slate-400">REGISTRADO POR:</span>
                        <span className="text-slate-700 font-semibold">{doc.creado_por || 'Mesa de Entrada'}</span>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span className={`text-xs px-2 py-0.5 rounded border ${traffic.color}`}>
                      {traffic.icon} {traffic.label}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      Límir: {new Date(doc.fecha_limite).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              );
            })}

            {filteredDocs.length === 0 && (
              <div className="p-12 text-center text-slate-400 text-sm">
                Ningún expediente coincide con los criterios de búsqueda.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: Document Detail Drawer / Panel */}
      <div className="space-y-4" id="inbox-detail-col">
        {selectedDoc ? (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4" id="document-detail-card">
            
            {/* Detail Title */}
            <div className="flex justify-between items-start border-b border-slate-100 pb-3">
              <div>
                <span className="font-mono text-xs text-slate-400 block">Trámite Documentario</span>
                <h3 className="text-md font-bold text-slate-800 flex items-center gap-1.5 mt-0.5">
                  <FileText className="w-4.5 h-4.5 text-slate-700" />
                  {selectedDoc.numero_documento}
                </h3>
              </div>
              <button 
                onClick={() => setSelectedDoc(null)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* General Data fields */}
            <div className="space-y-3 text-xs text-slate-600">
              <div>
                <span className="font-mono text-[10px] font-bold text-slate-400 block uppercase">Asunto</span>
                <p className="text-slate-800 font-medium text-xs mt-0.5 leading-relaxed">{selectedDoc.asunto}</p>
              </div>

              <div>
                <span className="font-mono text-[10px] font-bold text-slate-400 block uppercase">Remitente</span>
                <p className="text-slate-800 font-medium mt-0.5">{selectedDoc.remitente}</p>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-55">
                <div>
                  <span className="font-mono text-[10px] font-bold text-slate-400 block uppercase">Ubicación Actual</span>
                  <p className="text-slate-800 font-semibold mt-0.5">{selectedDoc.area_actual}</p>
                </div>
                <div>
                  <span className="font-mono text-[10px] font-bold text-slate-400 block uppercase">Creado Por</span>
                  <p className="text-slate-800 mt-0.5">{selectedDoc.creado_por}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <span className="font-mono text-[10px] font-bold text-slate-400 block uppercase">Fecha Ingreso</span>
                  <p className="text-slate-800 mt-0.5">{new Date(selectedDoc.fecha_registro).toLocaleDateString()}</p>
                </div>
                <div>
                  <span className="font-mono text-[10px] font-bold text-slate-400 block uppercase">Plazo Máx</span>
                  <p className="text-slate-800 mt-0.5">{selectedDoc.plazo_dias} días libres</p>
                </div>
              </div>
            </div>

            {/* Tracking / audit history of this item */}
            <div className="pt-3 border-t border-slate-150">
              <span className="font-mono text-[10px] font-bold text-slate-500 flex items-center gap-1 uppercase mb-2">
                <History className="w-3.5 h-3.5" />
                Historial de Derivaciones (Auditoría)
              </span>

              <div className="space-y-2 max-h-40 overflow-y-auto pr-1" id="audit-logs">
                {(historialByDoc[selectedDoc.id] || []).map((mov, i) => (
                  <div key={mov.id || i} className="p-2 bg-slate-50 rounded text-[11px] border border-slate-100">
                    <div className="flex justify-between font-medium text-slate-700">
                      <span>{mov.area_origen} &rarr; {mov.area_destino}</span>
                      <span className="text-slate-400 text-[10px] font-mono">
                        {new Date(mov.fecha_movimiento).toLocaleDateString()}
                      </span>
                    </div>
                    {mov.observacion && <p className="text-slate-500 mt-1 italic">&ldquo;{mov.observacion}&rdquo;</p>}
                    <span className="text-[9px] text-slate-400 font-mono block mt-1.5">Reg: {mov.usuario_nombre}</span>
                  </div>
                ))}

                {(historialByDoc[selectedDoc.id] || []).length === 0 && (
                  <p className="text-[11px] text-slate-400 italic text-center py-2">
                    Sin derivaciones anteriores (Se mantiene en mesa de origen).
                  </p>
                )}
              </div>
            </div>

            {/* Actions for this document */}
            <div className="pt-3 border-t border-slate-100 space-y-2" id="detail-actions">
              {selectedDoc.estado !== 'Concluido' ? (
                <>
                  {/* Route Button */}
                  <button
                    onClick={() => setIsDeriveOpen(true)}
                    className="w-full bg-slate-800 text-white hover:bg-slate-900 font-medium py-2 rounded text-xs transition-colors flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer"
                  >
                    <CornerDownRight className="w-4 h-4" />
                    Derivar Expediente
                  </button>

                  {/* Finalize Button */}
                  {(currentRole === 'Gobernador' || currentRole === 'Gerente General') && (
                    <button
                      onClick={() => handleCompleteDoc(selectedDoc.id)}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2 rounded text-xs transition-colors flex items-center justify-center gap-1.5 shadow-2xs cursor-pointer"
                    >
                      <CheckCircle className="w-4 h-4" />
                      Concluir Trámite (Archivar)
                    </button>
                  )}
                </>
              ) : (
                <div className="bg-emerald-50 text-emerald-800 p-3 rounded-lg border border-emerald-100 text-xs flex items-center gap-2 mb-2">
                  <FileCheck className="w-4 h-4 text-emerald-600" />
                  <span>Trámite Archivado y Concluido de forma definitiva. Código de registro certificado.</span>
                </div>
              )}

              {/* Soft Delete Trigger - Always visible even when resolved / Concluido */}
              <button
                onClick={() => setIsDeleteConfirmOpen(true)}
                className="w-full bg-transparent hover:bg-red-50 text-red-650 hover:text-red-700 border border-red-200 py-1.5 rounded text-xs transition-all flex items-center justify-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Eliminar Expediente (Definitivo)
              </button>
            </div>

          </div>
        ) : (
          <div className="bg-slate-50 border-2 border-dashed border-slate-200 text-slate-400 p-8 rounded-xl text-center text-xs" id="no-selection-card">
            <HelpCircle className="w-8 h-8 mx-auto text-slate-300 mb-2" />
            <p className="font-medium">Ningún expediente seleccionado</p>
            <p className="mt-1">Seleccione un trámite de la bandeja izquierda para ver su contenido, derivarlo o concluirlo.</p>
          </div>
        )}
      </div>

      {/* MODAL: Creation of document */}
      {isCreateOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" id="modal-container">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 duration-100">
            <div className="bg-slate-900 text-white px-5 py-3.5 flex justify-between items-center">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <FileText className="w-4.5 h-4.5 text-amber-500" />
                Registrar Nuevo Expediente Regional
              </h3>
              <button onClick={() => setIsCreateOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitNewDoc} className="p-5 space-y-4">
              <div>
                <label className="block text-[11px] font-mono font-bold text-slate-500 uppercase mb-1">Código de Expediente</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newNum}
                    onChange={e => setNewNum(e.target.value)}
                    required
                    className="w-full text-xs font-mono bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5 focus:outline-hidden"
                  />
                  <button
                    type="button"
                    onClick={generateDocId}
                    className="text-xs bg-slate-200 hover:bg-slate-300 text-slate-700 px-3 rounded font-medium"
                  >
                    Generar
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold text-slate-500 uppercase mb-1">Remitente (Organización/Persona)</label>
                <input
                  type="text"
                  value={newRemitente}
                  onChange={e => setNewRemitente(e.target.value)}
                  placeholder="Ej. Municipalidad Provincial, Frente de Lucha..."
                  required
                  className="w-full text-xs bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold text-slate-500 uppercase mb-1">Asunto / Sumilla Breve</label>
                <textarea
                  value={newAsunto}
                  onChange={e => setNewAsunto(e.target.value)}
                  placeholder="Detalle de la solicitud que ingresa al despacho de alta dirección..."
                  required
                  rows={3}
                  className="w-full text-xs bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-mono font-bold text-slate-500 uppercase mb-1">Prioridad Inicial</label>
                  <select
                    value={newPrioridad}
                    onChange={e => setNewPrioridad(e.target.value as any)}
                    className="w-full text-xs bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:outline-hidden"
                  >
                    <option value="Alta">Alta</option>
                    <option value="Media">Media</option>
                    <option value="Baja">Baja</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold text-slate-500 uppercase mb-1">Plazo Legal (Días)</label>
                  <input
                    type="number"
                    value={newPlazo}
                    onChange={e => setNewPlazo(parseInt(e.target.value))}
                    min={1}
                    max={60}
                    className="w-full text-xs bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold text-slate-500 uppercase mb-1">Derivación/Área de Destino Inicial</label>
                <select
                  value={newArea}
                  onChange={e => setNewArea(e.target.value as any)}
                  className="w-full text-xs bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:outline-hidden"
                >
                  <option value="Mesa de Partes">Mesa de Partes (Entrada)</option>
                  <option value="Asesoria Legal">Asesoría Legal (Filtro Legal)</option>
                  <option value="Asesoria Tecnica">Asesoría Técnica (Filtro Técnico)</option>
                  <option value="Gerencia General">Gerencia General</option>
                  <option value="Gobernacion">Gobernación (Gobernador)</option>
                </select>
                
                {/* Registrador information display */}
                <div className="mt-2 bg-slate-50 p-2.5 rounded-lg border border-slate-200 flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="text-[10px] text-slate-500 font-medium">
                    Se asociará y registrará automáticamente como creado por: <strong className="text-slate-800">{userName}</strong>
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-800 text-white hover:bg-slate-900 rounded font-semibold"
                >
                  Registrar de Entrada
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Derivation (Routing) */}
      {isDeriveOpen && selectedDoc && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" id="modal-route">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-100">
            <div className="bg-slate-900 text-white px-5 py-3.5 flex justify-between items-center">
              <h3 className="text-sm font-semibold flex items-center gap-1.5">
                <CornerDownRight className="w-4.5 h-4.5 text-amber-500" />
                Derivar Expediente {selectedDoc.numero_documento}
              </h3>
              <button onClick={() => setIsDeriveOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <label className="block text-[11px] font-mono font-bold text-slate-500 uppercase mb-1">Área Destinataria</label>
                <select
                  value={deriveArea}
                  onChange={e => setDeriveArea(e.target.value)}
                  className="w-full text-xs bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-slate-800"
                >
                  <option value="Asesoria Legal">Asesoría Legal (Filtro Legal)</option>
                  <option value="Asesoria Tecnica">Asesoría Técnica (Filtro Técnico)</option>
                  <option value="Gerencia General">Gerencia General Regional</option>
                  <option value="Gobernacion">Gobernación (Gobernador)</option>
                  <option value="Mesa de Partes">Mesa de Partes (Reingreso)</option>
                  <option value="Archivo">Archivo (Guardado Definitivo)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold text-slate-500 uppercase mb-1">Instrucciones / Comentarios de derivación</label>
                <textarea
                  value={deriveObs}
                  onChange={e => setDeriveObs(e.target.value)}
                  placeholder="Instrucciones precisas para el equipo receptor. Ej: 'Proceder a evaluar presupuesto de canon inmediato'."
                  rows={4}
                  required
                  className="w-full text-xs bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-slate-800"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2 text-xs">
                <button
                  onClick={() => setIsDeriveOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSubmitDerive}
                  disabled={!deriveObs}
                  className="px-4 py-2 bg-slate-800 text-white hover:bg-slate-900 rounded font-semibold disabled:bg-slate-350"
                >
                  Confirmar Derivación
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Confirmación de Borrado Definitivo */}
      {isDeleteConfirmOpen && selectedDoc && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-fade-in" id="delete-document-confirm-dialog">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-sm w-full overflow-hidden p-6 space-y-4 animate-in fade-in zoom-in-95 duration-100">
            <div className="flex items-start gap-3">
              <div className="bg-rose-50 text-red-600 p-2.5 rounded-full flex items-center justify-center shrink-0 border border-rose-100">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <div className="space-y-1.5 w-full">
                <h3 className="text-sm font-bold text-slate-900 leading-tight">
                  ¿Confirmar eliminación definitiva?
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  ¿Está seguro de que desea eliminar este expediente? <span className="font-semibold text-red-600">Esta acción será definitiva</span> y no se podrá recuperar de la bandeja de entrada ni de los registros del sistema.
                </p>
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-xs text-slate-700 font-mono font-medium mt-2 break-all">
                  {selectedDoc.numero_documento}
                </div>
                <div className="text-[11px] text-slate-500 italic truncate line-clamp-1">
                  {selectedDoc.asunto}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsDeleteConfirmOpen(false)}
                className="bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer transition-colors"
              >
                Volver
              </button>
              <button
                type="button"
                onClick={() => {
                  onSoftDelete(selectedDoc.id);
                  setSelectedDoc(null);
                  setIsDeleteConfirmOpen(false);
                }}
                className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer transition-colors shadow-sm"
                id="btn-confirmar-borrado-definitivo"
              >
                Sí, Eliminar Definitivamente
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
