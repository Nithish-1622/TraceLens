alter table span add column instance varchar(96);
alter table span add column protocol varchar(40);
create table architecture_version (
 id bigserial primary key,
 parent bigint references architecture_version(id),
 label varchar(80) not null,
 created timestamptz not null default now(),
 trace varchar(32),
 route jsonb not null
);
create index architecture_trace on architecture_version(trace,id desc);
create index architecture_parent on architecture_version(parent);
