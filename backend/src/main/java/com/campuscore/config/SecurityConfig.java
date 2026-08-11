package com.campuscore.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.web.cors.*;

import com.campuscore.dto.ApiResponse;
import com.campuscore.security.CustomUserDetailsService;
import com.campuscore.security.JwtAuthenticationFilter;
import com.fasterxml.jackson.databind.ObjectMapper;

import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;

import java.util.Arrays;
import java.util.List;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity // enables @PreAuthorize("hasRole('Admin')") etc. on controller/service methods going forward
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final CustomUserDetailsService customUserDetailsService;
    private final ObjectMapper objectMapper;

    // Comma-separated list of origins allowed to call this API. Defaults cover
    // local frontend dev servers; in production, set CORS_ALLOWED_ORIGINS to the
    // deployed Vercel URL (e.g. https://campuscore.vercel.app) - comma-separate
    // multiple values (e.g. preview + production URLs). Must never be "*": this
    // config also sets allowCredentials(true) below, and Spring rejects a
    // wildcard origin combined with credentials at startup.
    @Value("${app.cors.allowed-origins:http://localhost:3000,http://localhost:3001,http://localhost:5173}")
    private String allowedOrigins;

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    /**
     * Backs the global {@link AuthenticationManager} bean below: Spring Security
     * auto-detects this single AuthenticationProvider bean when building that
     * manager, wiring it to CustomUserDetailsService + the BCrypt PasswordEncoder.
     * AuthService.login() calls authenticationManager.authenticate(...), which
     * delegates to this provider.
     *
     * Spring Security 7 removed DaoAuthenticationProvider's no-arg constructor
     * and its setUserDetailsService(...) setter; the UserDetailsService is now
     * supplied via constructor injection instead. setPasswordEncoder(...) is
     * unchanged, so the BCrypt wiring below is untouched.
     */
    @Bean
    public DaoAuthenticationProvider authenticationProvider() {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider(customUserDetailsService);
        provider.setPasswordEncoder(passwordEncoder());
        return provider;
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {

        http
                .csrf(csrf -> csrf.disable())
                .cors(Customizer.withDefaults())
                .formLogin(form -> form.disable())
                .httpBasic(basic -> basic.disable())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                // Without this, Spring's default entry point returns a bare 403 with no body,
                // which is confusing to debug from the frontend. Return a clear 401 instead,
                // in the same ApiResponse envelope GlobalExceptionHandler uses, since this
                // entry point runs before the DispatcherServlet and bypasses it entirely.
                .exceptionHandling(ex -> ex.authenticationEntryPoint((request, response, authException) -> {
                        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                        response.setContentType("application/json");
                        response.setCharacterEncoding("UTF-8");

                        ApiResponse<Void> body = new ApiResponse<>();
                        body.setSuccess(false);
                        body.setMessage("Unauthorized: valid Bearer token required");

                        objectMapper.writeValue(response.getWriter(), body);
                    }))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/api/auth/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/admission/apply").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/admission/check-status").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/admission/validate-admission").permitAll()
                        .anyRequest().authenticated()
                )
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    /**
     * JwtAuthenticationFilter is also a @Component, so Spring Boot's servlet
     * auto-configuration would otherwise register it a second time as a
     * container-level filter applied to every request, on top of the explicit
     * .addFilterBefore() registration in the Security chain above. That made
     * the filter run twice per request (harmless due to the getAuthentication()
     * == null guard, but redundant JWT parsing work). Disabling the
     * auto-registration here leaves the Security-chain registration as the
     * only place it runs.
     */
    @Bean
    public FilterRegistrationBean<JwtAuthenticationFilter> jwtAuthenticationFilterRegistration(
            JwtAuthenticationFilter jwtAuthenticationFilter) {
        FilterRegistrationBean<JwtAuthenticationFilter> registration =
                new FilterRegistrationBean<>(jwtAuthenticationFilter);
        registration.setEnabled(false);
        return registration;
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(origin -> !origin.isEmpty())
                .toList());
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
}
