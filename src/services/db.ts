/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { createClient } from '@supabase/supabase-js';
import { 
  Documento, 
  AgendaActividad, 
  FiltroTecnicoLegal, 
  SeguimientoPolitico, 
  HistorialTurnos 
} from '../types';

// Supabase Environment variables
const supabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL || '';
const supabaseAnonKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || '';

// Initialize real client if keys are available
export const supabase = supabaseUrl && supabaseAnonKey 
  ? createClient(supabaseUrl, supabaseAnonKey) 
  : null;

// Mock Seed Data for Local Storage Mode
const MOCK_DOCUMENTOS: Documento[] = [
  {
    id: 'doc-101',
    numero_documento: 'EXP-2026-6410',
    remitente: 'Sindicato Único de Trabajadores en Educación (SUTE)',
    asunto: 'Solicitud de Aumento Presupuestal Extraordinario para Escuelas Rurales altoandinas del sector sur',
    fecha_registro: '2026-05-31T08:30:00Z',
    plazo_dias: 5,
    fecha_limite: '2026-06-05T08:30:00Z',
    area_actual: 'Asesoria Legal',
    prioridad: 'Alta',
    estado: 'En Filtro',
    creado_por: 'Operador Trámites',
    asociado_a_agenda: true,
    deleted_at: null
  },
  {
    id: 'doc-102',
    numero_documento: 'EXP-2026-9022',
    remitente: 'Ministerio de Transportes y Comunicaciones (MTC)',
    asunto: 'Adenda Nº 3 Convenio de Co-ejecución de Vías - Tramo II - Carretera de Integración Interprovincial',
    fecha_registro: '2026-06-01T10:15:00Z',
    plazo_dias: 15,
    fecha_limite: '2026-06-16T10:15:00Z',
    area_actual: 'Mesa de Partes',
    prioridad: 'Alta',
    estado: 'Pendiente',
    creado_por: 'Operador Trámites',
    asociado_a_agenda: false,
    deleted_at: null
  },
  {
    id: 'doc-103',
    numero_documento: 'EXP-2026-1185',
    remitente: 'Frente de Defensa del Territorio y Medio Ambiente - Quilca-Sur',
    asunto: 'Memorial de Oposición Rotunda a Concesión Técnica Minera en Cabecera de Cuenca Quilca-Sur',
    fecha_registro: '2026-05-24T14:20:00Z',
    plazo_dias: 10,
    fecha_limite: '2026-06-03T14:20:00Z', // Expira hoy según hora actual 2026-06-03
    area_actual: 'Asesoria Tecnica',
    prioridad: 'Alta',
    estado: 'En Filtro',
    creado_por: 'Operador Trámites',
    asociado_a_agenda: true,
    deleted_at: null
  },
  {
    id: 'doc-104',
    numero_documento: 'EXP-2026-4402',
    remitente: 'Gerencia Regional de Infraestructura',
    asunto: 'Informe Técnico para Solicitud de Ampliación de Plazo de Obra Nº 04 - Hospital de Apoyo Nivel II',
    fecha_registro: '2026-05-29T11:45:00Z',
    plazo_dias: 12,
    fecha_limite: '2026-06-10T11:45:00Z',
    area_actual: 'Gerencia General',
    prioridad: 'Media',
    estado: 'Derivado',
    creado_por: 'Operador Trámites',
    asociado_a_agenda: false,
    deleted_at: null
  },
  {
    id: 'doc-105',
    numero_documento: 'EXP-2026-0044',
    remitente: 'Oficina Regional de Abastecimiento',
    asunto: 'Requerimiento Consolidado de Insumos y Equipamiento Médico de Emergencia - Redes de Salud',
    fecha_registro: '2026-05-15T09:00:00Z',
    plazo_dias: 20,
    fecha_limite: '2026-06-04T09:00:00Z',
    area_actual: 'Archivo',
    prioridad: 'Baja',
    estado: 'Concluido',
    creado_por: 'Operador Trámites',
    asociado_a_agenda: false,
    deleted_at: null
  }
];

const MOCK_AGENDA: AgendaActividad[] = [
  {
    id: 'ev-1',
    titulo: 'Mesa de Diálogo sobre Pliego Sindical de Educación',
    descripcion: 'Reunión presencial de Alta Dirección con dirigentes del SUTE para evaluar el EXP-2026-6410 del aumento de presupuesto docente de colegios rurales.',
    fecha: '2026-06-03', // Hoy
    hora_inicio: '10:00',
    hora_fin: '12:30',
    lugar: 'Sala de Acuerdos - Gerencia General Regional',
    participantes: ['Gobernador Regional', 'Gerente General', 'Asesor Legal', 'Dirigente Regional SUTE'],
    prioridad: 'Alta',
    estado: 'Confirmada',
    creado_por: 'Operador Agenda',
    deleted_at: null
  },
  {
    id: 'ev-2',
    titulo: 'Sesión Extraordinaria de Consejo de Coordinación y Concertación Regional (CCCR)',
    descripcion: 'Discusión y validación de adendas con el MTC para el tramo interprovincial de la red regional (Conexo a EXP-2026-9022).',
    fecha: '2026-06-04', // Mañana
    hora_inicio: '09:00',
    hora_fin: '11:00',
    lugar: 'Auditorio Central del Gobierno Regional',
    participantes: ['Gobernador Regional', 'Gerente Regional de Infraestructura', 'Alcaldes Provinciales', 'Terceros MTC'],
    prioridad: 'Media',
    estado: 'Confirmada',
    creado_por: 'Operador Agenda',
    deleted_at: null
  },
  {
    id: 'ev-3',
    titulo: 'Audiencia Técnica de Crisis - Comunarios de Quilca-Sur',
    descripcion: 'Atención especial de emergencia por memorial en mesa de partes EXP-2026-1185 que detalla la movilización del frente campesino en contra de las concesiones rurales.',
    fecha: '2026-06-03', // Hoy por la tarde
    hora_inicio: '15:00',
    hora_fin: '17:00',
    lugar: 'Despacho de Gobernación',
    participantes: ['Gobernador Regional', 'Asesor Técnico', 'Gerente Regional de Energía y Minas', 'Presidente del Frente Quilca'],
    prioridad: 'Alta',
    estado: 'Pendiente',
    creado_por: 'Operador Agenda',
    deleted_at: null
  }
];

const MOCK_FILTROS: FiltroTecnicoLegal[] = [
  {
    id: 'fl-1',
    documento_id: 'doc-101',
    viabilidad_tecnica: true,
    presupuesto_aprobado: false, // "Observado"
    compatibilidad_normativa: true,
    comentarios_legales: 'El convenio propuesto se ajusta al marco legal de la Ley de Gobiernos Regionales. No colisiona con normas nacionales, sin embargo requiere la ratificación presupuestal.',
    comentarios_tecnicos: 'Técnicamente viable y urgente para cerrar brecha de deserción rural. Sin embargo, no se cuenta con asignación libre en el PIA regional; requiere transferencia de Hacienda.',
    firma_evaluador: 'Dr. Alberto Rivera (Asesor Legal)',
    fecha_evaluacion: '2026-06-02T16:00:00Z',
    estado_filtro: 'Observado',
    deleted_at: null
  },
  {
    id: 'fl-2',
    documento_id: 'doc-103',
    viabilidad_tecnica: false, // Conflicto técnico
    presupuesto_aprobado: true,
    compatibilidad_normativa: false, // Colisión con ordenamiento territorial local
    comentarios_legales: 'Existe colisión jurídica indirecta dado que el área de concesión solapa con la Ordenanza de Preservación Acuífera Distrital Nº 012-2024-MPH.',
    comentarios_tecnicos: 'Inviable sin un estudio hidrogeológico previo. Existe altísima fricción social y técnica que podría suspender el proyecto de drenaje de la subcuenca.',
    firma_evaluador: 'Ing. Carlos Medina (Asesor Técnico)',
    fecha_evaluacion: '2026-06-02T11:20:00Z',
    estado_filtro: 'Rechazado',
    deleted_at: null
  }
];

const MOCK_SEGUIMIENTO_POLITICO: SeguimientoPolitico[] = [
  {
    id: 'pol-1',
    asociado_tipo: 'documento',
    asociado_id: 'doc-103',
    titulo_asoc: 'EXP-2026-1185 (Frente de Defensa Quilca-Sur)',
    nivel_conflicto: 'Crítico',
    importancia_politica: 'Alta',
    alerta_prensa: true,
    recomendaciones_gobernador: 'RIESGO EXTREMO DE PARALIZACIÓN. Se recomienda al Gobernador suspender formalmente cualquier autorización preliminar de prospección en Quilca-Sur. Coordinar urgentemente con la Policía de Seguridad del Estado y entablar una Mesa de Diálogo hoy a las 3:00 PM. No dar entrevistas informales en radio local.',
    estado_seguimiento: 'Alerta Activa',
    deleted_at: null
  },
  {
    id: 'pol-2',
    asociado_tipo: 'documento',
    asociado_id: 'doc-101',
    titulo_asoc: 'EXP-2026-6410 (Pliego Docente del SUTE)',
    nivel_conflicto: 'Medio',
    importancia_politica: 'Media',
    alerta_prensa: true,
    recomendaciones_gobernador: 'Es viable firmar un acta de compromiso político de gestión de fondos ante el Ministerio de Economía. Evita firmar compromisos con dinero de canon regional, pues ya se encuentra comprometido. El Vocero del SUTE tiene ascendencia directa sobre el partido de oposición.',
    estado_seguimiento: 'En Monitoreo',
    deleted_at: null
  }
];

const MOCK_HISTORIAL: HistorialTurnos[] = [
  {
    id: 'h-1',
    documento_id: 'doc-101',
    area_origen: 'Mesa de Partes',
    area_destino: 'Asesoria Legal',
    observacion: 'Túrnese con extrema urgencia por tener plazo de reincidencia corto.',
    fecha_movimiento: '2026-05-31T09:00:00Z',
    usuario_nombre: 'Roxana Prado (Mesa de Partes)'
  },
  {
    id: 'h-2',
    documento_id: 'doc-103',
    area_origen: 'Mesa de Partes',
    area_destino: 'Asesoria Tecnia',
    observacion: 'Ingreso prioritario. Dirigentes exigen respuestas escritas o procederán a paros.',
    fecha_movimiento: '2026-05-24T15:00:00Z',
    usuario_nombre: 'Roxana Prado (Mesa de Partes)'
  }
];

// LocalStorage Helper functions
const loadLocalStorageData = <T>(key: string, dummySeed: T[]): T[] => {
  const data = localStorage.getItem(key);
  if (!data) {
    localStorage.setItem(key, JSON.stringify(dummySeed));
    return dummySeed;
  }
  return JSON.parse(data);
};

const saveLocalStorageData = <T>(key: string, data: T[]): void => {
  localStorage.setItem(key, JSON.stringify(data));
};

// Unified Database Provider
export const db = {
  // 1. REGIONAL DOCUMENTS (TRÁMITE DOCUMENTAL)
  documentos: {
    async list(): Promise<Documento[]> {
      if (supabase) {
        const { data, error } = await supabase
          .from('documentos')
          .select('*')
          .is('deleted_at', null)
          .order('fecha_registro', { ascending: false });
        if (error) throw error;
        return data as Documento[];
      } else {
        const list = loadLocalStorageData<Documento>('greg_documentos', MOCK_DOCUMENTOS);
        return list.filter(d => d.deleted_at === null);
      }
    },

    async create(newDoc: Omit<Documento, 'id' | 'deleted_at'>): Promise<Documento> {
      if (supabase) {
        const { data, error } = await supabase
          .from('documentos')
          .insert([{ ...newDoc, deleted_at: null }])
          .select()
          .single();
        if (error) throw error;
        return data as Documento;
      } else {
        const list = loadLocalStorageData<Documento>('greg_documentos', MOCK_DOCUMENTOS);
        const doc: Documento = {
          ...newDoc,
          id: 'doc-' + Date.now(),
          deleted_at: null
        };
        list.push(doc);
        saveLocalStorageData('greg_documentos', list);
        return doc;
      }
    },

    async update(id: string, updates: Partial<Documento>): Promise<Documento> {
      if (supabase) {
        const { data, error } = await supabase
          .from('documentos')
          .update(updates)
          .eq('id', id)
          .select()
          .single();
        if (error) throw error;
        return data as Documento;
      } else {
        const list = loadLocalStorageData<Documento>('greg_documentos', MOCK_DOCUMENTOS);
        const index = list.findIndex(d => d.id === id);
        if (index === -1) throw new Error('Documento no encontrado');
        list[index] = { ...list[index], ...updates };
        saveLocalStorageData('greg_documentos', list);
        return list[index];
      }
    },

    async softDelete(id: string): Promise<boolean> {
      if (supabase) {
        const { error } = await supabase
          .from('documentos')
          .update({ deleted_at: new Date().toISOString() })
          .eq('id', id);
        if (error) throw error;
        return true;
      } else {
        const list = loadLocalStorageData<Documento>('greg_documentos', MOCK_DOCUMENTOS);
        const index = list.findIndex(d => d.id === id);
        if (index === -1) return false;
        list[index].deleted_at = new Date().toISOString();
        saveLocalStorageData('greg_documentos', list);
        return true;
      }
    }
  },

  // 2. REGIONAL AGENDA (CALENDARIO DE AGENDA)
  agenda: {
    async list(): Promise<AgendaActividad[]> {
      if (supabase) {
        const { data, error } = await supabase
          .from('agenda_actividades')
          .select('*')
          .is('deleted_at', null)
          .order('fecha', { ascending: true })
          .order('hora_inicio', { ascending: true });
        if (error) throw error;
        return data as AgendaActividad[];
      } else {
        const list = loadLocalStorageData<AgendaActividad>('greg_agenda', MOCK_AGENDA);
        return list.filter(a => a.deleted_at === null);
      }
    },

    async create(newAct: Omit<AgendaActividad, 'id' | 'deleted_at'>): Promise<AgendaActividad> {
      if (supabase) {
        const { data, error } = await supabase
          .from('agenda_actividades')
          .insert([{ ...newAct, deleted_at: null }])
          .select()
          .single();
        if (error) throw error;
        return data as AgendaActividad;
      } else {
        const list = loadLocalStorageData<AgendaActividad>('greg_agenda', MOCK_AGENDA);
        const act: AgendaActividad = {
          ...newAct,
          id: 'ev-' + Date.now(),
          deleted_at: null
        };
        list.push(act);
        saveLocalStorageData('greg_agenda', list);
        return act;
      }
    },

    async update(id: string, updates: Partial<AgendaActividad>): Promise<AgendaActividad> {
      if (supabase) {
        const { data, error } = await supabase
          .from('agenda_actividades')
          .update(updates)
          .eq('id', id)
          .select()
          .single();
        if (error) throw error;
        return data as AgendaActividad;
      } else {
        const list = loadLocalStorageData<AgendaActividad>('greg_agenda', MOCK_AGENDA);
        const index = list.findIndex(a => a.id === id);
        if (index === -1) throw new Error('Actividad de agenda no encontrada');
        list[index] = { ...list[index], ...updates };
        saveLocalStorageData('greg_agenda', list);
        return list[index];
      }
    },

    async softDelete(id: string): Promise<boolean> {
      if (supabase) {
        const { error } = await supabase
          .from('agenda_actividades')
          .update({ deleted_at: new Date().toISOString() })
          .eq('id', id);
        if (error) throw error;
        return true;
      } else {
        const list = loadLocalStorageData<AgendaActividad>('greg_agenda', MOCK_AGENDA);
        const index = list.findIndex(a => a.id === id);
        if (index === -1) return false;
        list[index].deleted_at = new Date().toISOString();
        saveLocalStorageData('greg_agenda', list);
        return true;
      }
    }
  },

  // 3. TECHNICAL-LEGAL ASSESSMENT (FILTRO TÉCNICO LEGAL)
  filtros: {
    async list(): Promise<FiltroTecnicoLegal[]> {
      if (supabase) {
        const { data, error } = await supabase
          .from('filtros_tecnico_legal')
          .select('*')
          .is('deleted_at', null);
        if (error) throw error;
        return data as FiltroTecnicoLegal[];
      } else {
        const list = loadLocalStorageData<FiltroTecnicoLegal>('greg_filtros', MOCK_FILTROS);
        return list.filter(f => f.deleted_at === null);
      }
    },

    async upsert(documentoId: string, item: Omit<FiltroTecnicoLegal, 'id' | 'documento_id' | 'deleted_at'>): Promise<FiltroTecnicoLegal> {
      if (supabase) {
        const { data: existing } = await supabase
          .from('filtros_tecnico_legal')
          .select('*')
          .eq('documento_id', documentoId)
          .is('deleted_at', null);
        
        if (existing && existing.length > 0) {
          const { data, error } = await supabase
            .from('filtros_tecnico_legal')
            .update({ ...item })
            .eq('id', existing[0].id)
            .select()
            .single();
          if (error) throw error;
          return data as FiltroTecnicoLegal;
        } else {
          const { data, error } = await supabase
            .from('filtros_tecnico_legal')
            .insert([{ ...item, documento_id: documentoId, deleted_at: null }])
            .select()
            .single();
          if (error) throw error;
          return data as FiltroTecnicoLegal;
        }
      } else {
        const list = loadLocalStorageData<FiltroTecnicoLegal>('greg_filtros', MOCK_FILTROS);
        const index = list.findIndex(f => f.documento_id === documentoId && f.deleted_at === null);
        
        if (index !== -1) {
          list[index] = { ...list[index], ...item };
          saveLocalStorageData('greg_filtros', list);
          return list[index];
        } else {
          const newItem: FiltroTecnicoLegal = {
            ...item,
            id: 'fl-' + Date.now(),
            documento_id: documentoId,
            deleted_at: null
          };
          list.push(newItem);
          saveLocalStorageData('greg_filtros', list);
          return newItem;
        }
      }
    },

    async softDelete(id: string): Promise<boolean> {
      if (supabase) {
        const { error } = await supabase
          .from('filtros_tecnico_legal')
          .update({ deleted_at: new Date().toISOString() })
          .eq('id', id);
        if (error) throw error;
        return true;
      } else {
        const list = loadLocalStorageData<FiltroTecnicoLegal>('greg_filtros', MOCK_FILTROS);
        const index = list.findIndex(f => f.id === id);
        if (index !== -1) {
          list[index].deleted_at = new Date().toISOString();
          saveLocalStorageData('greg_filtros', list);
          return true;
        }
        return false;
      }
    }
  },

  // 4. POLITICAL FOLLOWUP DECK (SEGUIMIENTO POLÍTICO)
  seguimientoPolitico: {
    async list(): Promise<SeguimientoPolitico[]> {
      if (supabase) {
        const { data, error } = await supabase
          .from('seguimiento_politico')
          .select('*')
          .is('deleted_at', null);
        if (error) throw error;
        return data as SeguimientoPolitico[];
      } else {
        const list = loadLocalStorageData<SeguimientoPolitico>('greg_seg_politico', MOCK_SEGUIMIENTO_POLITICO);
        return list.filter(p => p.deleted_at === null);
      }
    },

    async upsert(asociadoId: string, item: Omit<SeguimientoPolitico, 'id' | 'asociado_id' | 'deleted_at'>): Promise<SeguimientoPolitico> {
      if (supabase) {
        const { data: existing } = await supabase
          .from('seguimiento_politico')
          .select('*')
          .eq('asociado_id', asociadoId)
          .is('deleted_at', null);
        
        if (existing && existing.length > 0) {
          const { data, error } = await supabase
            .from('seguimiento_politico')
            .update({ ...item })
            .eq('id', existing[0].id)
            .select()
            .single();
          if (error) throw error;
          return data as SeguimientoPolitico;
        } else {
          const { data, error } = await supabase
            .from('seguimiento_politico')
            .insert([{ ...item, asociado_id: asociadoId, deleted_at: null }])
            .select()
            .single();
          if (error) throw error;
          return data as SeguimientoPolitico;
        }
      } else {
        const list = loadLocalStorageData<SeguimientoPolitico>('greg_seg_politico', MOCK_SEGUIMIENTO_POLITICO);
        const index = list.findIndex(p => p.asociado_id === asociadoId && p.deleted_at === null);
        
        if (index !== -1) {
          list[index] = { ...list[index], ...item };
          saveLocalStorageData('greg_seg_politico', list);
          return list[index];
        } else {
          const newItem: SeguimientoPolitico = {
            ...item,
            id: 'pol-' + Date.now(),
            asociado_id: asociadoId,
            deleted_at: null
          };
          list.push(newItem);
          saveLocalStorageData('greg_seg_politico', list);
          return newItem;
        }
      }
    },

    async softDelete(id: string): Promise<boolean> {
      if (supabase) {
        const { error } = await supabase
          .from('seguimiento_politico')
          .update({ deleted_at: new Date().toISOString() })
          .eq('id', id);
        if (error) throw error;
        return true;
      } else {
        const list = loadLocalStorageData<SeguimientoPolitico>('greg_seg_politico', MOCK_SEGUIMIENTO_POLITICO);
        const index = list.findIndex(p => p.id === id);
        if (index === -1) return false;
        list[index].deleted_at = new Date().toISOString();
        saveLocalStorageData('greg_seg_politico', list);
        return true;
      }
    }
  },

  // 5. AUDIT HISTORY & MOVEMENT LOGS
  historial: {
    async getForDocument(documentId: string): Promise<HistorialTurnos[]> {
      if (supabase) {
        const { data, error } = await supabase
          .from('historial_turnos')
          .select('*')
          .eq('documento_id', documentId)
          .order('fecha_movimiento', { ascending: true });
        if (error) throw error;
        return data as HistorialTurnos[];
      } else {
        const list = loadLocalStorageData<HistorialTurnos>('greg_historial', MOCK_HISTORIAL);
        return list.filter(h => h.documento_id === documentId);
      }
    },

    async create(newMovement: Omit<HistorialTurnos, 'id'>): Promise<HistorialTurnos> {
      if (supabase) {
        const { data, error } = await supabase
          .from('historial_turnos')
          .insert([newMovement])
          .select()
          .single();
        if (error) throw error;
        return data as HistorialTurnos;
      } else {
        const list = loadLocalStorageData<HistorialTurnos>('greg_historial', MOCK_HISTORIAL);
        const mov: HistorialTurnos = {
          ...newMovement,
          id: 'h-' + Date.now()
        };
        list.push(mov);
        saveLocalStorageData('greg_historial', list);
        return mov;
      }
    }
  }
};
