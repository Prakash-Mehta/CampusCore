package com.campuscore.security;

import com.campuscore.entity.User;
import com.campuscore.repository.UserRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

/**
 * Loads users for Spring Security via the existing UserRepository.
 *
 * AuthService.login() identifies users by email, not username, so the
 * identifier passed in here may be either. Username is tried first (the
 * conventional Spring Security case), falling back to email so the
 * existing email-based login flow resolves to the same user it always
 * has - this is what AuthenticationManager.authenticate() ends up calling
 * on the login path.
 */
@Service
@RequiredArgsConstructor
public class CustomUserDetailsService implements UserDetailsService {

    private final UserRepository userRepository;

    @Override
    public UserDetails loadUserByUsername(String identifier) throws UsernameNotFoundException {
        User user = userRepository.findByUsername(identifier)
                .or(() -> userRepository.findByEmail(identifier))
                .orElseThrow(() -> new UsernameNotFoundException("No user found with identifier: " + identifier));
        return new CustomUserDetails(user);
    }
}
