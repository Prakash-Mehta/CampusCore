package com.campuscore.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Binds the "app.admin.*" properties (application.properties).
 * Replaces the individual @Value("${app.admin.username}") /
 * @Value("${app.admin.email}") / @Value("${app.admin.password}") fields
 * previously injected into AdminSeeder.
 */
@ConfigurationProperties(prefix = "app.admin")
public record AdminProperties(String username, String email, String password) {
}
