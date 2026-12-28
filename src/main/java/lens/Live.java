package lens;

import java.io.IOException;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.web.socket.*;
import org.springframework.web.socket.config.annotation.*;
import org.springframework.web.socket.handler.TextWebSocketHandler;

@Configuration
@EnableWebSocket
class Live extends TextWebSocketHandler implements WebSocketConfigurer {
    private final Set<WebSocketSession> clients = ConcurrentHashMap.newKeySet();
    final AtomicBoolean changed = new AtomicBoolean();

    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(this, "/events");
    }

    public synchronized void afterConnectionEstablished(WebSocketSession session) throws IOException {
        if (session.getPrincipal()==null || clients.size()>=64) {
            session.close(CloseStatus.POLICY_VIOLATION);
            return;
        }
        clients.add(session);
    }

    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        clients.remove(session);
    }

    // Coalesce bursts. Clients refetch a bounded snapshot, including after reconnect.
    @Scheduled(fixedDelay=500)
    void publish() {
        if (!changed.getAndSet(false)) return;
        for (var session : clients) {
            try {
                session.sendMessage(new TextMessage("spans.changed.v1"));
            } catch (IOException | IllegalStateException failure) {
                clients.remove(session);
                try { session.close(); } catch (IOException ignored) {}
            }
        }
    }
}
