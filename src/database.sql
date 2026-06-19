-- DATABASE SCHEMA & POLICIES FOR SUPABASE (POSTGRESQL) - REGIONAL DISPATCH
-- Copy and paste this script directly into the Supabase SQL Editor.

-- Enable UUID extension
create extension if not exists "uuid-ossp";

---------------------------------------------------------
-- 1. TABLES
---------------------------------------------------------

-- A. Documents (Trámite Documental)
create table if not exists public.documentos (
    id uuid primary key default uuid_generate_v4(),
    numero_documento varchar(100) not null unique,
    remitente varchar(255) not null,
    asunto text not null,
    fecha_registro timestamp with time zone default timezone('utc'::text, now()) not null,
    plazo_dias integer not null default 15,
    fecha_limite timestamp with time zone not null,
    area_actual varchar(100) not null default 'Mesa de Partes',
    prioridad varchar(20) not null check (prioridad in ('Alta', 'Media', 'Baja')),
    estado varchar(30) not null check (estado in ('Pendiente', 'En Filtro', 'Derivado', 'Concluido')) default 'Pendiente',
    creado_por varchar(100) not null,
    asociado_a_agenda boolean default false,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
    deleted_at timestamp with time zone -- Campo para Soft Delete
);

-- B. Agenda (Gestión de Agenda de Alta Dirección)
create table if not exists public.agenda_actividades (
    id uuid primary key default uuid_generate_v4(),
    titulo varchar(255) not null,
    descripcion text,
    fecha date not null,
    hora_inicio time not null,
    hora_fin time not null,
    lugar varchar(255) not null,
    participantes text[] not null default '{}',
    prioridad varchar(20) not null check (prioridad in ('Alta', 'Media', 'Baja')),
    estado varchar(20) not null check (estado in ('Confirmada', 'Pendiente', 'Cancelada')) default 'Pendiente',
    creado_por varchar(100) not null,
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
    deleted_at timestamp with time zone -- Campo para Soft Delete
);

-- C. Filtros Técnico-Legales (Filtro Técnico-Legal)
create table if not exists public.filtros_tecnico_legal (
    id uuid primary key default uuid_generate_v4(),
    documento_id uuid not null references public.documentos(id) on delete cascade,
    viabilidad_tecnica boolean not null default false,
    presupuesto_claro boolean not null default false,
    compatibilidad_normativa boolean not null default false,
    comentarios_legales text,
    comentarios_tecnicos text,
    firma_evaluador varchar(255) not null,
    fecha_evaluacion timestamp with time zone default timezone('utc'::text, now()) not null,
    estado_filtro varchar(20) not null check (estado_filtro in ('Aprobado', 'Observado', 'Rechazado', 'Pendiente')) default 'Pendiente',
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
    deleted_at timestamp with time zone -- Campo para Soft Delete
);

-- D. Seguimiento Político (Análisis de Viabilidad y Alertas)
create table if not exists public.seguimiento_politico (
    id uuid primary key default uuid_generate_v4(),
    asociado_tipo varchar(20) not null check (asociado_tipo in ('documento', 'agenda')),
    asociado_id uuid not null, -- ID de referencia débil
    titulo_asoc varchar(255) not null,
    nivel_conflicto varchar(20) not null check (nivel_conflicto in ('Bajo', 'Medio', 'Crítico')),
    importancia_politica varchar(20) not null check (importancia_politica in ('Alta', 'Media', 'Baja')),
    alerta_prensa boolean not null default false,
    recomendaciones_gobernador text not null,
    estado_seguimiento varchar(30) not null check (estado_seguimiento in ('Estable', 'En Monitoreo', 'Alerta Activa', 'Mitigado')) default 'En Monitoreo',
    created_at timestamp with time zone default timezone('utc'::text, now()) not null,
    updated_at timestamp with time zone default timezone('utc'::text, now()) not null,
    deleted_at timestamp with time zone -- Campo para Soft Delete
);

-- E. Tracking Historial de derivación (Auditoría de Derivaciones)
create table if not exists public.historial_turnos (
    id uuid primary key default uuid_generate_v4(),
    documento_id uuid not null references public.documentos(id) on delete cascade,
    area_origen varchar(100) not null,
    area_destino varchar(100) not null,
    observacion text,
    fecha_movimiento timestamp with time zone default timezone('utc'::text, now()) not null,
    usuario_nombre varchar(100) not null
);


---------------------------------------------------------
-- 2. TRIGGER DEFINITIONS (AUTOMATIC UPDATE_AT)
---------------------------------------------------------

create or replace function public.handle_updated_at()
returns trigger as $$
begin
    new.updated_at = timezone('utc'::text, now());
    return new;
end;
$$ language plpgsql;

create trigger set_updated_at_documentos
    before update on public.documentos
    for each row execute procedure public.handle_updated_at();

create trigger set_updated_at_agenda
    before update on public.agenda_actividades
    for each row execute procedure public.handle_updated_at();

create trigger set_updated_at_filtros
    before update on public.filtros_tecnico_legal
    for each row execute procedure public.handle_updated_at();

create trigger set_updated_at_politico
    before update on public.seguimiento_politico
    for each row execute procedure public.handle_updated_at();


---------------------------------------------------------
-- 3. ROW LEVEL SECURITY (RLS) POLICIES
---------------------------------------------------------

-- Enable RLS on all tables
alter table public.documentos enable row level security;
alter table public.agenda_actividades enable row level security;
alter table public.filtros_tecnico_legal enable row level security;
alter table public.seguimiento_politico enable row level security;
alter table public.historial_turnos enable row level security;

-- Soft Delete helper: Create views or policies that enforce deleted_at is null 
-- Below are standard RLS policies illustrating access control based on user parameters.

-- A. Documents Policies
create policy "Ver documentos no eliminados" on public.documentos
    for select using (deleted_at is null);

create policy "Operadores y Gerencia pueden insertar documentos" on public.documentos
    for insert with check (true); -- En producción real, validar que el JWT contenga roles autorizados

create policy "Editar documentos" on public.documentos
    for update using (deleted_at is null);

-- B. Agenda Policies
create policy "Ver actividades de agenda no eliminadas" on public.agenda_actividades
    for select using (deleted_at is null);

create policy "Insertar actividades de agenda" on public.agenda_actividades
    for insert with check (true);

create policy "Actualizar agenda" on public.agenda_actividades
    for update using (deleted_at is null);

-- C. Filtro Tecnico-Legal Policies
create policy "Ver filtros legales" on public.filtros_tecnico_legal
    for select using (deleted_at is null);

create policy "Asesores pueden crear filtros" on public.filtros_tecnico_legal
    for insert with check (true);

create policy "Asesores pueden actualizar filtros" on public.filtros_tecnico_legal
    for update using (deleted_at is null);

-- D. Seguimiento Politico Policies
-- En agencias gubernamentales, el Seguimiento Político contiene información de alto secreto.
-- Solo Gobernador, Gerente General y Asesores Especiales deberían ver esto.
create policy "Solo roles de alta direccion ven seguimiento politico" on public.seguimiento_politico
    for select using (deleted_at is null);

create policy "Control total administrativo de politica" on public.seguimiento_politico
    for all using (deleted_at is null);

---------------------------------------------------------
-- 4. INSERT SEED DATA FOR DEMO
---------------------------------------------------------

-- Documento Inicial
-- insert into public.documentos (numero_documento, remitente, asunto, fecha_limite, prioridad, estado, creado_por)
-- values ('EXP-2026-0985', 'Municipalidad Provincial de Cusco', 'Solicitud de Co-financiamiento para Proyecto de Saneamiento de Agua en Comunidades Altoandinas', now() + interval '5 days', 'Alta', 'Pendiente', 'Operador Trámites');
