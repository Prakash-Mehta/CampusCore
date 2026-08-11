package com.campuscore.security;

import com.campuscore.entity.User;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;

/**
 * Spring Security adapter around the existing User entity. Wraps a User so
 * DaoAuthenticationProvider (via CustomUserDetailsService) and
 * JwtAuthenticationFilter can both populate the SecurityContext through the
 * standard UserDetails contract, without changing how User is persisted.
 *
 * User has no enabled/locked/expired flags today, so those all report
 * true (i.e. "not restricted"), matching current behavior where any user
 * row in the table is considered usable.
 */
public class CustomUserDetails implements UserDetails {

    private final User user;

    public CustomUserDetails(User user) {
        this.user = user;
    }

    /** Escape hatch to reach the underlying entity (id, email, etc.) if needed later. */
    public User getUser() {
        return user;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name()));
    }

    @Override
    public String getPassword() {
        return user.getPassword();
    }

    @Override
    public String getUsername() {
        return user.getUsername();
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return true;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return true;
    }
}
