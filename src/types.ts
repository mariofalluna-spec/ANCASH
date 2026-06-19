/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 
  | 'Gobernador' 
  | 'Gerente General' 
  | 'Asesor Legal' 
  | 'Asesor Técnico' 
  | 'Operador de Agenda' 
  | 'Operador de Trámites';

export interface User {
  id: string;
  nombre: string;
  rol: UserRole;
  cargo: string;
}

export interface Documento {
  id: string;
  numero_documento: string;
  remitente: string;
  asunto: string;
  fecha_registro: string;
  plazo_dias: number;
  fecha_limite: string;
  area_actual: 'Mesa de Partes' | 'Asesoria Legal' | 'Asesoria Tecnica' | 'Gerencia General' | 'Gobernacion' | 'Archivo';
  prioridad: 'Alta' | 'Media' | 'Baja';
  estado: 'Pendiente' | 'En Filtro' | 'Derivado' | 'Concluido';
  creado_por: string;
  asociado_a_agenda?: boolean;
  deleted_at: string | null; // Soft Delete
}

export interface AgendaActividad {
  id: string;
  titulo: string;
  descripcion: string;
  fecha: string;
  hora_inicio: string;
  hora_fin: string;
  lugar: string;
  participantes: string[];
  prioridad: 'Alta' | 'Media' | 'Baja';
  estado: 'Confirmada' | 'Pendiente' | 'Cancelada';
  creado_por: string;
  deleted_at: string | null; // Soft Delete
}

export interface FiltroTecnicoLegal {
  id: string;
  documento_id: string;
  viabilidad_tecnica: boolean; // "Análisis de Viabilidad"
  presupuesto_aprobado: boolean; // "Presupuesto Aprobado"
  compatibilidad_normativa: boolean; // "No Colisión de Normas"
  comentarios_legales: string;
  comentarios_tecnicos: string;
  firma_evaluador: string;
  fecha_evaluacion: string;
  estado_filtro: 'Aprobado' | 'Observado' | 'Rechazado' | 'Pendiente';
  deleted_at: string | null; // Soft Delete
}

export interface SeguimientoPolitico {
  id: string;
  asociado_tipo: 'documento' | 'agenda';
  asociado_id: string; // ID del documento u agenda relacionado
  titulo_asoc: string; // Título o número de referencia rápido
  nivel_conflicto: 'Bajo' | 'Medio' | 'Crítico'; // "Social Conflict Risk"
  importancia_politica: 'Alta' | 'Media' | 'Baja';
  alerta_prensa: boolean; // "Media alert status"
  recomendaciones_gobernador: string; // "Political advice or warning for Governor"
  estado_seguimiento: 'Estable' | 'En Monitoreo' | 'Alerta Activa' | 'Mitigado';
  deleted_at: string | null; // Soft Delete
}

// Historial de derivación y auditoría
export interface HistorialTurnos {
  id: string;
  documento_id: string;
  area_origen: string;
  area_destino: string;
  observacion: string;
  fecha_movimiento: string;
  usuario_nombre: string;
}
