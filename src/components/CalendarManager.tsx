/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Users, 
  Plus, 
  Check, 
  X, 
  Filter, 
  Trash2,
  AlertTriangle,
  Smartphone,
  Download,
  ExternalLink,
  Share2
} from 'lucide-react';
import { AgendaActividad, UserRole } from '../types';

interface CalendarManagerProps {
  agenda: AgendaActividad[];
  currentRole: UserRole;
  userName: string;
  onCreateActivity: (act: Omit<AgendaActividad, 'id' | 'deleted_at'>) => void;
  onUpdateActivity: (id: string, updates: Partial<AgendaActividad>) => void;
  onSoftDelete: (id: string) => void;
}

export default function CalendarManager({
  agenda,
  currentRole,
  userName,
  onCreateActivity,
  onUpdateActivity,
  onSoftDelete
}: CalendarManagerProps) {
  
  // Filter settings
  const [filterDate, setFilterDate] = useState('Todas'); // 'Todas' | 'Hoy' | 'Semana'
  const [filterPriority, setFilterPriority] = useState('Todas');
  const [filterEstado, setFilterEstado] = useState('Todos');

  // Confirm cancel/delete modal state
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    activityId: string;
    activityTitle: string;
    actionType: 'cancel' | 'delete';
  } | null>(null);

  // Modal states
  const [isAddOpen, setIsAddOpen] = useState(false);

  // New Event Form State
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newFecha, setNewFecha] = useState('2026-06-03'); // Def today
  const [newInicio, setNewInicio] = useState('10:00');
  const [newFin, setNewFin] = useState('11:30');
  const [newLugar, setNewLugar] = useState('Despacho de Gobernación');
  const [newParticipantes, setNewParticipantes] = useState('');
  const [newPrioridad, setNewPrioridad] = useState<'Alta' | 'Media' | 'Baja'>('Media');

  // Handle addition
  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newFecha || !newLugar) {
      alert('Por favor complete los campos marcados como obligatorios');
      return;
    }

    const participantsArray = newParticipantes
      ? newParticipantes.split(',').map(p => p.trim()).filter(Boolean)
      : [];

    onCreateActivity({
      titulo: newTitle,
      descripcion: newDesc,
      fecha: newFecha,
      hora_inicio: newInicio,
      hora_fin: newFin,
      lugar: newLugar,
      participantes: participantsArray,
      prioridad: newPrioridad,
      estado: 'Pendiente',
      creado_por: userName
    });

    // Reset and close
    setNewTitle('');
    setNewDesc('');
    setNewLugar('Despacho de Gobernación');
    setNewParticipantes('');
    setIsAddOpen(false);
  };

  // Quick State modifications
  const handleUpdateStatus = (id: string, newStat: 'Confirmada' | 'Pendiente' | 'Cancelada') => {
    onUpdateActivity(id, { estado: newStat });
  };

  // Filter application
  const filteredEvents = useMemo(() => {
    return agenda.filter(act => {
      // 1. Date classification
      const matchesDate = (() => {
        if (filterDate === 'Todas') return true;
        
        // System baseline date: 2026-06-03
        const calendarDay = act.fecha;
        if (filterDate === 'Hoy') {
          return calendarDay === '2026-06-03';
        }
        if (filterDate === 'Semana') {
          // Simplified checking: same week 
          return calendarDay.startsWith('2026-06');
        }
        return true;
      })();

      // 2. Priority classification
      const matchesPriority = filterPriority === 'Todas' || act.prioridad === filterPriority;

      // 3. Status
      const matchesEstado = filterEstado === 'Todos' || act.estado === filterEstado;

      return matchesDate && matchesPriority && matchesEstado;
    });
  }, [agenda, filterDate, filterPriority, filterEstado]);

  const [openShareId, setOpenShareId] = useState<string | null>(null);

  // Google Calendar Integration states
  const [googleToken, setGoogleToken] = useState<string | null>(() => {
    const token = localStorage.getItem('gcal_token');
    const expires = localStorage.getItem('gcal_token_expires');
    if (token && expires && Date.now() < parseInt(expires)) {
      return token;
    }
    return null;
  });
  const [googleClientId, setGoogleClientId] = useState<string>(() => {
    return localStorage.getItem('gcal_client_id') || '983359364506-699i8qg3i7rto2a1g7i3is8v7qka6gkk.apps.googleusercontent.com';
  });
  const [isSyncingAll, setIsSyncingAll] = useState(false);
  const [syncStatuses, setSyncStatuses] = useState<Record<string, 'idle' | 'syncing' | 'success' | 'error'>>({});
  const [showConfigId, setShowConfigId] = useState(false);
  const [showSyncSuccessAlert, setShowSyncSuccessAlert] = useState<string | null>(null);
  const [syncErrorMessage, setSyncErrorMessage] = useState<string | null>(null);

  // Check and extract anchor fragments on page mount for OAuth return redirects
  React.useEffect(() => {
    const parseHash = () => {
      const hash = window.location.hash;
      if (hash) {
        const params = new URLSearchParams(hash.replace('#', '?'));
        const token = params.get('access_token');
        const expiresIn = params.get('expires_in');
        if (token) {
          setGoogleToken(token);
          localStorage.setItem('gcal_token', token);
          const expiryTime = Date.now() + (expiresIn ? parseInt(expiresIn) : 3600) * 1000;
          localStorage.setItem('gcal_token_expires', expiryTime.toString());
          // Clear hash to prevent reloading loop and keep URL pristine
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
      }
    };

    parseHash();
  }, []);

  const handleConnectGoogleCalendar = () => {
    if (!googleClientId) {
      alert('Por favor especifica un Client ID válido de Google Cloud.');
      return;
    }
    
    // Save Client ID 
    localStorage.setItem('gcal_client_id', googleClientId);
    
    const redirectUri = window.location.origin + window.location.pathname;
    const scope = 'https://www.googleapis.com/auth/calendar.events';
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${googleClientId}&redirect_uri=${encodeURIComponent(redirectUri)}&response_type=token&scope=${encodeURIComponent(scope)}&prompt=consent`;
    
    // Inform user if executing within AI Studio Frame sandbox limitations
    if (window.self !== window.top) {
      const confirmOpen = window.confirm(
        "IMPORTANTE: Estás utilizando la vista previa de Google AI Studio (dentro de un iframe).\n\n" +
        "Para que la autenticación de Google se ejecute correctamente y no sea bloqueada por el navegador, " +
        "te recomendamos abrir la aplicación en una pestaña nueva usando el botón en la esquina superior derecha.\n\n" +
        "¿Deseas continuar en esta pestaña actual de todas formas?"
      );
      if (!confirmOpen) return;
    }
    
    window.location.href = authUrl;
  };

  const handleDisconnectGoogleCalendar = () => {
    setGoogleToken(null);
    localStorage.removeItem('gcal_token');
    localStorage.removeItem('gcal_token_expires');
    setSyncStatuses({});
  };

  const handleSyncIndividualEvent = async (event: AgendaActividad) => {
    if (!googleToken) {
      alert('Se requiere conectar su cuenta de Google Calendar primero.');
      return;
    }

    setSyncStatuses(prev => ({ ...prev, [event.id]: 'syncing' }));
    setSyncErrorMessage(null);

    try {
      const dateStr = event.fecha;
      // Google Calendar ISO requires America/Lima timezone offsets
      const startIso = `${dateStr}T${event.hora_inicio}:00-05:00`;
      const endIso = `${dateStr}T${event.hora_fin}:00-05:00`;

      const attendees = event.participantes && event.participantes.length > 0
        ? event.participantes.map(p => ({ displayName: p, email: p.includes('@') ? p : undefined }))
        : [];

      const body = {
        summary: `[GREG Dispatch] ${event.titulo}`,
        description: `${event.descripcion || ''}\n\n---\nSincronizado de forma interactiva vía Consola de Despacho de Alta Dirección GREG.\nAsesor de Carga: ${event.creado_por}\nPrioridad: ${event.prioridad}`,
        location: event.lugar,
        start: {
          dateTime: startIso,
          timeZone: 'America/Lima'
        },
        end: {
          dateTime: endIso,
          timeZone: 'America/Lima'
        },
        attendees: attendees.length > 0 ? attendees : undefined,
        reminders: {
          useDefault: true
        }
      };

      const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${googleToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });

      if (!res.ok) {
        if (res.status === 401) {
          handleDisconnectGoogleCalendar();
          throw new Error('La sesión de Google ha vencido o fue revocada. Re-autentíquese por favor.');
        }
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error?.message || 'Error en respuesta de Google Cloud APIs.');
      }

      setSyncStatuses(prev => ({ ...prev, [event.id]: 'success' }));
      setShowSyncSuccessAlert(event.titulo);
      setTimeout(() => setShowSyncSuccessAlert(null), 5000);
    } catch (err: any) {
      console.error(err);
      setSyncStatuses(prev => ({ ...prev, [event.id]: 'error' }));
      setSyncErrorMessage(err.message || 'Fallo inesperado al sincronizar evento individual.');
    }
  };

  const handleSyncAllGCal = async () => {
    if (!googleToken) {
      alert('Debe establecer conexión inalámbrica con Google Calendar.');
      return;
    }

    if (filteredEvents.length === 0) {
      alert('No existen eventos mapeados dentro de la clasificación actual.');
      return;
    }

    const hasConfirmed = window.confirm(
      `Sincronizar directamente los ${filteredEvents.length} eventos vigentes en tu cuenta de Google Calendar?`
    );
    if (!hasConfirmed) return;

    setIsSyncingAll(true);
    setSyncErrorMessage(null);
    let successCount = 0;

    for (const event of filteredEvents) {
      setSyncStatuses(prev => ({ ...prev, [event.id]: 'syncing' }));
      try {
        const dateStr = event.fecha;
        const startIso = `${dateStr}T${event.hora_inicio}:00-05:00`;
        const endIso = `${dateStr}T${event.hora_fin}:00-05:00`;

        const attendees = event.participantes && event.participantes.length > 0
          ? event.participantes.map(p => ({ displayName: p, email: p.includes('@') ? p : undefined }))
          : [];

        const body = {
          summary: `[GREG Dispatch] ${event.titulo}`,
          description: `${event.descripcion || ''}\n\n---\nSincronizado de forma interactiva vía Consola de Despacho de Alta Dirección GREG.\nAsesor de Carga: ${event.creado_por}\nPrioridad: ${event.prioridad}`,
          location: event.lugar,
          start: {
            dateTime: startIso,
            timeZone: 'America/Lima'
          },
          end: {
            dateTime: endIso,
            timeZone: 'America/Lima'
          },
          attendees: attendees.length > 0 ? attendees : undefined,
          reminders: {
            useDefault: true
          }
        };

        const res = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${googleToken}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(body)
        });

        if (!res.ok) {
          if (res.status === 401) {
            handleDisconnectGoogleCalendar();
            throw new Error('La sesión de Google ha expirado.');
          }
          throw new Error('Error al sincronizar evento en bucle de integración.');
        }

        setSyncStatuses(prev => ({ ...prev, [event.id]: 'success' }));
        successCount++;
      } catch (err) {
        console.error(err);
        setSyncStatuses(prev => ({ ...prev, [event.id]: 'error' }));
      }
    }

    setIsSyncingAll(false);
    alert(`Acoplamiento finalizado. Se sincronizaron exitosamente ${successCount} de ${filteredEvents.length} eventos con Google Calendar.`);
  };

  const handleExportAllToICS = () => {
    if (filteredEvents.length === 0) {
      alert('No hay eventos en la lista para exportar.');
      return;
    }
    
    let icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Gob Regional//Consola Despacho Alta Direccion//ES',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH'
    ];

    filteredEvents.forEach(event => {
      const dateStr = event.fecha.replace(/-/g, '');
      const startTimeStr = event.hora_inicio.replace(/:/g, '') + '00';
      const endTimeStr = event.hora_fin.replace(/:/g, '') + '00';
      
      const dtStart = `${dateStr}T${startTimeStr}`;
      const dtEnd = `${dateStr}T${endTimeStr}`;
      
      icsContent.push('BEGIN:VEVENT');
      icsContent.push(`UID:${event.id}@gob.region.gob.pe`);
      icsContent.push(`DTSTAMP:${dateStr}T000000Z`);
      icsContent.push(`DTSTART:${dtStart}`);
      icsContent.push(`DTEND:${dtEnd}`);
      icsContent.push(`SUMMARY:${event.titulo}`);
      if (event.descripcion) {
        const cleanDesc = event.descripcion.replace(/[,;]/g, '\\$&').replace(/\n/g, '\\n');
        icsContent.push(`DESCRIPTION:${cleanDesc}`);
      }
      icsContent.push(`LOCATION:${event.lugar}`);
      icsContent.push('END:VEVENT');
    });

    icsContent.push('END:VCALENDAR');

    const blob = new Blob([icsContent.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `agenda_completa_${new Date().toISOString().slice(0, 10)}.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportSingleToICS = (event: AgendaActividad) => {
    const dateStr = event.fecha.replace(/-/g, '');
    const startTimeStr = event.hora_inicio.replace(/:/g, '') + '00';
    const endTimeStr = event.hora_fin.replace(/:/g, '') + '00';
    
    let icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Gob Regional//Consola Despacho Alta Direccion//ES',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      `UID:${event.id}@gob.region.gob.pe`,
      `DTSTAMP:${dateStr}T000000Z`,
      `DTSTART:${dateStr}T${startTimeStr}`,
      `DTEND:${dateStr}T${endTimeStr}`,
      `SUMMARY:${event.titulo}`,
      event.descripcion ? `DESCRIPTION:${event.descripcion.replace(/[,;]/g, '\\$&').replace(/\n/g, '\\n')}` : '',
      `LOCATION:${event.lugar}`,
      'END:VEVENT',
      'END:VCALENDAR'
    ].filter(Boolean);

    const blob = new Blob([icsContent.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `evento_${event.titulo.toLowerCase().replace(/[^a-z0-9]/g, '_')}.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getGoogleCalendarUrl = (event: AgendaActividad) => {
    const dateStr = event.fecha.replace(/-/g, '');
    const startTimeStr = event.hora_inicio.replace(/:/g, '') + '00';
    const endTimeStr = event.hora_fin.replace(/:/g, '') + '00';
    const dates = `${dateStr}T${startTimeStr}/${dateStr}T${endTimeStr}`;
    
    const text = encodeURIComponent(`[GREG] ${event.titulo}`);
    const details = encodeURIComponent(
      `${event.descripcion || ''}\n\n---\nGenerado automáticamente por la Consola General de Alta Dirección.`
    );
    const location = encodeURIComponent(event.lugar);
    
    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${text}&dates=${dates}&details=${details}&location=${location}`;
  };

  return (
    <div className="bg-gradient-to-br from-amber-50/70 via-yellow-50/30 to-amber-50/20 p-5 md:p-6 rounded-2xl border border-amber-200/50 shadow-xs space-y-6" id="calendar-panel">
      
      {/* Title & Filter Options bar */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4" id="calendar-controls">
        <div className="space-y-1">
          <h2 className="text-md font-semibold text-slate-800 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-slate-700" />
            Agenda Oficial de Alta Dirección
          </h2>
          <p className="text-xs text-slate-400">Control de audiencias, comisiones de campo y visitas protocolares del Despacho de Gobernación.</p>
        </div>

        {/* Actions for Agenda & Creation */}
        <div className="flex flex-col sm:flex-row gap-2 w-full md:w-auto">
          
          <button
            onClick={() => setIsAddOpen(true)}
            className="bg-slate-800 text-white hover:bg-slate-900 transition-colors text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-1.5 justify-center cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Nueva Audiencia / Reunión
          </button>
        </div>
      </div>

      {false && (
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4" id="google-calendar-integration-box">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="bg-blue-50 text-blue-600 p-2.5 rounded-xl border border-blue-100 flex items-center justify-center">
                <Smartphone className="w-5 h-5 text-blue-600 shrink-0" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-slate-850">Sincronización Automática (Google Calendar)</h3>
                  {googleToken ? (
                    <span className="bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-100 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                      Sincronizador Conectado
                    </span>
                  ) : (
                    <span className="bg-slate-100 text-slate-500 text-[10px] font-medium px-2 py-0.5 rounded-full border border-slate-200/55">
                      Modo Manual .ICS
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-0.5">Sincroniza y agenda de forma directa cada cita u audiencia de alta dirección en el calendario de tu smartphone.</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
              {googleToken ? (
                <>
                  <button
                    onClick={handleSyncAllGCal}
                    disabled={isSyncingAll}
                    className="bg-blue-650 hover:bg-blue-700 text-white transition-colors text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-xs"
                    title="Guardar toda la vista filtrada en Google Calendar"
                  >
                    {isSyncingAll ? (
                      <>
                        <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        <span>Sincronizando...</span>
                      </>
                    ) : (
                      <span>Sincronizar agenda móvil completa</span>
                    )}
                  </button>
                  <button
                    onClick={handleDisconnectGoogleCalendar}
                    className="bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-755 border border-slate-200 transition-colors text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer"
                  >
                    Desconectar
                  </button>
                </>
              ) : (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                  <button
                    onClick={() => setShowConfigId(!showConfigId)}
                    className="bg-white hover:bg-slate-50 text-slate-650 border border-slate-200 text-xs font-semibold px-3 py-2 rounded-lg text-center cursor-pointer"
                  >
                    {showConfigId ? 'Ocultar Opciones' : 'Configurar Client ID'}
                  </button>
                  <button
                    onClick={handleConnectGoogleCalendar}
                    className="bg-blue-600 text-white hover:bg-blue-700 transition-all text-xs font-bold px-4 py-2 rounded-lg text-center flex items-center gap-1.5 justify-center cursor-pointer shadow-xs"
                  >
                    <Smartphone className="w-4 h-4 shrink-0 text-blue-200" />
                    Conectar Google Calendar móvil
                  </button>
                </div>
              )}
            </div>
          </div>

          {showSyncSuccessAlert && (
            <div className="bg-emerald-50 text-emerald-800 text-xs p-3 rounded-lg border border-emerald-200 flex items-center gap-2 animate-fade-in">
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Evento <strong>"{showSyncSuccessAlert}"</strong> sincronizado exitosamente con tu Google Calendar.</span>
            </div>
          )}

          {syncErrorMessage && (
            <div className="bg-red-50 text-red-800 text-xs p-3 rounded-lg border border-red-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-650 shrink-0" />
              <span>Atención: {syncErrorMessage}</span>
            </div>
          )}

          {showConfigId && (
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3.5 text-xs text-slate-600">
              <div className="space-y-1.5">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">OAuth 2.0 Client ID (Google Console)</label>
                <input
                  type="text"
                  value={googleClientId}
                  onChange={e => setGoogleClientId(e.target.value)}
                  placeholder="Ingresar Client ID de Google Cloud Console"
                  className="w-full text-xs bg-white border border-slate-200 rounded-lg px-3 py-2 font-mono outline-hidden focus:border-blue-400"
                />
                <p className="text-[10px] text-slate-400">
                  La consola ya viene provista con un Client ID para pruebas pre-autorizado. Para conectar la consola con un entorno gubernamental o corporativo específico, ingresa tu Client ID y presiona 'Conectar'.
                </p>
              </div>
              <div className="border-t border-slate-200 pt-2.5 text-[11px] text-slate-500 leading-relaxed space-y-1">
                <p className="font-semibold text-slate-700">Pasos breves para configurar integración sin limitaciones:</p>
                <ul className="list-disc pl-4 space-y-0.5">
                  <li>Ve a <a href="https://console.cloud.google.com/" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Google Cloud Console</a> e ingresa con tu cuenta corporativa.</li>
                  <li>Habilita el <strong>"Google Calendar API"</strong> en la biblioteca de APIs.</li>
                  <li>Ve a <strong>Credenciales &gt; Crear Credenciales &gt; ID de cliente de OAuth</strong> (tipo: <em>Aplicación Web</em>).</li>
                  <li>Agrega como Origen de JavaScript Autorizado: <code className="bg-slate-150 px-1 py-0.2 rounded font-mono text-[10px] text-slate-800">{window.location.origin}</code></li>
                  <li>¡Listo! Copia el Client ID generado y pégalo arriba para tener sincronización completa ilimitada.</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Grid Filter classification */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-xs" id="calendar-selectors">
        <div>
          <label className="block text-[10px] font-mono font-medium text-slate-400 uppercase mb-1">Rango Teórico de Fecha</label>
          <div className="flex gap-1 bg-slate-105 p-0.5 rounded-lg border border-slate-200">
            {['Todas', 'Hoy', 'Semana'].map(d => (
              <button
                key={d}
                onClick={() => setFilterDate(d)}
                className={`flex-1 text-center py-1 rounded text-xs font-medium transition-all ${
                  filterDate === d ? 'bg-white text-slate-800 shadow-2xs border border-slate-200/50' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-mono font-medium text-slate-400 uppercase mb-1">Prioridad de Evento</label>
          <select
            value={filterPriority}
            onChange={e => setFilterPriority(e.target.value)}
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-hidden focus:bg-white"
          >
            <option value="Todas">Todas las Prioridades</option>
            <option value="Alta">Prioridad Alta</option>
            <option value="Media">Prioridad Media</option>
            <option value="Baja">Prioridad Baja</option>
          </select>
        </div>

        <div>
          <label className="block text-[10px] font-mono font-medium text-slate-400 uppercase mb-1">Estado Confirmación</label>
          <select
            value={filterEstado}
            onChange={e => setFilterEstado(e.target.value)}
            className="w-full text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 focus:outline-hidden focus:bg-white"
          >
            <option value="Todos">Todos los Estados</option>
            <option value="Confirmada">Confirmadas</option>
            <option value="Pendiente">Pendientes</option>
            <option value="Cancelada">Canceladas</option>
          </select>
        </div>
      </div>

      {/* Main List Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="calendar-grid">
        
        {/* Main Event timeline cards */}
        <div className="lg:col-span-2 space-y-4" id="calendar-timeline">
          {filteredEvents.map(event => {
            const isToday = event.fecha === '2026-06-03';
            
            return (
              <div 
                key={event.id}
                className={`bg-white rounded-xl border p-5 shadow-xs relative overflow-hidden transition-all hover:shadow-sm ${
                  isToday ? 'border-amber-200 bg-amber-50/10' : 'border-slate-200'
                }`}
              >
                {/* Visual marker */}
                <div className={`absolute top-0 bottom-0 left-0 w-1.5 ${
                  event.prioridad === 'Alta' ? 'bg-red-500' :
                  event.prioridad === 'Media' ? 'bg-amber-400' : 'bg-slate-350'
                }`} />

                {/* Header info */}
                <div className="flex flex-wrap justify-between items-start gap-2 pl-2">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-mono font-semibold text-slate-400">
                      {event.fecha}
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="flex items-center gap-1 text-slate-500 font-medium">
                      <Clock className="w-3.5 h-3.5" />
                      {event.hora_inicio} - {event.hora_fin}
                    </span>
                  </div>

                  <div className="flex gap-1.5">
                    <span className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded ${
                      event.estado === 'Confirmada' ? 'bg-emerald-100 text-emerald-800' :
                      event.estado === 'Cancelada' ? 'bg-red-100 text-red-800' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {event.estado}
                    </span>
                    <span className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded ${
                      event.prioridad === 'Alta' ? 'bg-red-50 text-red-700 border border-red-100' : 'bg-slate-100 text-slate-600'
                    }`}>
                      Prioridad {event.prioridad}
                    </span>
                  </div>
                </div>

                {/* Title & Description */}
                <div className="mt-3 pl-2 space-y-1.5">
                  <h3 className="text-sm font-bold text-slate-800 flex flex-wrap items-center gap-2">
                    <span>{event.titulo}</span>
                    {syncStatuses[event.id] === 'success' && (
                      <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100 flex items-center gap-1 leading-none shrink-0" title="Sincronizado vía API con Google Calendar">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> G-CAL
                      </span>
                    )}
                    {syncStatuses[event.id] === 'syncing' && (
                      <span className="text-[10px] font-medium text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100 flex items-center gap-1 leading-none shrink-0 animate-pulse">
                        <div className="w-1.5 h-1.5 border border-blue-500 border-t-transparent rounded-full animate-spin shrink-0"></div>
                        Enlazando...
                      </span>
                    )}
                    {syncStatuses[event.id] === 'error' && (
                      <span className="text-[10px] font-bold text-red-600 bg-red-50 px-1.5 py-0.5 rounded border border-red-100 flex items-center gap-1 leading-none shrink-0 animate-bounce" title="Revisar credenciales o vencimiento">
                        Error G-Cal
                      </span>
                    )}
                  </h3>
                  {event.descripcion && (
                    <p className="text-xs text-slate-600 leading-relaxed font-normal">{event.descripcion}</p>
                  )}
                </div>

                {/* Location and Attendees info */}
                <div className="mt-4 pt-3 border-t border-slate-100 pl-2 grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-slate-500/90 font-medium">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{event.lugar}</span>
                  </div>
                  
                  {event.participantes && event.participantes.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">Participantes: {event.participantes.join(', ')}</span>
                    </div>
                  )}
                </div>

                {/* Operations Actions drawer */}
                <div className="mt-4 pt-3 border-t border-[#F1F5F9] pl-2 flex flex-col sm:flex-row justify-between items-center gap-3.5 text-xs relative" id={`actions-${event.id}`}>
                  <span className="text-[10px] text-slate-400 font-mono">Agendado por: {event.creado_por}</span>
                  
                  <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
                    
                    {/* Sync to Mobile Dropdown button */}
                    <div className="relative">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenShareId(openShareId === event.id ? null : event.id);
                        }}
                        className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-1 rounded font-semibold text-[11px] transition-all cursor-pointer border border-slate-200/30"
                        title="Acoplar este evento a su celular"
                      >
                        <Smartphone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span>Sincronizar Celular</span>
                      </button>

                      {openShareId === event.id && (
                        <>
                          <div 
                            className="fixed inset-0 z-30" 
                            onClick={() => setOpenShareId(null)} 
                          />
                          <div className="absolute right-0 bottom-full mb-2 bg-[#0F172A] border border-[#1E293B] p-1.5 rounded-xl shadow-2xl w-48 z-40 space-y-0.5 text-left text-slate-300">
                            <p className="text-[9px] font-mono font-bold text-amber-500 uppercase tracking-wider px-2 py-1.5 border-b border-slate-800 leading-none">Guardar Evento</p>
                            
                            {googleToken && (
                              <button 
                                onClick={() => {
                                  handleSyncIndividualEvent(event);
                                  setOpenShareId(null);
                                }}
                                className="w-full text-left flex items-center gap-2 px-2.5 py-2 text-[11px] font-semibold hover:bg-emerald-950/40 text-emerald-300 hover:text-emerald-100 rounded-lg transition-colors cursor-pointer"
                              >
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0"></span>
                                <span>Sincronizar Directo API</span>
                              </button>
                            )}

                            <a 
                              href={getGoogleCalendarUrl(event)}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => setOpenShareId(null)}
                              className="flex items-center gap-2 px-2.5 py-2 text-[11px] font-medium hover:bg-[#1E293B] rounded-lg text-slate-300 hover:text-white transition-colors"
                            >
                              <ExternalLink className="w-3 h-3 text-blue-400 shrink-0" />
                              <span>Enlace a Google Calendar</span>
                            </a>
 
                            <button 
                              onClick={() => {
                                handleExportSingleToICS(event);
                                setOpenShareId(null);
                              }}
                              className="w-full text-left flex items-center gap-2 px-2.5 py-2 text-[11px] font-medium hover:bg-[#1E293B] rounded-lg text-slate-300 hover:text-white transition-colors cursor-pointer"
                            >
                              <Download className="w-3 h-3 text-amber-400 shrink-0" />
                              <span>Formatos Apple / Outlook</span>
                            </button>
                          </div>
                        </>
                      )}
                    </div>

                    {event.estado !== 'Confirmada' && (
                      <button
                        onClick={() => handleUpdateStatus(event.id, 'Confirmada')}
                        className="flex-1 sm:flex-initial bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded font-semibold text-[11px] flex items-center justify-center gap-1 transition-all cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        Confirmar
                      </button>
                    )}
                    {event.estado !== 'Cancelada' && (
                      <button
                        onClick={() => setConfirmModal({
                          isOpen: true,
                          activityId: event.id,
                          activityTitle: event.titulo,
                          actionType: 'cancel'
                        })}
                        className="flex-1 sm:flex-initial bg-red-50 hover:bg-red-100 text-red-800 border border-red-200 px-2.5 py-1 rounded font-semibold text-[11px] flex items-center justify-center gap-1 transition-all cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                        Cancelar
                      </button>
                    )}
                    
                    {/* Soft Delete */}
                    <button
                      onClick={() => setConfirmModal({
                        isOpen: true,
                        activityId: event.id,
                        activityTitle: event.titulo,
                        actionType: 'delete'
                      })}
                      className="text-rose-600 hover:text-red-700 hover:bg-rose-50 border border-rose-200/50 p-1 rounded hover:scale-105 transition-all text-xs cursor-pointer"
                      title="Eliminar lógicamente"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

              </div>
            );
          })}

          {filteredEvents.length === 0 && (
            <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-400 text-sm">
              <Calendar className="w-8 h-8 text-slate-350 mx-auto mb-2" />
              <span>No se encontraron reuniones programadas para este filtro de fecha.</span>
            </div>
          )}
        </div>

        {/* Right Info Box: Regional Protocol Guidelines */}
        <div className="space-y-4" id="calendar-meta-info">
          
          <div className="bg-slate-900 text-rose-100 p-5 rounded-xl border border-slate-800 space-y-3" id="governor-protocol">
            <h3 className="text-xs font-mono font-bold tracking-wider text-amber-400 uppercase flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              PROTOCOLO DE SEGURIDAD EN AGENDA
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed font-normal">
              De acuerdo con las Directivas de Integridad Regional, las audiencias con el Gobernador deben cumplir:
            </p>
            <ul className="list-disc pl-4 space-y-1.5 text-[11px] text-slate-400">
              <li>Tener un expediente de referencia en el sistema de Trámites.</li>
              <li>Contar con opinión previa del Asesor Técnico o Legal si se discuten asignaciones presupuestales.</li>
              <li>Estar debidamente confirmada con copia al Gerente General para el descargo respectivo.</li>
            </ul>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-3" id="todays-summary">
            <h3 className="text-xs font-mono font-bold text-slate-500 uppercase">Resumen del Estado de la Agenda</h3>
            <div className="space-y-2 text-xs text-slate-600">
              <div className="flex justify-between">
                <span>Total Actividades Programadas:</span>
                <span className="font-semibold text-slate-800">{agenda.length}</span>
              </div>
              <div className="flex justify-between">
                <span>Confirmadas:</span>
                <span className="font-semibold text-emerald-600">{agenda.filter(a => a.estado === 'Confirmada').length}</span>
              </div>
              <div className="flex justify-between">
                <span>Pendientes:</span>
                <span className="font-semibold text-amber-600">{agenda.filter(a => a.estado === 'Pendiente').length}</span>
              </div>
            </div>
          </div>

          {false && (
            <div className="bg-amber-50 border border-amber-200 p-5 rounded-xl space-y-3" id="mobile-sync-guide">
              <h3 className="text-xs font-mono font-bold text-[#92400E] uppercase flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-amber-600 shrink-0" />
                Sincronización con tu Celular
              </h3>
              <p className="text-xs text-amber-800 leading-relaxed font-normal">
                Esta consola permite acoplar de forma rápida la agenda oficial de alta dirección al calendario nativo de cualquier celular (iPhone, Android, Outlook, etc.):
              </p>
              <div className="space-y-3 text-[11px] text-amber-900/90 font-normal">
                <div className="flex gap-2">
                  <span className="font-mono font-bold shrink-0 text-amber-700 bg-amber-100 w-5 h-5 rounded-full flex items-center justify-center text-[10px]">1</span>
                  <div>
                    <span className="font-bold">Calendario Completo:</span> Usa el botón superior de <strong className="text-amber-950 font-semibold">"Exportar agenda (.ics)"</strong> para descargar todas las citas válidas en un único archivo compatible.
                  </div>
                </div>
                <div className="flex gap-2">
                  <span className="font-mono font-bold shrink-0 text-amber-700 bg-amber-100 w-5 h-5 rounded-full flex items-center justify-center text-[10px]">2</span>
                  <div>
                    <span className="font-bold">Acceso Directo Individual:</span> Abre el menú <strong className="text-amber-950 font-semibold">"Sincronizar Celular"</strong> de la cita que desees para añadirla directamente a Google Calendar o descargar su llavero iCal.
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>

      </div>

      {/* MODAL: Creation of meeting/activity */}
      {isAddOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" id="modal-event">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 duration-100">
            <div className="bg-slate-900 text-white px-5 py-3.5 flex justify-between items-center">
              <h3 className="text-sm font-semibold flex items-center gap-1.5">
                <Calendar className="w-4.5 h-4.5 text-amber-55" />
                Agendar Nueva Audiencia del Despacho
              </h3>
              <button onClick={() => setIsAddOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddEvent} className="p-5 space-y-4">
              
              {/* Quick Presets / Plantillas */}
              <div className="bg-amber-50/55 p-3 rounded-lg border border-amber-200/65">
                <span className="block text-[10px] font-mono font-bold text-amber-800 uppercase tracking-wider mb-2">⚡ Autocompletado Rápido (Toca para cargar plantilla)</span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setNewTitle('Reunión de Coordinación de Despacho');
                      setNewDesc('Coordinaciones regulares con gerencias de línea.');
                      setNewLugar('Despacho de Gobernación');
                      setNewPrioridad('Media');
                      setNewParticipantes('Gobernador, Gerente General');
                    }}
                    className="bg-white hover:bg-amber-100/50 text-slate-700 border border-amber-200 text-[10px] font-semibold px-2 py-1 rounded cursor-pointer transition-all"
                  >
                    🤝 Coordinación
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNewTitle('Mesa de Trabajo Gubernamental');
                      setNewDesc('Reunión técnica o pliego petitorio urgente.');
                      setNewLugar('Sala de Acuerdos GREG');
                      setNewPrioridad('Alta');
                      setNewParticipantes('Gobernador, Asesores de Alta Dirección, Mesa Técnica');
                    }}
                    className="bg-white hover:bg-amber-100/50 text-slate-700 border border-amber-200 text-[10px] font-semibold px-2 py-1 rounded cursor-pointer transition-all"
                  >
                    ⚖️ Mesa Técnica
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNewTitle('Audiencia Pública con Delegación');
                      setNewDesc('Atención directa y priorizada a delegaciones de la sociedad civil y alcaldes.');
                      setNewLugar('Despacho de Gobernación');
                      setNewPrioridad('Media');
                      setNewParticipantes('Gobernador, Alcaldes, Representantes Civiles');
                    }}
                    className="bg-white hover:bg-amber-100/50 text-slate-700 border border-amber-200 text-[10px] font-semibold px-2 py-1 rounded cursor-pointer transition-all"
                  >
                    🗣️ Audiencia Pública
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNewTitle('Supervisión de Obra en Campo');
                      setNewDesc('Inspección in situ de avance de proyectos de inversión regional.');
                      setNewLugar('Visita de Campo (Obras)');
                      setNewPrioridad('Baja');
                      setNewParticipantes('Gobernador, Gerente Regional de Infraestructura, Ingeniero Supervisor');
                    }}
                    className="bg-white hover:bg-amber-100/50 text-slate-700 border border-amber-200 text-[10px] font-semibold px-2 py-1 rounded cursor-pointer transition-all"
                  >
                    🚧 Supervisión Campo
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold text-slate-500 uppercase mb-1">Título de la Actividad / Reunión *</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  placeholder="Ej: Mesa de Concertación sobre Lucha contra Heladas..."
                  required
                  className="w-full text-xs bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-slate-800"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold text-slate-500 uppercase mb-1">Decripción / Agenda a tratar</label>
                <textarea
                  value={newDesc}
                  onChange={e => setNewDesc(e.target.value)}
                  placeholder="Temas principales, pliego petitorio del expediente asociado, etc..."
                  rows={2}
                  className="w-full text-xs bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-slate-800"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-mono font-bold text-slate-500 uppercase mb-1">Fecha de la Cita *</label>
                  <input
                    type="date"
                    value={newFecha}
                    onChange={e => setNewFecha(e.target.value)}
                    required
                    className="w-full text-xs bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold text-slate-500 uppercase mb-1">Hora Inicio *</label>
                  <input
                    type="time"
                    value={newInicio}
                    onChange={e => setNewInicio(e.target.value)}
                    required
                    className="w-full text-xs bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold text-slate-500 uppercase mb-1">Hora Fin *</label>
                  <input
                    type="time"
                    value={newFin}
                    onChange={e => setNewFin(e.target.value)}
                    required
                    className="w-full text-xs bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-mono font-bold text-slate-500 uppercase mb-1">Lugar de Reunión *</label>
                  <input
                    type="text"
                    value={newLugar}
                    onChange={e => setNewLugar(e.target.value)}
                    placeholder="Sede Central, Auditorio..."
                    required
                    className="w-full text-xs bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-slate-800"
                  />
                  {/* Quick Locations Select Row */}
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    <button
                      type="button"
                      onClick={() => setNewLugar('Despacho de Gobernación')}
                      className={`text-[9px] px-1.5 py-0.5 rounded border transition-colors cursor-pointer ${
                        newLugar === 'Despacho de Gobernación' 
                          ? 'bg-amber-100 text-amber-800 border-amber-300 font-semibold' 
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      🚪 Despacho
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewLugar('Sala de Acuerdos GREG')}
                      className={`text-[9px] px-1.5 py-0.5 rounded border transition-colors cursor-pointer ${
                        newLugar === 'Sala de Acuerdos GREG' 
                          ? 'bg-amber-100 text-amber-800 border-amber-300 font-semibold' 
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      🤝 Sala Acuerdos
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewLugar('Virtual (Sesión Meet / Zoom)')}
                      className={`text-[9px] px-1.5 py-0.5 rounded border transition-colors cursor-pointer ${
                        newLugar === 'Virtual (Sesión Meet / Zoom)' 
                          ? 'bg-amber-100 text-amber-800 border-amber-300 font-semibold' 
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      💻 Virtual
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewLugar('Visita de Campo (Obras)')}
                      className={`text-[9px] px-1.5 py-0.5 rounded border transition-colors cursor-pointer ${
                        newLugar === 'Visita de Campo (Obras)' 
                          ? 'bg-amber-100 text-amber-800 border-amber-300 font-semibold' 
                          : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      🚧 Campo
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-mono font-bold text-slate-500 uppercase mb-1">Nivel Prioridad</label>
                  <select
                    value={newPrioridad}
                    onChange={e => setNewPrioridad(e.target.value as any)}
                    className="w-full text-xs bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:outline-hidden"
                  >
                    <option value="Alta">🔴 Alta (Máximo Nivel)</option>
                    <option value="Media">🟡 Media (Trámite Normal)</option>
                    <option value="Baja">🟢 Baja (Protocolar)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-mono font-bold text-slate-500 uppercase mb-1">Participantes (Separar por comas)</label>
                <input
                  type="text"
                  value={newParticipantes}
                  onChange={e => setNewParticipantes(e.target.value)}
                  placeholder="Gobernador, Gerente Regional de Presupuesto, Dr. Juan Pérez..."
                  className="w-full text-xs bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:outline-hidden focus:ring-1 focus:ring-slate-800"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded font-semibold cursor-pointer transition-colors"
                >
                  Confirmar en Agenda
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIRMATION DIALOG FOR DELETE / CANCEL */}
      {confirmModal && confirmModal.isOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-fade-in" id="confirm-delete-dialog">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-sm w-full overflow-hidden p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="bg-rose-50 text-rose-600 p-2 rounded-full flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1.5 w-full">
                <h3 className="text-sm font-bold text-slate-900 leading-tight">
                  {confirmModal.actionType === 'cancel' ? '¿Confirmar cancelación?' : '¿Confirmar eliminación?'}
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  ¿Está seguro de que desea {confirmModal.actionType === 'cancel' ? 'cancelar' : 'eliminar permanentemente'} esta actividad?
                </p>
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-xs text-slate-700 font-medium break-words mt-2">
                  {confirmModal.activityTitle}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 text-xs font-semibold px-3 py-1.5 rounded-lg cursor-pointer transition-colors"
              >
                Volver
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirmModal.actionType === 'cancel') {
                    handleUpdateStatus(confirmModal.activityId, 'Cancelada');
                  } else {
                    onSoftDelete(confirmModal.activityId);
                  }
                  setConfirmModal(null);
                }}
                className="bg-rose-600 text-white hover:bg-rose-700 text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer transition-colors"
                id="confirm-action-btn"
              >
                Sí, {confirmModal.actionType === 'cancel' ? 'Cancelar Cita' : 'Eliminar de Agenda'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
