package lens;

import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;

@RestController
class Demo {
    private final HttpClient client = HttpClient.newHttpClient();
    @Value("${DEMO_URL:http://localhost:19001}") String gateway;

    @PostMapping(value="/api/checkout", consumes="application/json")
    Map<String,Integer> checkout(@RequestBody Scenario scenario) throws Exception {
        var request = HttpRequest.newBuilder(URI.create(gateway+(scenario.timeout ? "/timeout":"/checkout")))
            .timeout(Duration.ofSeconds(6)).build();
        return Map.of("status",client.send(request,HttpResponse.BodyHandlers.discarding()).statusCode());
    }
    @GetMapping(value="/api/tickets/stats", produces="application/json")
    String ticketStats() throws Exception {
        return tickets("stats");
    }

    @PostMapping(value="/api/tickets/{action:book|catalog|decline|burst|hold|resume}", consumes="application/json", produces="application/json")
    String tickets(@PathVariable String action) throws Exception {
        var request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:19100/"+action))
            .timeout(Duration.ofSeconds(10)).POST(HttpRequest.BodyPublishers.noBody()).build();
        try {
            var reply = client.send(request,HttpResponse.BodyHandlers.ofString());
            if(reply.statusCode()==200) return reply.body();
        } catch (java.io.IOException unavailable) {
            // Optional local companion may be stopped.
        }
        throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.SERVICE_UNAVAILABLE);
    }
    record Scenario(boolean timeout) {}
}
