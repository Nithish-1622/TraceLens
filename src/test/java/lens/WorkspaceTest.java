package lens;

import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import static org.mockito.Mockito.*;
import static org.junit.jupiter.api.Assertions.*;

class WorkspaceTest {
    @Test void rejectProjectMismatch() {
        var db=mock(JdbcTemplate.class);
        var workspace=new Workspace(db,"shop","stage");
        assertThrows(IllegalStateException.class,workspace::bind);
        assertThrows(IllegalArgumentException.class,()->new Workspace(db,"../foreign","prod"));
        when(db.queryForObject(anyString(),eq(Boolean.class),eq("shop"),eq("stage"))).thenReturn(true);
        assertDoesNotThrow(workspace::bind);
    }
}
