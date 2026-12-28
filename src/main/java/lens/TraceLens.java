package lens;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import static org.springframework.security.config.Customizer.withDefaults;

@SpringBootApplication
@EnableScheduling
public class TraceLens {
    public static void main(String[] args) {
        SpringApplication.run(TraceLens.class, args);
    }

    @Bean
    SecurityFilterChain security(HttpSecurity http) throws Exception {
        return http.csrf(c -> c.ignoringRequestMatchers("/v1/traces", "/api/v1/architectures", "/api/compare", "/api/checkout", "/api/tickets/*", "/api/forecasts", "/api/forecasts/jobs/*/cancel"))
            .authorizeHttpRequests(a -> a.requestMatchers("/v1/traces").permitAll()
                .requestMatchers(org.springframework.http.HttpMethod.POST, "/api/**").hasRole("OPERATOR")
                .anyRequest().authenticated())
            .headers(h -> h.contentSecurityPolicy(p -> p.policyDirectives(
                "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; worker-src 'self' blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'")))
            .httpBasic(withDefaults()).build();
    }
}
