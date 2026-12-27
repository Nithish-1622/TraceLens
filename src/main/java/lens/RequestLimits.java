package lens;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
class RequestLimits extends OncePerRequestFilter {
    private long second;
    private int writes, batches;
    private synchronized boolean admit(boolean telemetry){
        long now=System.nanoTime()/1000000000L;
        if(now!=second){second=now;writes=0;batches=0;}
        return telemetry?++batches<=100:++writes<=30;
    }

    @Override protected void doFilterInternal(HttpServletRequest req,HttpServletResponse res,FilterChain chain)
        throws ServletException,IOException {
        if(req.getMethod().equals("POST")){
            boolean telemetry=req.getRequestURI().equals("/v1/traces");
            String site=req.getHeader("Sec-Fetch-Site");
            if(site!=null&&!site.equals("same-origin")&&!site.equals("none")){res.setStatus(403);return;}
            if(!telemetry && req.getContentLengthLong()<0){res.setStatus(411);return;}
            if(req.getContentLengthLong()>1048576){res.setStatus(413);return;}
            if(!admit(telemetry)){res.setStatus(429);return;}
        }
        chain.doFilter(req,res);
    }
}
