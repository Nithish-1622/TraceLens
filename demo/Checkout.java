import com.sun.net.httpserver.HttpServer;
import java.net.*;
import java.net.http.*;
import java.time.Duration;
import java.util.concurrent.Executors;

public class Checkout {
    static final HttpClient client = HttpClient.newHttpClient();

    public static void main(String[] args) throws Exception {
        var server = HttpServer.create(new InetSocketAddress(System.getenv().getOrDefault("DEMO_BIND","127.0.0.1"),Integer.parseInt(args[0])), 32);
        server.setExecutor(Executors.newFixedThreadPool(8));
        server.createContext("/", exchange -> {
            int status = 200;
            try {
                Thread.sleep(20);
                String path = exchange.getRequestURI().getPath();
                if (args[1].equals("payments") && path.equals("/timeout")) {
                    Thread.sleep(350);
                    status = 504;
                }
                for (String child : args[2].split(",")) {
                    if (child.equals("-")) continue;
                    var req = HttpRequest.newBuilder(URI.create("http://"+child+path))
                        .timeout(Duration.ofSeconds(4)).build();
                    status = client.send(req,HttpResponse.BodyHandlers.discarding()).statusCode();
                    if (status >= 400) break;
                }
            } catch (Exception e) {
                status = 502;
            }
            exchange.sendResponseHeaders(status,-1);
            exchange.close();
        });
        server.start();
    }
}
