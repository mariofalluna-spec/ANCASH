/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  LayoutDashboard, 
  FileText, 
  Calendar, 
  ShieldCheck, 
  AlertCircle, 
  Database, 
  Building, 
  ChevronDown, 
  Check, 
  UserCheck, 
  ArrowUpRight,
  RefreshCw,
  FolderOpen,
  Menu,
  X
} from 'lucide-react';
import { 
  UserRole, 
  User, 
  Documento, 
  AgendaActividad, 
  FiltroTecnicoLegal, 
  SeguimientoPolitico, 
  HistorialTurnos 
} from './types';
import { db, supabase } from './services/db';

// Import our modular components
import Dashboard from './components/Dashboard';
import DocumentInbox from './components/DocumentInbox';
import CalendarManager from './components/CalendarManager';
import LegalFilter from './components/LegalFilter';
import PoliticalTracker from './components/PoliticalTracker';

// Define simulated government staff users
const MOCK_USERS: User[] = [
  { id: 'u1', nombre: 'Koki Noriega', rol: 'Gobernador', cargo: 'Gobernador Regional Titular' },
  { id: 'u2', nombre: 'Dra. Ana María León', rol: 'Gerente General', cargo: 'Gerente General Regional (GGR)' },
  { id: 'u3', nombre: 'Dr. Alberto Rivera', rol: 'Asesor Legal', cargo: 'Consultor Jurídico Principal' },
  { id: 'u4', nombre: 'Ing. Carlos Medina', rol: 'Asesor Técnico', cargo: 'Especialista en Evaluación Fisiográfica' },
  { id: 'u5', nombre: 'Julio Quispe', rol: 'Operador de Agenda', cargo: 'Asistente de Protocolo Despacho' },
  { id: 'u6', nombre: 'Roxana Prado', rol: 'Operador de Trámites', cargo: 'Mesa de Partes y Archivo Digital' }
];

export default function App() {
  // Navigation active tab
  const [activeTab, setActiveTab] = useState<'dashboard' | 'inbox' | 'calendar' | 'filter' | 'political'>('dashboard');
  
  // Real active user role
  const [currentUser, setCurrentUser] = useState<User>(MOCK_USERS[0]); // Starts as Gobernador
  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);
  
  // Mobile sidebar adaptive state
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // List of active ISOs related to government compliance, transparency, and quality
  const GOVERNMENT_ISOS = useMemo(() => [
    "ISO 37001:2016 Antisoborno",
    "ISO 9001:2015 Gestión de Calidad Pública",
    "ISO 27001:2022 Seguridad Digital del Estado",
    "ISO 31000:2018 Gestión de Riesgos Institucionales",
    "ISO 18091:2019 Directrices para Gobiernos Locales"
  ], []);

  const [isoIndex, setIsoIndex] = useState(0);

  // Cycle the ISO each time the user enters a different tab or switches simulated government roles
  useEffect(() => {
    setIsoIndex(prev => (prev + 1) % GOVERNMENT_ISOS.length);
  }, [activeTab, currentUser, GOVERNMENT_ISOS]);

  // User initials calculation for sleek avatar display
  const userInitials = useMemo(() => {
    const parts = currentUser.nombre
      .replace(/^(Ing\.|Dra\.|Dr\.)\s+/i, '')
      .split(' ')
      .filter(p => p.length > 0);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return (parts[0]?.[0] || 'AD').toUpperCase();
  }, [currentUser]);

  // Application Data States
  const [documentos, setDocumentos] = useState<Documento[]>([]);
  const [agenda, setAgenda] = useState<AgendaActividad[]>([]);
  const [filtros, setFiltros] = useState<FiltroTecnicoLegal[]>([]);
  const [politico, setPolitico] = useState<SeguimientoPolitico[]>([]);
  const [historialLogs, setHistorialLogs] = useState<Record<string, HistorialTurnos[]>>({});

  // Loading & Error States
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  // Mode Indicator
  const isSupabaseConfigured = !!supabase;

  // Load ALL data from services
  const fetchAllData = async () => {
    setIsLoading(true);
    setErrorMessage('');
    try {
      const [docs, events, checks, warnings] = await Promise.all([
        db.documentos.list(),
        db.agenda.list(),
        db.filtros.list(),
        db.seguimientoPolitico.list()
      ]);

      setDocumentos(docs);
      setAgenda(events);
      setFiltros(checks);
      setPolitico(warnings);

      // Loading routing logs for active documents
      const historyRecord: Record<string, HistorialTurnos[]> = {};
      await Promise.all(
        docs.map(async (doc) => {
          const logs = await db.historial.getForDocument(doc.id);
          historyRecord[doc.id] = logs;
        })
      );
      setHistorialLogs(historyRecord);

    } catch (err: any) {
      console.error('Error loading dispatch database:', err);
      setErrorMessage('No se pudieron vincular las tablas de datos de Alta Dirección. Reintente.');
    } finally {
      setIsLoading(false);
    }
  };

  // Trigger load on boot
  useEffect(() => {
    fetchAllData();
  }, []);

  // 1. OPERATION: Register Documento
  const handleCreateDocument = async (newDoc: Omit<Documento, 'id' | 'deleted_at'>) => {
    try {
      const created = await db.documentos.create(newDoc);
      
      // Register initial tracking movement to history
      const initialLog = await db.historial.create({
        documento_id: created.id,
        area_origen: 'Mesa de Entrada',
        area_destino: newDoc.area_actual,
        observacion: 'Registro e ingreso del expediente al Despacho Regional por derivación inicial.',
        fecha_movimiento: new Date().toISOString(),
        usuario_nombre: currentUser.nombre
      });

      // Update state
      setDocumentos(prev => [created, ...prev]);
      setHistorialLogs(prev => ({
        ...prev,
        [created.id]: [initialLog]
      }));

    } catch (err) {
      console.error('Error creating document:', err);
      alert('Error registrando expediente en mesa de partes.');
    }
  };

  // 2. OPERATION: Update general Document details
  const handleUpdateDocument = async (id: string, updates: Partial<Documento>) => {
    try {
      const updated = await db.documentos.update(id, updates);
      setDocumentos(prev => prev.map(d => d.id === id ? updated : d));
    } catch (err) {
      console.error('Error updating document state:', err);
    }
  };

  // 3. OPERATION: Drive / Route Document
  const handleDeriveDocument = async (id: string, areaDestino: string, obs: string) => {
    const doc = documentos.find(d => d.id === id);
    if (!doc) return;

    try {
      // Update destination area in document
      const updated = await db.documentos.update(id, { 
        area_actual: areaDestino as any,
        estado: 'Derivado'
      });

      // Add movement history record
      const newLog = await db.historial.create({
        documento_id: id,
        area_origen: doc.area_actual,
        area_destino: areaDestino,
        observacion: obs,
        fecha_movimiento: new Date().toISOString(),
        usuario_nombre: currentUser.nombre
      });

      setDocumentos(prev => prev.map(d => d.id === id ? updated : d));
      setHistorialLogs(prev => ({
        ...prev,
        [id]: [...(prev[id] || []), newLog]
      }));

      alert(`El expediente ${doc.numero_documento} fue derivado con éxito a ${areaDestino}.`);

    } catch (err) {
      console.error('Error routing document transit:', err);
      alert('Error al derivar el expediente.');
    }
  };

  // 4. OPERATION: Soft Delete Document
  const handleSoftDeleteDocument = async (id: string) => {
    try {
      const success = await db.documentos.softDelete(id);
      if (success) {
        setDocumentos(prev => prev.filter(d => d.id !== id));
      }
    } catch (err) {
      console.error('Error applying soft delete to document:', err);
    }
  };

  // 5. OPERATION: Create Agenda Activity
  const handleCreateActivity = async (newAct: Omit<AgendaActividad, 'id' | 'deleted_at'>) => {
    try {
      const created = await db.agenda.create(newAct);
      setAgenda(prev => [...prev, created]);
    } catch (err) {
      console.error('Error scheduling meeting:', err);
      alert('Error ingresando actividad a agenda.');
    }
  };

  // 6. OPERATION: Update Agenda Activity state
  const handleUpdateActivity = async (id: string, updates: Partial<AgendaActividad>) => {
    try {
      const updated = await db.agenda.update(id, updates);
      setAgenda(prev => prev.map(a => a.id === id ? updated : a));
    } catch (err) {
      console.error('Error modifying calendar entry:', err);
    }
  };

  // 7. OPERATION: Soft Delete Agenda Activity
  const handleSoftDeleteActivity = async (id: string) => {
    try {
      const success = await db.agenda.softDelete(id);
      if (success) {
        setAgenda(prev => prev.filter(a => a.id !== id));
      }
    } catch (err) {
      console.error('Error deleting activity:', err);
    }
  };

  // 8. OPERATION: Save / Upsert assessment filter
  const handleSaveAssessmentFilter = async (docId: string, filterData: Omit<FiltroTecnicoLegal, 'id' | 'documento_id' | 'deleted_at'>) => {
    try {
      const upserted = await db.filtros.upsert(docId, filterData);
      setFiltros(prev => {
        const idx = prev.findIndex(f => f.documento_id === docId && f.deleted_at === null);
        if (idx !== -1) {
          const upList = [...prev];
          upList[idx] = upserted;
          return upList;
        } else {
          return [...prev, upserted];
        }
      });
    } catch (err) {
      console.error('Error registering legal review sheet:', err);
    }
  };

  const handleDeleteAssessmentFilter = async (filterId: string) => {
    try {
      const success = await db.filtros.softDelete(filterId);
      if (success) {
        setFiltros(prev => prev.filter(f => f.id !== filterId));
      }
    } catch (err) {
      console.error('Error soft deleting legal assessment filter:', err);
      alert('Error al borrar el dictamen.');
    }
  };

  // 9. OPERATION: Save / Upsert political guideline
  const handleSavePoliticalAdvisory = async (asocId: string, advisoryData: Omit<SeguimientoPolitico, 'id' | 'asociado_id' | 'deleted_at'>) => {
    try {
      const upserted = await db.seguimientoPolitico.upsert(asocId, advisoryData);
      setPolitico(prev => {
        const idx = prev.findIndex(p => p.asociado_id === asocId && p.deleted_at === null);
        if (idx !== -1) {
          const upList = [...prev];
          upList[idx] = upserted;
          return upList;
        } else {
          return [...prev, upserted];
        }
      });
    } catch (err) {
      console.error('Error saving political briefings:', err);
    }
  };

  // 10. OPERATION: Soft delete political advisory
  const handleSoftDeletePolitical = async (id: string) => {
    try {
      const success = await db.seguimientoPolitico.softDelete(id);
      if (success) {
        setPolitico(prev => prev.filter(p => p.id !== id));
      }
    } catch (err) {
      console.error('Error deleting political tracker bulletin:', err);
    }
  };

  // Quick Action from dashboard to handle document
  const handleManageFromDashboard = (doc: Documento) => {
    setActiveTab('inbox');
  };

  const activeTabTitle = useMemo(() => {
    switch (activeTab) {
      case 'dashboard': return 'RESUMEN';
      case 'inbox': return 'Bandeja de Trámite Documental';
      case 'calendar': return 'AGENDA';
      case 'filter': return 'Filtro Técnico-Legal de Expedientes';
      case 'political': return 'Seguimiento Político y Alertas';
      default: return 'Consola Interna Alta Dirección';
    }
  }, [activeTab]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-row font-sans overflow-hidden w-full relative" id="app-wrapper">
      
      {/* MOBILE OVERLAY */}
      {isMobileSidebarOpen && (
        <div 
          onClick={() => setIsMobileSidebarOpen(false)}
          className="fixed inset-0 bg-slate-950/60 z-40 md:hidden transition-opacity duration-300"
          id="sidebar-overlay"
        />
      )}

      {/* 1. SIDEBAR (SLEEK DEEP NAVY LEFT NAV - 260px) */}
      <aside 
        className={`fixed inset-y-0 left-0 z-50 md:sticky md:inset-auto flex flex-col w-64 bg-[#0F172A] text-slate-300 border-r border-[#1E293B] shrink-0 transition-transform duration-300 ease-in-out ${
          isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
        id="app-sidebar"
      >
        {/* Sidebar Mobile X Trigger */}
        <button 
          onClick={() => setIsMobileSidebarOpen(false)}
          className="absolute right-4 top-5 p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 md:hidden transition-colors"
          title="Cerrar menú"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Sidebar Header Branding */}
        <div className="p-6 border-b border-[#1E293B] bg-[#0F172A] flex items-center gap-3">
          <div className="w-11 h-11 bg-white rounded-xl flex items-center justify-center p-1 shadow-inner shrink-0 overflow-hidden border border-[#2D3748]">
            <img 
              src="/src/assets/images/ancash_logo_1781829297570.jpg" 
              alt="Gobierno Regional de Ancash Logo" 
              className="w-full h-full object-contain"
              referrerPolicy="no-referrer"
              onError={(e) => {
                const current = e.currentTarget.src;
                const list = [
                  "/src/assets/images/ancash_logo_1781829297570.jpg",
                  "https://upload.wikimedia.org/wikipedia/commons/thumb/c/cc/Escudo_nacional_del_Per%C3%BA.png/250px-Escudo_nacional_del_Per%C3%BA.png",
                  "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1b/Flag_of_Peru_with_coat_of_arms.svg/250px-Flag_of_Peru_with_coat_of_arms.svg.png"
                ];
                const index = list.indexOf(current);
                if (index !== -1 && index + 1 < list.length) {
                  e.currentTarget.src = list[index + 1];
                } else {
                  // Fallback beautiful label
                  e.currentTarget.style.display = 'none';
                  const parent = e.currentTarget.parentElement;
                  if (parent && !parent.querySelector('.logo-fallback')) {
                    const el = document.createElement('div');
                    el.className = "logo-fallback text-[10px] font-bold text-sky-500 font-mono tracking-wider";
                    el.innerText = "ANCASH";
                    parent.appendChild(el);
                  }
                }
              }}
            />
          </div>
          <div>
            <div className="font-bold text-sm text-slate-100 tracking-tight text-white leading-tight">Alta Dirección</div>
            <div className="text-[9px] font-mono font-bold tracking-wider text-sky-400 uppercase mt-0.5 leading-none">GOB. REG. ÁNCASH</div>
          </div>
        </div>

        {/* Dynamic Navigation Sidebar Menu Items */}
        <nav className="flex-1 py-6 flex flex-col gap-1 overflow-y-auto" id="sidebar-nav">
          
          {/* Item 1: Dashboard */}
          <button
            onClick={() => {
              setActiveTab('dashboard');
              setIsMobileSidebarOpen(false);
            }}
            className={`px-6 py-3.5 flex items-center gap-3 cursor-pointer text-xs font-semibold tracking-wide transition-all text-left ${
              activeTab === 'dashboard'
                ? 'bg-[#1E293B] text-white border-l-4 border-[#3B82F6]'
                : 'text-slate-400 hover:bg-[#1E293B]/50 hover:text-slate-100 border-l-4 border-transparent'
            }`}
          >
            <LayoutDashboard className="w-4.5 h-4.5 text-slate-400 shrink-0" />
            <span className="flex-1">Resumen de Despacho</span>
          </button>

          {/* Item 2: Inbox */}
          <button
            onClick={() => {
              setActiveTab('inbox');
              setIsMobileSidebarOpen(false);
            }}
            className={`px-6 py-3.5 flex items-center gap-3 cursor-pointer text-xs font-semibold tracking-wide transition-all text-left ${
              activeTab === 'inbox'
                ? 'bg-[#1E293B] text-white border-l-4 border-[#3B82F6]'
                : 'text-slate-400 hover:bg-[#1E293B]/50 hover:text-slate-100 border-l-4 border-transparent'
            }`}
          >
            <FileText className="w-4.5 h-4.5 text-slate-400 shrink-0" />
            <span className="flex-1">Bandeja de Trámites</span>
            {documentos.filter(d => d.estado !== 'Concluido').length > 0 && (
              <span className="bg-[#3B82F6] text-white rounded-full px-2 py-0.5 text-[9px] font-bold">
                {documentos.filter(d => d.estado !== 'Concluido').length}
              </span>
            )}
          </button>

          {/* Item 3: Calendar */}
          <button
            onClick={() => {
              setActiveTab('calendar');
              setIsMobileSidebarOpen(false);
            }}
            className={`px-6 py-3.5 flex items-center gap-3 cursor-pointer text-xs font-semibold tracking-wide transition-all text-left ${
              activeTab === 'calendar'
                ? 'bg-[#1E293B] text-white border-l-4 border-[#3B82F6]'
                : 'text-slate-400 hover:bg-[#1E293B]/50 hover:text-slate-100 border-l-4 border-transparent'
            }`}
          >
            <Calendar className="w-4.5 h-4.5 text-slate-400 shrink-0" />
            <span className="flex-1">Agenda integrada</span>
          </button>

          {/* Item 4: Legal Filter */}
          <button
            onClick={() => {
              setActiveTab('filter');
              setIsMobileSidebarOpen(false);
            }}
            className={`px-6 py-3.5 flex items-center gap-3 cursor-pointer text-xs font-semibold tracking-wide transition-all text-left ${
              activeTab === 'filter'
                ? 'bg-[#1E293B] text-white border-l-4 border-[#3B82F6]'
                : 'text-slate-400 hover:bg-[#1E293B]/50 hover:text-slate-100 border-l-4 border-transparent'
            }`}
          >
            <ShieldCheck className="w-4.5 h-4.5 text-slate-400 shrink-0" />
            <span className="flex-1">Filtro Técnico-Legal</span>
          </button>

          {/* Item 5: Political Advisory */}
          <button
            onClick={() => {
              setActiveTab('political');
              setIsMobileSidebarOpen(false);
            }}
            className={`px-6 py-3.5 flex items-center gap-3 cursor-pointer text-xs font-semibold tracking-wide transition-all text-left ${
              activeTab === 'political'
                ? 'bg-[#1E293B] text-white border-l-4 border-[#3B82F6]'
                : 'text-slate-400 hover:bg-[#1E293B]/50 hover:text-slate-100 border-l-4 border-transparent'
            }`}
          >
            <AlertCircle className="w-4.5 h-4.5 text-slate-400 shrink-0" />
            <span className="flex-1">Seguimiento Político</span>
            {politico.filter(p => p.nivel_conflicto === 'Crítico').length > 0 && (
              <span className="bg-red-500 text-white rounded-full px-2 py-0.5 text-[9px] font-bold animate-pulse">
                {politico.filter(p => p.nivel_conflicto === 'Crítico').length}
              </span>
            )}
          </button>
        </nav>

        {/* Sidebar Footer detailing ISO Compliance & Db connection */}
        <div className="p-4 border-t border-[#1E293B] bg-[#090d16] text-[10px] text-slate-400 font-mono flex flex-col gap-2.5">
          <div className="flex items-center gap-1 bg-[#1E293B]/40 p-2 rounded border border-slate-800">
            <Database className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <div className="overflow-hidden text-ellipsis whitespace-nowrap text-slate-300">
              {isSupabaseConfigured ? 'Model: Supabase Cloud' : 'Model: Local Cache (Offline)'}
            </div>
          </div>
          <p 
            onClick={() => setIsoIndex(prev => (prev + 1) % GOVERNMENT_ISOS.length)} 
            className="text-[9px] text-slate-400 hover:text-sky-400 transition-colors text-center uppercase tracking-wider leading-none cursor-pointer flex items-center justify-center gap-1"
            title="Sello de Certificación. Presione para alternar normas de integridad del Gobierno."
          >
            🛡️ {GOVERNMENT_ISOS[isoIndex]}
          </p>
        </div>

      </aside>

      {/* 2. MAIN CONTENT WRAPPER */}
      <div className="flex-1 flex flex-col min-h-screen overflow-hidden" id="main-scroller">
        
        {/* TOP BAR / DESKTOP HEADER (HEIGHT: 64px) */}
        <header className="h-16 bg-white border-b border-[#E2E8F0] shrink-0 px-4 md:px-6 flex items-center justify-between sticky top-0 z-30 shadow-none">
          
          <div className="flex items-center gap-3.5">
            {/* Mobile menu hamburger toggle button */}
            <button 
              onClick={() => setIsMobileSidebarOpen(true)}
              className="p-1.5 px-3 bg-red-600 hover:bg-red-700 text-white rounded-lg md:hidden border border-red-500 shadow-lg shadow-red-500/50 flex items-center gap-1.5 active:scale-95 transition-all text-[11px] font-extrabold uppercase tracking-wide cursor-pointer focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
              title="Abrir menú"
              id="sidebar-toggle-btn"
            >
              <Menu className="w-4 h-4 stroke-[3]" />
              <span>MENÚ</span>
            </button>
            <div className="flex flex-col">
              <h2 className="text-md md:text-lg font-semibold tracking-tight text-[#0F172A] mt-1 leading-none" id="active-tab-title">
                {activeTabTitle}
              </h2>
            </div>
          </div>

          {/* Interactive Role Switcher Avatar Dropdown */}
          <div className="relative" id="role-selector">
            <button
              onClick={() => setIsRoleDropdownOpen(!isRoleDropdownOpen)}
              className="flex items-center gap-3 text-left hover:bg-slate-50 p-1.5 rounded-xl border border-[#E2E8F0] md:border-transparent transition-colors cursor-pointer"
            >
              <div className="text-right hidden sm:block">
                <p className="text-xs font-semibold text-slate-800 leading-none">{currentUser.nombre}</p>
                <p className="text-[9px] text-slate-505 font-mono mt-1 leading-none">{currentUser.cargo}</p>
              </div>
              
              <div className="w-8.5 h-8.5 rounded-full bg-white flex items-center justify-center p-0.5 ring-2 ring-slate-200 shadow-sm shrink-0 overflow-hidden">
                <img 
                  src="/src/assets/images/ancash_logo_1781829297570.jpg" 
                  alt="Logo" 
                  className="w-full h-full object-contain rounded-full"
                  referrerPolicy="no-referrer"
                />
              </div>
              <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 hidden sm:block" />
            </button>

            {isRoleDropdownOpen && (
              <div className="absolute right-0 mt-2 bg-[#0F172A] border border-[#1E293B] rounded-xl shadow-2xl w-64 overflow-hidden z-50 text-slate-300">
                <div className="p-3 border-b border-[#1E293B] bg-[#090d16]">
                  <p className="text-[10px] font-mono tracking-wider font-bold text-amber-500 uppercase">Simular perfiles del Estado</p>
                  <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">Cambie de rol militar/gubernamental para inspeccionar pautas de seguridad.</p>
                </div>

                <div className="divide-y divide-slate-800 max-h-72 overflow-y-auto">
                  {MOCK_USERS.map(pUser => {
                    const isSelected = pUser.id === currentUser.id;
                    return (
                      <button
                        key={pUser.id}
                        onClick={() => {
                          setCurrentUser(pUser);
                          setIsRoleDropdownOpen(false);
                        }}
                        className={`w-full text-left p-3 hover:bg-[#1E293B] flex items-center justify-between transition-colors text-xs ${
                          isSelected ? 'bg-[#1E293B] text-amber-500 font-semibold' : 'text-slate-205'
                        }`}
                      >
                        <div>
                          <p className="font-semibold text-white">{pUser.nombre}</p>
                          <p className="text-[10px] text-slate-400 font-mono mt-0.5">{pUser.cargo}</p>
                        </div>
                        {isSelected && <Check className="w-4.5 h-4.5 text-amber-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

        </header>



        {/* APP VIEWS VIEWPORT AREA (FLEX-1) ORDER IN ENCLOSURE */}
        <main className="flex-1 overflow-y-auto p-4 pb-24 md:p-6 md:pb-6 bg-[#F8FAFC]" id="main-content">
          
          {/* Error alerting framework */}
          {errorMessage && (
            <div className="bg-red-50 text-red-700 p-4 rounded-xl border border-red-200 mb-6 text-xs flex items-center gap-2 animate-bounce">
              <AlertCircle className="w-4.5 h-4.5 text-red-600 shrink-0" />
              <p className="font-semibold">{errorMessage}</p>
            </div>
          )}

          {/* Global Loading frame spinner */}
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-24 text-slate-400 text-xs" id="loading-frame">
              <RefreshCw className="w-8 h-8 animate-spin text-[#3B82F6] mb-3" />
              <p className="font-medium text-slate-600">Estableciendo sincronización de expedientes de alta dirección...</p>
              <p className="mt-1 text-slate-400">Autenticando canales SSL seguros.</p>
            </div>
          ) : (
            <div id="active-tab-container">
              {activeTab === 'dashboard' && (
                <Dashboard 
                  documentos={documentos}
                  agenda={agenda}
                  politico={politico}
                  currentRole={currentUser.rol}
                  onNavigate={(view) => setActiveTab(view)}
                  onSelectDocument={handleManageFromDashboard}
                />
              )}

              {activeTab === 'inbox' && (
                <DocumentInbox
                  documentos={documentos}
                  historialByDoc={historialLogs}
                  currentRole={currentUser.rol}
                  userName={currentUser.nombre}
                  onCreateDocument={handleCreateDocument}
                  onUpdateDocument={handleUpdateDocument}
                  onDeriveDocument={handleDeriveDocument}
                  onSoftDelete={handleSoftDeleteDocument}
                />
              )}

              {activeTab === 'calendar' && (
                <CalendarManager
                  agenda={agenda}
                  currentRole={currentUser.rol}
                  userName={currentUser.nombre}
                  onCreateActivity={handleCreateActivity}
                  onUpdateActivity={handleUpdateActivity}
                  onSoftDelete={handleSoftDeleteActivity}
                />
              )}

              {activeTab === 'filter' && (
                <LegalFilter
                  documentos={documentos}
                  filtros={filtros}
                  currentRole={currentUser.rol}
                  userName={currentUser.nombre}
                  onSaveFilter={handleSaveAssessmentFilter}
                  onDeleteFilter={handleDeleteAssessmentFilter}
                  onUpdateDocumentStatus={handleUpdateDocument}
                />
              )}

              {activeTab === 'political' && (
                <PoliticalTracker
                  documentos={documentos}
                  agenda={agenda}
                  politico={politico}
                  currentRole={currentUser.rol}
                  onSavePoliticalAdvisory={handleSavePoliticalAdvisory}
                  onSoftDelete={handleSoftDeletePolitical}
                />
              )}
            </div>
          )}

        </main>

        {/* SECURE AUDITED STATE COMPLIANCE FOOTER FOOTER */}
        <footer className="bg-white border-t border-[#E2E8F0] text-[11px] text-slate-400 shrink-0 py-3 px-4 md:px-6 pb-24 md:pb-3" id="app-footer">
          <div className="flex flex-col sm:flex-row justify-between items-center gap-2">
            <p>© 2026 Gobierno Regional - Consola Despacho de Alta Dirección. Sello de Integridad del Estado.</p>
            <div className="flex gap-4 font-mono text-[10px]">
              <span className="text-slate-505 font-sans font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100 flex items-center gap-1">
                <span>●</span> EN LÍNEA
              </span>
            </div>
          </div>
        </footer>

      </div>

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <div className="md:hidden fixed bottom-4 left-4 right-4 bg-[#0F172A]/90 backdrop-blur-md text-slate-350 border border-slate-705/30 rounded-2xl py-3 px-4 flex justify-around items-center z-40 shadow-xl" id="mobile-bottom-bar">
        <button
          onClick={() => setActiveTab('dashboard')}
          type="button"
          className={`flex flex-col items-center gap-1 text-[10px] font-semibold transition-colors cursor-pointer ${activeTab === 'dashboard' ? 'text-blue-400 font-bold scale-105' : 'text-slate-400'}`}
        >
          <LayoutDashboard className="w-4.5 h-4.5" />
          <span>Resumen</span>
        </button>
        <button
          onClick={() => setActiveTab('inbox')}
          type="button"
          className={`flex flex-col items-center gap-1 text-[10px] font-semibold transition-colors cursor-pointer ${activeTab === 'inbox' ? 'text-blue-400 font-bold scale-105' : 'text-slate-400'}`}
        >
          <div className="relative">
            <FileText className="w-4.5 h-4.5" />
            {documentos.filter(d => d.estado !== 'Concluido').length > 0 && (
              <span className="absolute -top-1.5 -right-2 bg-blue-500 text-white rounded-full text-[8px] font-bold px-1 min-w-[14px] text-center">
                {documentos.filter(d => d.estado !== 'Concluido').length}
              </span>
            )}
          </div>
          <span>Trámites</span>
        </button>
        <button
          onClick={() => setActiveTab('calendar')}
          type="button"
          className={`flex flex-col items-center gap-1 text-[10px] font-semibold transition-colors cursor-pointer ${activeTab === 'calendar' ? 'text-blue-400 font-bold scale-105' : 'text-slate-400'}`}
        >
          <Calendar className="w-4.5 h-4.5" />
          <span>Agenda</span>
        </button>
        <button
          onClick={() => setActiveTab('filter')}
          type="button"
          className={`flex flex-col items-center gap-1 text-[10px] font-semibold transition-colors cursor-pointer ${activeTab === 'filter' ? 'text-blue-400 font-bold scale-105' : 'text-slate-400'}`}
        >
          <ShieldCheck className="w-4.5 h-4.5" />
          <span>Filtro T-L</span>
        </button>
        <button
          onClick={() => setActiveTab('political')}
          type="button"
          className={`flex flex-col items-center gap-1 text-[10px] font-semibold transition-colors cursor-pointer ${activeTab === 'political' ? 'text-blue-400 font-bold scale-105' : 'text-slate-400'}`}
        >
          <div className="relative">
            <AlertCircle className="w-4.5 h-4.5" />
            {politico.filter(p => p.nivel_conflicto === 'Crítico').length > 0 && (
              <span className="absolute -top-1.5 -right-2 bg-red-500 text-white rounded-full text-[8px] font-bold px-1 min-w-[14px] text-center animate-pulse">
                {politico.filter(p => p.nivel_conflicto === 'Crítico').length}
              </span>
            )}
          </div>
          <span>Político</span>
        </button>
      </div>

    </div>
  );
}
