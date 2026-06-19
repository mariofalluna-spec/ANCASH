/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
const bgImage = '/src/assets/images/images_bg_1781830098331.jpg';
import { 
  FileText, 
  Calendar, 
  ShieldAlert, 
  Clock, 
  CheckCircle2, 
  ArrowRight,
  TrendingUp,
  AlertTriangle,
  UserCheck
} from 'lucide-react';
import { Documento, AgendaActividad, SeguimientoPolitico, UserRole } from '../types';

interface DashboardProps {
  documentos: Documento[];
  agenda: AgendaActividad[];
  politico: SeguimientoPolitico[];
  currentRole: UserRole;
  onNavigate: (view: 'inbox' | 'calendar' | 'filter' | 'political') => void;
  onSelectDocument: (doc: Documento) => void;
}

export default function Dashboard({ 
  documentos, 
  agenda, 
  politico, 
  currentRole, 
  onNavigate,
  onSelectDocument
}: DashboardProps) {

  // Calculate metrics
  const stats = useMemo(() => {
    const totalDocs = documentos.length;
    const pendingDocs = documentos.filter(d => d.estado !== 'Concluido').length;
    const completedDocs = totalDocs - pendingDocs;
    
    // Meetings today (assuming today is 2026-06-03)
    const todayStr = '2026-06-03';
    const meetingsToday = agenda.filter(a => a.fecha === todayStr && a.estado === 'Confirmada');
    
    // Alertas críticas (Seguimiento político in Alerta Activa or Crítico conflict)
    const criticalConflicts = politico.filter(p => p.nivel_conflicto === 'Crítico' || p.estado_seguimiento === 'Alerta Activa').length;

    // Traffic light warning colors
    let redAlerts = 0;
    let yellowAlerts = 0;
    let greenAlerts = 0;

    documentos.forEach(doc => {
      if (doc.estado !== 'Concluido') {
        const diff = new Date(doc.fecha_limite).getTime() - new Date('2026-06-03T00:00:00Z').getTime();
        const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
        if (days <= 2) redAlerts++;
        else if (days <= 5) yellowAlerts++;
        else greenAlerts++;
      }
    });

    return {
      totalDocs,
      pendingDocs,
      completedDocs,
      meetingsCount: meetingsToday.length,
      nextMeeting: meetingsToday[0] || null,
      criticalConflicts,
      redAlerts,
      yellowAlerts,
      greenAlerts
    };
  }, [documentos, agenda, politico]);

  // Filter urgent files that need dispatch
  const urgentes = useMemo(() => {
    return documentos
      .filter(doc => doc.estado !== 'Concluido' && doc.prioridad === 'Alta')
      .slice(0, 3);
  }, [documentos]);

  return (
    <div className="space-y-4 sm:space-y-6" id="dashboard-container">
      {/* Greeting / Dispatch Header card */}
      <div 
        className="text-white p-3 sm:p-4 rounded-xl border-none shadow-2xl relative overflow-hidden bg-cover bg-[center_top_18%] min-h-[220px] sm:min-h-[285px] flex items-end" 
        style={{ backgroundImage: `url(${bgImage})` }}
        id="dashboard-hero"
      >
        {/* Completely transparent overlay - no gradient, no blur for absolute sharp visibility of the Peruvian snowy peaks */}
        <div className="absolute right-0 top-0 opacity-5 flex items-center pointer-events-none">
          <FileText className="w-56 h-56 transform translate-x-10 -translate-y-6" />
        </div>
        
        {/* Sharp, elegant wrapper with text drop-shadow to guarantee legibility without any background blur/shading */}
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 bg-slate-950/20 p-3.5 sm:p-4 rounded-lg border border-white/10 w-full shadow-md">
          <div className="max-w-xl">
            <span className="bg-sky-500/35 text-sky-100 font-mono text-[9px] sm:text-[10px] px-2 py-0.5 rounded-full border border-white/10 font-bold tracking-wider">
              DESPACHO REGIONAL
            </span>
            <h1 className="text-base sm:text-2xl md:text-3xl font-extrabold tracking-tight mt-1 sm:mt-1.5 text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]">
              Bienvenido al Despacho Regional
            </h1>
            <p className="text-white text-[10px] sm:text-sm mt-0.5 sm:mt-1 leading-relaxed font-bold drop-shadow-[0_1.5px_3px_rgba(0,0,0,0.85)]">
               Agenda integrada
            </p>
          </div>

          <div className="shrink-0 flex items-center gap-2 sm:gap-3 bg-slate-950/40 p-1.5 sm:p-2 rounded-lg border border-white/10 shadow-xs self-start sm:self-auto">
            <div className="w-8 h-8 sm:w-10 sm:h-10 bg-white rounded-md flex items-center justify-center p-0.5 shadow-md shrink-0">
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
                      el.className = "logo-fallback text-xs font-bold text-sky-500 font-mono tracking-wider";
                      el.innerText = "ANCASH";
                      parent.appendChild(el);
                    }
                  }
                }}
              />
            </div>
            <div>
              <p className="text-[7px] sm:text-[9px] font-mono font-bold text-amber-400 tracking-wider uppercase">SEDE CENTRAL</p>
              <h4 className="text-[9px] sm:text-xs font-semibold text-white leading-none mt-0.5">G.R. ÁNCASH</h4>
              <p className="text-[7px] sm:text-[9px] text-slate-300 leading-none mt-0.5">Huaraz, Perú</p>
            </div>
          </div>
        </div>
      </div>

      {/* Grid: Indicators */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4" id="stats-grid">
        {/* State 1 */}
        <div 
          onClick={() => onNavigate('inbox')}
          className="bg-gradient-to-br from-blue-50/80 to-blue-100/30 p-2.5 sm:p-5 rounded-xl border-l-4 border-l-blue-600 border-t border-r border-b border-slate-200 shadow-2xs cursor-pointer hover:from-blue-100/80 hover:to-blue-200/40 hover:shadow-xs transition-all group flex flex-col justify-between min-h-[95px] sm:min-h-0"
          id="stat-docs"
        >
          <div className="flex justify-between items-start gap-1">
            <span className="text-[8px] sm:text-xs font-mono font-medium text-slate-500 uppercase tracking-wider leading-tight">Trámite Documental</span>
            <div className="bg-blue-500/10 text-blue-600 p-1 sm:p-2 rounded-lg group-hover:bg-blue-500/20 transition-colors shrink-0">
              <FileText className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
            </div>
          </div>
          <div className="mt-1 sm:mt-4">
            <div className="flex items-baseline gap-1 sm:gap-2">
              <span className="text-lg sm:text-3xl font-semibold tracking-tight text-slate-800 leading-none">{stats.pendingDocs}</span>
              <span className="text-[8px] sm:text-xs text-slate-400">pdte / {stats.totalDocs}</span>
            </div>
            <div className="flex items-center gap-1 mt-0.5 sm:mt-2 text-[8px] sm:text-xs text-red-600 font-medium">
              <span className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-red-600 animate-pulse shrink-0"></span>
              <span className="truncate">{stats.redAlerts} en alerta roja</span>
            </div>
          </div>
        </div>

        {/* State 2 */}
        <div 
          onClick={() => onNavigate('calendar')}
          className="bg-gradient-to-br from-amber-50/80 to-amber-100/30 p-2.5 sm:p-5 rounded-xl border-l-4 border-l-amber-500 border-t border-r border-b border-slate-200 shadow-2xs cursor-pointer hover:from-amber-100/80 hover:to-amber-200/40 hover:shadow-xs transition-all group flex flex-col justify-between min-h-[95px] sm:min-h-0"
          id="stat-agenda"
        >
          <div className="flex justify-between items-start gap-1">
            <span className="text-[8px] sm:text-xs font-mono font-medium text-slate-500 uppercase tracking-wider leading-tight">Agenda de Hoy</span>
            <div className="bg-amber-500/10 text-amber-600 p-1 sm:p-2 rounded-lg group-hover:bg-amber-500/20 transition-colors shrink-0">
              <Calendar className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
            </div>
          </div>
          <div className="mt-1 sm:mt-4">
            <div className="flex items-baseline gap-1 sm:gap-2">
              <span className="text-lg sm:text-3xl font-semibold tracking-tight text-slate-800 leading-none">{stats.meetingsCount}</span>
              <span className="text-[8px] sm:text-xs text-slate-400">citas</span>
            </div>
            <p className="text-[8px] sm:text-xs text-slate-500 truncate mt-0.5 sm:mt-2 leading-tight">
              {stats.nextMeeting ? `Prox: ${stats.nextMeeting.hora_inicio}` : 'Sin actividades'}
            </p>
          </div>
        </div>

        {/* State 3 */}
        <div 
          onClick={() => onNavigate('political')}
          className="bg-gradient-to-br from-rose-50/80 to-rose-100/30 p-2.5 sm:p-5 rounded-xl border-l-4 border-l-rose-500 border-t border-r border-b border-slate-200 shadow-2xs cursor-pointer hover:from-rose-100/80 hover:to-rose-200/40 hover:shadow-xs transition-all group flex flex-col justify-between min-h-[95px] sm:min-h-0"
          id="stat-conflicts"
        >
          <div className="flex justify-between items-start gap-1">
            <span className="text-[8px] sm:text-xs font-mono font-medium text-slate-500 uppercase tracking-wider leading-tight">Seguimiento Político</span>
            <div className="bg-rose-500/10 text-rose-600 p-1 sm:p-2 rounded-lg group-hover:bg-rose-500/20 transition-colors shrink-0">
              <ShieldAlert className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
            </div>
          </div>
          <div className="mt-1 sm:mt-4">
            <div className="flex items-baseline gap-1 sm:gap-2">
              <span className="text-lg sm:text-3xl font-semibold tracking-tight text-slate-800 leading-none">{stats.criticalConflicts}</span>
              <span className="text-[7px] sm:text-[9px] text-rose-600 bg-rose-50 px-1 py-0.5 rounded-sm font-semibold">Crítico</span>
            </div>
            <div className="flex items-center gap-1 mt-0.5 sm:mt-2 text-[8px] sm:text-xs text-slate-500">
              <AlertTriangle className="w-2.5 sm:w-3.5 h-2.5 sm:h-3.5 text-rose-500 shrink-0" />
              <span className="truncate">Mitigación activa</span>
            </div>
          </div>
        </div>

        {/* State 4 */}
        <div 
          onClick={() => onNavigate('filter')}
          className="bg-gradient-to-br from-emerald-50/80 to-emerald-100/30 p-2.5 sm:p-5 rounded-xl border-l-4 border-l-emerald-500 border-t border-r border-b border-slate-200 shadow-2xs cursor-pointer hover:from-emerald-100/80 hover:to-emerald-200/40 hover:shadow-xs transition-all group flex flex-col justify-between min-h-[95px] sm:min-h-0"
          id="stat-completed"
        >
          <div className="flex justify-between items-start gap-1">
            <span className="text-[8px] sm:text-xs font-mono font-medium text-slate-500 uppercase tracking-wider leading-tight">Filtro Técnico-Legal</span>
            <div className="bg-emerald-500/10 text-emerald-600 p-1 sm:p-2 rounded-lg group-hover:bg-emerald-500/20 transition-colors shrink-0">
              <UserCheck className="w-3.5 h-3.5 sm:w-5 sm:h-5" />
            </div>
          </div>
          <div className="mt-1 sm:mt-4">
            <div className="flex items-baseline gap-1 sm:gap-2">
              <span className="text-lg sm:text-3xl font-semibold tracking-tight text-slate-800 leading-none">{stats.completedDocs}</span>
              <span className="text-[8px] sm:text-xs text-slate-400">listo</span>
            </div>
            <div className="flex items-center gap-1 mt-0.5 sm:mt-2 text-[8px] sm:text-xs text-emerald-600 font-medium font-mono">
              <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
              <span className="truncate">Sello activo</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Body Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="dashboard-grid">
        {/* Column 1 & 2: Urgent Documents & Actions */}
        <div className="lg:col-span-2 space-y-6" id="dashboard-left-col">
          {/* Section: Urgent Files */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm" id="urgent-box">
            <div className="p-5 border-b border-slate-100 flex justify-between items-center">
              <div>
                <h2 className="text-md font-semibold text-slate-800 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-red-500" />
                  Expedientes Prioritarios en Alerta
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">Trámites con plazo de vencimiento corto que requieren decisión y firma.</p>
              </div>
              <button 
                onClick={() => onNavigate('inbox')}
                className="text-xs text-blue-600 font-medium flex items-center gap-1 hover:underline"
              >
                Ver bandeja completa
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            
            <div className="divide-y divide-slate-100">
              {urgentes.map(doc => {
                const diff = new Date(doc.fecha_limite).getTime() - new Date('2026-06-03T00:00:00Z').getTime();
                const daysLeft = Math.ceil(diff / (1000 * 60 * 60 * 24));
                const overDays = daysLeft < 0 ? Math.abs(daysLeft) : 0;
                
                return (
                  <div key={doc.id} className="p-3 sm:p-4 hover:bg-slate-50/50 transition-colors flex flex-col md:flex-row justify-between items-start md:items-center gap-3 sm:gap-4 w-full overflow-hidden">
                    <div className="space-y-1 sm:space-y-1.5 w-full md:max-w-xl">
                      <div className="flex flex-wrap items-center gap-1.5 overflow-hidden">
                        <span className="font-mono text-[10px] sm:text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 truncate max-w-[140px] sm:max-w-full">
                          {doc.numero_documento}
                        </span>
                        <span className={`text-[9px] sm:text-[10px] uppercase font-bold px-1.5 py-0.5 rounded-sm shrink-0 ${
                          doc.prioridad === 'Alta' ? 'bg-red-50 text-red-600 border border-red-100' : 'bg-slate-50 text-slate-600'
                        }`}>
                          Prioridad {doc.prioridad}
                        </span>
                        <span className="text-[10px] sm:text-xs text-slate-400 font-mono truncate">
                          {doc.area_actual}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm font-medium text-slate-800 break-words whitespace-normal line-clamp-2 md:line-clamp-none">
                        {doc.asunto}
                      </p>
                      <p className="text-[10px] sm:text-xs text-slate-500 break-words line-clamp-1 sm:line-clamp-none">
                        Remitente: <span className="font-medium text-slate-600 truncate">{doc.remitente}</span>
                      </p>
                    </div>

                    <div className="flex flex-row md:flex-col items-center md:items-end justify-between md:justify-end gap-2.5 w-full md:w-auto border-t border-slate-100 md:border-none pt-2 md:pt-0 shrink-0">
                      {daysLeft < 0 ? (
                        <span className="bg-red-50 text-red-600 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded text-[10px] sm:text-xs font-semibold flex items-center gap-1 border border-red-200 shrink-0">
                          <AlertTriangle className="w-3 h-3 text-red-500 shrink-0" />
                          Vencido {overDays}d
                        </span>
                      ) : daysLeft <= 2 ? (
                        <span className="bg-rose-50 text-rose-600 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded text-[10px] sm:text-xs font-semibold flex items-center gap-1 border border-rose-200 animate-pulse shrink-0">
                          🔥 {daysLeft}d restantes
                        </span>
                      ) : (
                        <span className="bg-amber-50 text-amber-700 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded text-[10px] sm:text-xs font-semibold border border-amber-200 shrink-0">
                          ⏳ {daysLeft}d restantes
                        </span>
                      )}
                      
                      <button 
                        onClick={() => onSelectDocument(doc)}
                        className="bg-slate-800 text-white hover:bg-slate-900 transition-colors text-[10px] sm:text-xs font-semibold px-2.5 py-1 sm:px-3 sm:py-1.5 rounded active:scale-95 cursor-pointer shrink-0"
                      >
                        Gestionar
                      </button>
                    </div>
                  </div>
                );
              })}

              {urgentes.length === 0 && (
                <div className="p-8 text-center text-slate-400 text-sm">
                  No hay documentos urgentes sin resolver en el despacho.
                </div>
              )}
            </div>
          </div>

          {/* Section: Workflow Overview (Regional Protocol Info) */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-3.5 sm:p-5" id="flow-explanation">
            <h3 className="text-xs sm:text-sm md:text-md font-semibold text-slate-800 flex items-center gap-1.5 mb-1 sm:mb-2">
              <TrendingUp className="w-3.5 h-3.5 text-blue-500" />
              Circuito de Trámite y Validación (Filtro Técnico-Legal)
            </h3>
            <p className="text-[11px] sm:text-xs text-slate-600 leading-snug">
              Para garantizar la validez jurídica, todo expediente clave sigue el flujo integrado de control regional:
            </p>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-2 sm:mt-3 text-[10px] sm:text-xs">
              <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 flex items-start gap-2 sm:block">
                <span className="w-4 h-4 flex items-center justify-center bg-slate-200 text-slate-700 rounded-full text-[9px] shrink-0 font-bold sm:mb-1">1</span>
                <div>
                  <h4 className="font-bold text-slate-800 text-[10px] sm:text-xs">Mesa de Partes</h4>
                  <p className="text-slate-550 leading-snug text-[9px] sm:text-[11px]">Ingreso, plazos y priorización.</p>
                </div>
              </div>

              <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 flex items-start gap-2 sm:block">
                <span className="w-4 h-4 flex items-center justify-center bg-amber-200 text-amber-900 rounded-full text-[9px] shrink-0 font-mono font-bold sm:mb-1">2</span>
                <div>
                  <h4 className="font-bold text-slate-800 text-[10px] sm:text-xs font-mono">Filtro Legal</h4>
                  <p className="text-slate-550 leading-snug text-[9px] sm:text-[11px]">Control técnico y de legalidad.</p>
                </div>
              </div>

              <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 flex items-start gap-2 sm:block">
                <span className="w-4 h-4 flex items-center justify-center bg-rose-200 text-rose-850 rounded-full text-[9px] shrink-0 font-bold sm:mb-1">3</span>
                <div>
                  <h4 className="font-bold text-slate-800 text-[10px] sm:text-xs">Firma Despacho</h4>
                  <p className="text-slate-550 leading-snug text-[9px] sm:text-[11px]">Resolución y firma definitiva.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Column 3: Political Risk Alertas & Todays Meetings */}
        <div className="space-y-6" id="dashboard-right-col">
          {/* Section: Audiencias de Hoy */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5" id="today-meetings-box">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-md font-semibold text-slate-800 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-amber-500" />
                Audiencias de Hoy
              </h3>
              <span className="text-[11px] font-mono font-medium text-slate-400 uppercase">2026-06-03</span>
            </div>

            <div className="space-y-3">
              {agenda
                .filter(a => a.fecha === '2026-06-03')
                .map(meet => (
                  <div key={meet.id} className="p-3 bg-slate-55 hover:bg-slate-50 rounded-lg border border-slate-100 transition-colors">
                    <div className="flex justify-between items-center">
                      <span className="font-mono text-[10px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">
                        {meet.hora_inicio} - {meet.hora_fin}
                      </span>
                      <span className={`text-[10px] font-bold ${
                        meet.prioridad === 'Alta' ? 'text-red-600' : 'text-slate-500'
                      }`}>
                        {meet.prioridad}
                      </span>
                    </div>
                    <h4 className="text-xs font-semibold text-slate-800 mt-2">{meet.titulo}</h4>
                    <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{meet.descripcion}</p>
                    <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                      <span className="truncate">{meet.lugar}</span>
                    </div>
                  </div>
                ))}

              {agenda.filter(a => a.fecha === '2026-06-03').length === 0 && (
                <div className="p-6 text-center text-slate-400 text-xs">
                  No hay audiencias programadas hoy.
                </div>
              )}
            </div>
            
            <button 
              onClick={() => onNavigate('calendar')}
              className="w-full text-center text-xs text-blue-600 font-semibold hover:underline mt-4 pt-3 border-t border-slate-100 block"
            >
              Gestionar Agenda General
            </button>
          </div>

          {/* Section: Political Intelligence Bulletins */}
          <div className="bg-linear-to-b from-rose-50 to-white rounded-xl border border-rose-200/60 p-5 shadow-xs" id="political-radar-box">
            <h3 className="text-md font-semibold text-rose-900 flex items-center gap-2 mb-1.5">
              <ShieldAlert className="w-4.5 h-4.5 text-rose-600" />
              Radar de Alerta Política
            </h3>
            <p className="text-xs text-rose-700 leading-normal mb-4">
              Monitoreo activo de huelgas y descontento local vinculado indirectamente con trámites estatales.
            </p>

            <div className="space-y-3">
              {politico
                .filter(p => p.nivel_conflicto === 'Crítico' || p.alerta_prensa)
                .slice(0, 2)
                .map(item => (
                  <div key={item.id} className="p-3 bg-white rounded-lg border border-rose-100 shadow-2xs space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[9px] font-mono tracking-wider font-bold bg-rose-100 text-rose-700 px-1.5 py-0.5 rounded">
                        CONFL. {item.nivel_conflicto.toUpperCase()}
                      </span>
                      {item.alerta_prensa && (
                        <span className="text-[9px] font-bold text-red-600 animate-pulse bg-red-100 px-1.5 py-0.5 rounded">
                          📺 PRENSA
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-bold text-slate-800 line-clamp-1">
                      {item.titulo_asoc}
                    </p>
                    <p className="text-[11px] text-slate-600 line-clamp-3 italic">
                      &ldquo;{item.recomendaciones_gobernador}&rdquo;
                    </p>
                  </div>
                ))}
            </div>

            <button 
              onClick={() => onNavigate('political')}
              className="w-full text-center text-xs text-rose-700 font-bold hover:underline mt-4 pt-3 border-t border-rose-100 block"
            >
              Ver mesa de negociación
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
