package com.campuscore.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Binds the "app.frontend.*" properties (application.properties).
 * Replaces the @Value("${app.frontend.url}") field previously injected
 * into AuthService (used to build the password reset link).
 */
@ConfigurationProperties(prefix = "app.frontend")
public record FrontendProperties(String url) {
}
