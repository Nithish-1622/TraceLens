package lens;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import static java.nio.charset.StandardCharsets.UTF_8;

@Configuration
class Accounts {
    @Bean("traceLensUsers")
    InMemoryUserDetailsManager accounts(@Value("${LENS_PASSWORD}") String password,
            @Value("${VIEWER_PASSWORD:}") String viewer) {
        var users=new InMemoryUserDetailsManager();
        var encoder=PasswordEncoderFactories.createDelegatingPasswordEncoder();
        validate(password);
        users.createUser(User.withUsername("operator").password(encoder.encode(password)).roles("OPERATOR").build());
        if(!viewer.isEmpty()){
            validate(viewer);
            if(password.equals(viewer)) throw new IllegalArgumentException("Use separate credentials");
            users.createUser(User.withUsername("viewer").password(encoder.encode(viewer)).roles("VIEWER").build());
        }
        return users;
    }

    private void validate(String value){
        if(value.isBlank() || value.getBytes(UTF_8).length>72 || value.length()<8)
            throw new IllegalArgumentException("Use at least 8 characters and at most 72 UTF-8 bytes");
    }
}
