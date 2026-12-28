create table span (
 trace varchar(32) not null, id varchar(16) not null, parent varchar(16) not null,
 service varchar(80) not null, started bigint not null, ms double precision not null,
 failed boolean not null, received timestamptz default now(),
 primary key(trace,id)
);
create index recent on span(received desc);
create index span_start on span(started desc);
create table experiment (
 id bigserial primary key, created timestamptz default now(), snapshot jsonb not null
);
