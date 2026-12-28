package lens;

import io.opentelemetry.proto.collector.trace.v1.ExportTraceServiceRequest;
import io.opentelemetry.proto.trace.v1.Status;
import java.io.IOException;
import java.security.MessageDigest;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import jakarta.servlet.http.HttpServletRequest;

@RestController
class Telemetry {
    private final JdbcTemplate db;
    private final String token;
    private final String previous;
    private final Live live;
    Telemetry(Live live, JdbcTemplate db, @Value("${INGEST_TOKEN}") String token,
            @Value("${INGEST_PREVIOUS:}") String previous) {
        this.previous=previous;
        if (token.isBlank()) throw new IllegalArgumentException("Ingestion token required");
        this.live = live;
        this.db = db;
        this.token = token;
    }

    @PostMapping(value="/v1/traces", consumes="application/x-protobuf", produces="application/x-protobuf")
    byte[] ingest(HttpServletRequest request, @RequestHeader("X-Lens-Key") String key) throws IOException {
        if (!MessageDigest.isEqual(key.getBytes(),token.getBytes()) &&
            (previous.isBlank() || !MessageDigest.isEqual(key.getBytes(),previous.getBytes())))
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        byte[] data = request.getInputStream().readNBytes(1048577);
        if (data.length > 1048576) throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE);
        var rows = new ArrayList<Object[]>();
        var hex = HexFormat.of();
        try {
            var batch = ExportTraceServiceRequest.parseFrom(data);
            for (var resource : batch.getResourceSpansList()) {
                String name = resource.getResource().getAttributesList().stream()
                    .filter(a -> a.getKey().equals("service.name"))
                    .map(a -> a.getValue().getStringValue()).findFirst().orElse("");
                if (!name.matches("[a-zA-Z0-9._-]{1,80}")) throw new IllegalArgumentException();
                String instance=resource.getResource().getAttributesList().stream()
                    .filter(a -> a.getKey().equals("service.instance.id"))
                    .map(a -> a.getValue().getStringValue()).filter(v -> v.matches("[a-zA-Z0-9._-]{1,96}"))
                    .findFirst().orElse(null);
                for (var scope : resource.getScopeSpansList()) for (var s : scope.getSpansList()) {
                    long start = s.getStartTimeUnixNano();
                    if (rows.size() >= 2000 || s.getTraceId().size()!=16 || s.getSpanId().size()!=8
                        || start <= 0 || s.getEndTimeUnixNano()<start || (!s.getParentSpanId().isEmpty() && s.getParentSpanId().size()!=8)
                        || s.getSpanId().equals(com.google.protobuf.ByteString.copyFrom(new byte[8]))
                        || s.getTraceId().equals(com.google.protobuf.ByteString.copyFrom(new byte[16])))
                        throw new IllegalArgumentException();
                    String protocol=s.getAttributesList().stream()
                        .filter(a -> Set.of("network.protocol.name","rpc.system","messaging.system","db.system.name").contains(a.getKey()))
                        .map(a -> a.getValue().getStringValue()).filter(v -> v.matches("[a-zA-Z0-9._-]{1,40}"))
                        .findFirst().orElse(null);
                    rows.add(new Object[]{hex.formatHex(s.getTraceId().toByteArray()),
                        hex.formatHex(s.getSpanId().toByteArray()), hex.formatHex(s.getParentSpanId().toByteArray()),
                        name, start, (s.getEndTimeUnixNano()-start)/1e6,
                        s.getStatus().getCode()==Status.StatusCode.STATUS_CODE_ERROR,instance,protocol});
                }
            }
        } catch (IOException | IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
        if (rows.isEmpty()) return new byte[0];
        int[] writes = db.batchUpdate("insert into span(trace,id,parent,service,started,ms,failed,instance,protocol) values(?,?,?,?,?,?,?,?,?) on conflict do nothing",rows);
        if (Arrays.stream(writes).anyMatch(n -> n!=0)) live.changed.set(true);
        return new byte[0];
    }

    @Scheduled(fixedDelay=3600000)
    void expire() {
        db.update("delete from span where received < now() - interval '7 days'");
        db.update("delete from trace_window where last_seen < now() - interval '7 days'");
    }

    @GetMapping("/api/incidents")
    List<Map<String,Object>> incidents() {
        return db.queryForList("""
            select trace,min(started)::text as nanos,count(distinct service) as affected
            from span where failed group by trace order by min(started) desc limit 100
            """);
    }

    @GetMapping("/api/traces/{id:[a-f0-9]{32}}")
    List<Map<String,Object>> trace(@PathVariable String id) {
        return db.queryForList("""
            select trace,id,parent,service,started::text as nanos,ms,failed,instance,protocol
            from span where trace=? order by started desc limit 1500
            """,id);
    }

    @GetMapping("/api/spans")
    List<Map<String,Object>> spans() {
        return db.queryForList("""
            with latest as (select trace,last_seen from trace_window
              order by last_seen desc,trace limit 50)
            select trace,id,parent,service,started::text as nanos,ms,failed,instance,protocol
            from span join latest using(trace) order by started desc limit 1500
            """);
    }
}
