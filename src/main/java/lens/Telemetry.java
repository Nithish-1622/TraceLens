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
    Telemetry(JdbcTemplate db, @Value("${INGEST_TOKEN}") String token) {
        if (token.isBlank()) throw new IllegalArgumentException("Ingestion token required");
        this.db = db;
        this.token = token;
    }

    @PostMapping(value="/v1/traces", consumes="application/x-protobuf", produces="application/x-protobuf")
    byte[] ingest(HttpServletRequest request, @RequestHeader("X-Lens-Key") String key) throws IOException {
        if (!MessageDigest.isEqual(key.getBytes(),token.getBytes()))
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
                for (var scope : resource.getScopeSpansList()) for (var s : scope.getSpansList()) {
                    long start = s.getStartTimeUnixNano();
                    if (rows.size() >= 2000 || s.getTraceId().size()!=16 || s.getSpanId().size()!=8
                        || start <= 0 || s.getEndTimeUnixNano()<start || s.getParentSpanId().size()>8)
                        throw new IllegalArgumentException();
                    rows.add(new Object[]{hex.formatHex(s.getTraceId().toByteArray()),
                        hex.formatHex(s.getSpanId().toByteArray()), hex.formatHex(s.getParentSpanId().toByteArray()),
                        name, start, (s.getEndTimeUnixNano()-start)/1e6,
                        s.getStatus().getCode()==Status.StatusCode.STATUS_CODE_ERROR});
                }
            }
        } catch (IOException | IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
        db.batchUpdate("insert into span(trace,id,parent,service,started,ms,failed) values(?,?,?,?,?,?,?) on conflict do nothing",rows);
        return new byte[0];
    }

    @Scheduled(fixedDelay=3600000)
    void expire() {
        db.update("delete from span where received < now() - interval '7 days'");
    }

    @GetMapping("/api/spans")
    List<Map<String,Object>> spans() {
        return db.queryForList("""
            with latest as (select trace,max(received) last_seen from span group by trace
              order by last_seen desc,trace limit 50)
            select trace,id,parent,service,started::text as nanos,ms,failed
            from span join latest using(trace) order by started desc limit 1500
            """);
    }
}
