package com.campuscore.config;

import java.io.IOException;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.annotation.Order;
import org.springframework.lang.NonNull;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Blanket request/response audit log: one line per HTTP call with method, path,
 * status, duration, and (when authenticated) the caller — without needing a
 * log statement in every one of the ~60 controller endpoints.
 *
 * Registered as a plain servlet filter (outside the Spring Security chain), so
 * it sees every request, including ones rejected by security (401/403) or
 * missing a route (404). Runs last (after JwtAuthenticationFilter has already
 * populated the SecurityContext) so the "user" field below is accurate for
 * authenticated calls.
 */
@Component
@Order(Integer.MAX_VALUE)
@Slf4j
public class RequestLoggingFilter extends OncePerRequestFilter {

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain) throws ServletException, IOException {

        long start = System.currentTimeMillis();
        try {
            filterChain.doFilter(request, response);
        } finally {
            long durationMs = System.currentTimeMillis() - start;

            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            String user = (auth != null && auth.isAuthenticated()) ? auth.getName() : "anonymous";

            int status = response.getStatus();
            if (status >= 500) {
                log.error("{} {} -> {} ({} ms) user='{}'", request.getMethod(), request.getRequestURI(), status, durationMs, user);
            } else if (status >= 400) {
                log.warn("{} {} -> {} ({} ms) user='{}'", request.getMethod(), request.getRequestURI(), status, durationMs, user);
            } else {
                log.info("{} {} -> {} ({} ms) user='{}'", request.getMethod(), request.getRequestURI(), status, durationMs, user);
            }
        }
    }
}
