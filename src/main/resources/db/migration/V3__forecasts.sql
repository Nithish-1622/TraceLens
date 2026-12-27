create table forecast (
 id bigserial primary key,
 parent bigint references forecast(id),
 created timestamptz not null default now(),
 specification jsonb not null,
 report jsonb not null,
 engine text not null
);
create index forecast_parent on forecast(parent);
