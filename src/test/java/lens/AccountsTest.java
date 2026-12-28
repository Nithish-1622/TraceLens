package lens;

import static org.junit.jupiter.api.Assertions.*;
import org.junit.jupiter.api.Test;

class AccountsTest {
    @Test void validateRoleSeparation() {
        var config=new Accounts();
        assertThrows(IllegalArgumentException.class,()->config.accounts("",""));
        assertThrows(IllegalArgumentException.class,()->config.accounts("identical","identical"));
        var users=config.accounts("operator-test","viewer-test");
        var viewer=users.loadUserByUsername("viewer");
        assertTrue(viewer.getPassword().startsWith("{bcrypt}"));
        assertEquals("[ROLE_VIEWER]",viewer.getAuthorities().toString());
    }
}
