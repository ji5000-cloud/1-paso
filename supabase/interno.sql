-- Bitácora privada de los agentes. Vive fuera del esquema público: la app y su API no llegan a ella.
create schema if not exists interno;
revoke all on schema interno from public, anon, authenticated;
create table if not exists interno.bitacora (
  id bigint generated always as identity primary key,
  creado timestamptz not null default now(),
  agente text not null,
  tipo text not null check (tipo in ('hallazgo', 'informe')),
  gravedad text check (gravedad in ('alta', 'media', 'baja')),
  titulo text not null,
  detalle text not null default '',
  estado text not null default 'abierto' check (estado in ('abierto', 'reparado', 'descartado', 'espera al dueño', 'cerrado')),
  cambiado timestamptz not null default now()
);
alter table interno.bitacora enable row level security;
revoke all on interno.bitacora from public, anon, authenticated;
