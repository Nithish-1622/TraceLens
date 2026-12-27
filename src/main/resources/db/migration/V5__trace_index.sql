create table trace_window (
    trace varchar(32) primary key,
    last_seen timestamptz not null
);
insert into trace_window select trace,max(received) from span group by trace;
create index trace_recency on trace_window(last_seen desc,trace);
create function remember_trace() returns trigger language plpgsql as $$
begin
    insert into trace_window values(new.trace,new.received)
    on conflict (trace) do update set last_seen=greatest(excluded.last_seen,trace_window.last_seen);
    return null;
end
$$;
create trigger trace_seen after insert on span for each row execute function remember_trace();
