package com.campuscore.security;

import java.io.IOException;

import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.campuscore.util.JwtUtil;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * Reads the "Authorization: Bearer <token>" header on every request, validates
 * it against JwtUtil, and — if valid — populates the SecurityContext so that
 * SecurityConfig's .anyRequest().authenticated() rule can actually recognize
 * the caller as logged in. Previously nothing in the app ever read this header,
 * which is why every endpoint was reachable without a token.
 *
 * User lookup goes through CustomUserDetailsService — the same
 * UserDetailsService that backs the DaoAuthenticationProvider /
 * AuthenticationManager used by AuthService.login() — instead of querying
 * UserRepository directly. That keeps a single source of truth for turning a
 * username into a Spring Security principal, and matches the
 * UsernamePasswordAuthenticationToken(userDetails, credentials, authorities)
 * pattern Spring Security recommends for populating the SecurityContext.
 *
 * If the header is missing, malformed, expired, or signed with the wrong key,
 * the request simply continues unauthenticated — it will then be rejected by
 * the authorization rule in SecurityConfig unless the endpoint is explicitly
 * permitAll() (e.g. /api/auth/**).
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final String HEADER_NAME = "Authorization";
    private static final String BEARER_PREFIX = "Bearer ";

    private final JwtUtil jwtUtil;
    private final CustomUserDetailsService customUserDetailsService;

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain) throws ServletException, IOException {

        String authHeader = request.getHeader(HEADER_NAME);

        if (authHeader == null || !authHeader.startsWith(BEARER_PREFIX)) {
            filterChain.doFilter(request, response);
            return;
        }

        String token = authHeader.substring(BEARER_PREFIX.length());

        try {
            String username = jwtUtil.extractUsername(token);

            if (username != null && SecurityContextHolder.getContext().getAuthentication() == null
                    && jwtUtil.validateToken(token, username)) {

                // Re-check the user still exists (handles deleted accounts / stale tokens)
                // rather than trusting the "role" claim blindly. Resolved through
                // CustomUserDetailsService so authorities come from the same
                // UserDetails adapter the rest of Spring Security uses.
                UserDetails userDetails = loadUserOrNull(username, request);

                if (userDetails != null) {
                    UsernamePasswordAuthenticationToken authToken =
                            new UsernamePasswordAuthenticationToken(
                                    userDetails, null, userDetails.getAuthorities());
                    authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));

                    SecurityContextHolder.getContext().setAuthentication(authToken);
                    log.debug("Authenticated request: user='{}', authorities={}, {} {}",
                            username, userDetails.getAuthorities(), request.getMethod(), request.getRequestURI());
                }
            }
        } catch (Exception ex) {
            // Any parsing/signature/expiry failure -> treat as unauthenticated,
            // never let a bad token leak an exception to the client here.
            log.warn("Invalid JWT on {} {}: {}", request.getMethod(), request.getRequestURI(), ex.getMessage());
            SecurityContextHolder.clearContext();
        }

        filterChain.doFilter(request, response);
    }

    /**
     * Loads the UserDetails for a token subject, returning null (rather than
     * throwing) when the account no longer exists — same "deleted/unknown
     * user" tolerance the previous UserRepository.findByUsername(...).orElse(null)
     * lookup had, just sourced through CustomUserDetailsService instead.
     */
    private UserDetails loadUserOrNull(String username, HttpServletRequest request) {
        try {
            return customUserDetailsService.loadUserByUsername(username);
        } catch (UsernameNotFoundException ex) {
            log.warn("Rejected token for unknown/deleted user '{}' on {} {}",
                    username, request.getMethod(), request.getRequestURI());
            return null;
        }
    }
}
