package lens;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.jdbc.core.JdbcTemplate;
import static org.mockito.Mockito.*;
import static org.junit.jupiter.api.Assertions.*;

class TelemetryTest {
    @Test void rotation() throws Exception {
        var db=mock(JdbcTemplate.class);
        var service=new Telemetry(new Live(),db,"active","previous");
        for(String key:new String[]{"active","previous"}){
            var request=new MockHttpServletRequest();
            request.setContent(new byte[0]);
            assertEquals(0,service.ingest(request,key).length);
        }
        assertThrows(ResponseStatusException.class,()->service.ingest(new MockHttpServletRequest(),"other"));
        var rotated=new Telemetry(new Live(),db,"active","");
        assertThrows(ResponseStatusException.class,()->rotated.ingest(new MockHttpServletRequest(),"previous"));
    }
}
