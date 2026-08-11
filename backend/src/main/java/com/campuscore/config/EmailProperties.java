package com.campuscore.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Binds the "app.mail.sender.*" properties (application.properties).
 * Replaces the individual @Value("${app.mail.sender.name}") /
 * @Value("${app.mail.sender.email}") fields previously injected into
 * EmailService.
 */
@ConfigurationProperties(prefix = "app.mail.sender")
public record EmailProperties(String name, String email) {
}
