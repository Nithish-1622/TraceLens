package lens;

import java.util.Map;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Value;
import jakarta.annotation.PostConstruct;
import org.springframework.boot.sql.init.dependency.DependsOnDatabaseInitialization;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

@RestController
@DependsOnDatabaseInitialization
class Workspace {
    private static final Pattern VALID=Pattern.compile("[a-zA-Z0-9._-]{1,64}");
    private final JdbcTemplate db;
    private final String project,environment;

    Workspace(JdbcTemplate db,@Value("${LENS_PROJECT:checkout}") String project,
              @Value("${LENS_ENV:local}") String environment) {
        if(!VALID.matcher(project).matches()||!VALID.matcher(environment).matches())
            throw new IllegalArgumentException("Invalid project or environment");
        this.db=db;
        this.project=project;
        this.environment=environment;
    }

    @PostConstruct void bind() {
        db.update("insert into workspace(singleton,project,environment) values(true,?,?) on conflict do nothing",project,environment);
        if(!Boolean.TRUE.equals(db.queryForObject(
                "select exists(select 1 from workspace where project=? and environment=?)",
                Boolean.class,project,environment)))
            throw new IllegalStateException("Database belongs to another workspace. Check connection settings.");
    }

    @GetMapping("/api/workspace")
    Map<String,String> metadata(){
        String version=Workspace.class.getPackage().getImplementationVersion();
        return Map.of("project",project,"environment",environment,"version",version==null?"development":version);
    }
}
