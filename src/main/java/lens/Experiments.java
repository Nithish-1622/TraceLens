package lens;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import java.util.concurrent.Semaphore;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
class Experiments {
    record Input(@NotNull @Valid Simulation.Model baseline, @NotNull @Valid Simulation.Model candidate,
                 @Min(1) @Max(5000) int rate, @Min(10) @Max(20000) int count, int seed,
                 @NotBlank @Pattern(regexp="[a-zA-Z0-9._-]{1,80}") String service,
                 @NotNull @Size(max=1500) List<@Pattern(regexp="[a-zA-Z0-9._-]{1,80}") String> nodes,
                 @NotNull @Size(max=1500) List<@Pattern(regexp="[a-zA-Z0-9._-]{1,80}>[a-zA-Z0-9._-]{1,80}") String> links,
                 @Positive Long parent) {}
    private final JdbcTemplate db;
    private final ObjectMapper json;
    private final Semaphore slots = new Semaphore(2);
    Experiments(JdbcTemplate db,ObjectMapper json) {
        this.db=db;
        this.json=json;
    }

    @PostMapping(value="/api/compare",consumes="application/json")
    Map<String,Object> compare(@Valid @RequestBody Input input) throws Exception {
        if(!slots.tryAcquire()) throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS);
        try {
            if (input.parent != null && !Boolean.TRUE.equals(db.queryForObject(
                "select exists(select 1 from experiment where id=?)",Boolean.class,input.parent)))
                throw new ResponseStatusException(HttpStatus.NOT_FOUND);
            var snapshot = Map.of("input",input,"engine","1",
                "baseline",Simulation.run(input.baseline,input.rate,input.count,input.seed),
                "candidate",Simulation.run(input.candidate,input.rate,input.count,input.seed));
            return db.queryForMap("""
                insert into experiment(snapshot) values(?::jsonb)
                returning id,created,snapshot::text as data
                """,json.writeValueAsString(snapshot));
        } finally {
            slots.release();
        }
    }

    @GetMapping("/api/experiments")
    List<Map<String,Object>> history() {
        return db.queryForList("select id,created,snapshot::text as data from experiment order by id desc limit 50");
    }
}
