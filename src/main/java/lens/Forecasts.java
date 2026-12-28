package lens;

import tools.jackson.databind.ObjectMapper;
import tools.jackson.core.JacksonException;
import jakarta.annotation.PreDestroy;
import java.util.*;
import java.util.concurrent.RejectedExecutionException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/forecasts")
class Forecasts {
    private final JobQueue queue=new JobQueue();
    private final JdbcTemplate db;
    private final ObjectMapper json;
    Forecasts(JdbcTemplate db,ObjectMapper json){this.db=db;this.json=json;}
    @PreDestroy void stop(){queue.close();}

    private Long save(Sweep input,Sweep.Report result,Long parent){
        try {
            return db.queryForObject("""
                insert into forecast(parent,specification,report,engine)
                values(?,?::jsonb,?::jsonb,'network-2') returning id
                """,Long.class,parent,json.writeValueAsString(input),json.writeValueAsString(result));
        } catch(JacksonException e){throw new IllegalStateException(e);}
    }

    @PostMapping(consumes="application/json")
    @ResponseStatus(HttpStatus.ACCEPTED)
    Map<String,Object> start(@RequestBody Sweep input,@RequestParam(required=false) Long parent){
        if(input.architecture()!=null&&!Boolean.TRUE.equals(db.queryForObject("select exists(select 1 from architecture_version where id=?)",Boolean.class,input.architecture())))throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        if(parent!=null&&!Boolean.TRUE.equals(db.queryForObject(
             "select exists(select 1 from forecast where id=?)",Boolean.class,parent)))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        try {return queue.submit(input,r->save(input,r,parent)).view();}
        catch(RejectedExecutionException e){throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS);}
    }

    private JobQueue.Job job(UUID id){
        var job=queue.get(id);
        if(job==null)throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        return job;
    }

    @GetMapping("/jobs/{id}")
    Map<String,Object> status(@PathVariable UUID id){return job(id).view();}

    @PostMapping(value="/jobs/{id}/cancel",consumes="application/json")
    Map<String,Object> cancel(@PathVariable UUID id){
        var job=job(id);
        job.cancel();
        return job.view();
    }

    @GetMapping
    List<Map<String,Object>> history(){
        return db.queryForList("select id,parent,created,engine from forecast order by id desc limit 100");
    }

    @GetMapping(value="/{version}",produces="application/json")
    String version(@PathVariable long version){
        var rows=db.queryForList("select row_to_json(f)::text from forecast f where id=?",String.class,version);
        if(rows.isEmpty())throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        return rows.getFirst();
    }
}
