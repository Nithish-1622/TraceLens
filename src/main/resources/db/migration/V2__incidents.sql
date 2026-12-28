create index incident_time on span(started desc,trace) where failed;
