package lens;

import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import tools.jackson.databind.ObjectMapper;

@RestController
@RequestMapping("/api/v1/architectures")
class Architectures {
    record Draft(String label, Long parent, String trace, Route route) {
        Draft {
            if(label==null||label.isBlank()||label.length()>80||route==null||
               (trace!=null&&!trace.matches("[a-f0-9]{32}")))
                throw new IllegalArgumentException("Invalid snapshot");
        }
    }
    private final JdbcTemplate db;
    private final ObjectMapper json;
    Architectures(JdbcTemplate db,ObjectMapper json){this.db=db;this.json=json;}

    @GetMapping
    List<Map<String,Object>> list(@RequestParam(required=false) String trace){
        if(trace!=null)return db.queryForList("select id,parent,label,created,trace from architecture_version where trace=? order by id desc limit 100",trace);
        return db.queryForList("select id,parent,label,created,trace from architecture_version order by id desc limit 100");
    }

    @GetMapping(value="/{id}",produces="application/json")
    String get(@PathVariable long id){
        var rows=db.queryForList("select row_to_json(a)::text from architecture_version a where id=?",String.class,id);
        if(rows.isEmpty())throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        return rows.getFirst();
    }

    @PostMapping(consumes="application/json", produces="application/json")
    String save(@RequestBody Draft draft){
        if(draft.parent()!=null)get(draft.parent());
        if(draft.trace()!=null&&!Boolean.TRUE.equals(db.queryForObject(
            "select exists(select 1 from span where trace=?)",Boolean.class,draft.trace())))
            throw new ResponseStatusException(HttpStatus.CONFLICT);
        long id=db.queryForObject("""
            insert into architecture_version(parent,label,trace,route)
            values(?,?,?,?::jsonb) returning id
            """,Long.class,draft.parent(),draft.label(),draft.trace(),json.writeValueAsString(draft.route()));
        return get(id);
    }
}
