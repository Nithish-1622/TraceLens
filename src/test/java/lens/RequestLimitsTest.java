package lens;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.*;
import static org.junit.jupiter.api.Assertions.*;

class RequestLimitsTest {
    @Test void rejectCrossOriginWrites() throws Exception {
        var request=new MockHttpServletRequest("POST","/api/compare");
        request.addHeader("Sec-Fetch-Site","cross-site");
        var res=new MockHttpServletResponse();
        new RequestLimits().doFilter(request,res,new MockFilterChain());
        assertEquals(403,res.getStatus());
    }

    @Test void rejectOversize() throws Exception {
        var request=new MockHttpServletRequest("POST","/api/forecasts");
        request.setContent(new byte[1048577]);
        var res=new MockHttpServletResponse();
        new RequestLimits().doFilter(request,res,new MockFilterChain());
        assertEquals(413,res.getStatus());
    }
}
