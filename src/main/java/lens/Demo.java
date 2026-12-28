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
    record Scenario(boolean timeout) {}
}
