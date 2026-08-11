package com.campuscore.config;

import com.campuscore.entity.Role;
import com.campuscore.entity.User;
import com.campuscore.repository.UserRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Seeds exactly one Admin account on startup, if and only if no Admin exists yet.
 *
 * This is the ONLY path to an Admin account: AuthService.register() deliberately
 * refuses to self-register as Admin (Student/Teacher only), and every
 * admin-management endpoint requires an existing Admin's JWT to call it. Without
 * this seeder there is no in-app way to create the first Admin at all.
 *
 * Idempotent: on every restart after the first, existsByRole(Admin) is true and
 * run() returns immediately without writing anything.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class AdminSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AdminProperties adminProperties;

    @Override
    public void run(String... args) {
        if (userRepository.existsByRole(Role.Admin)) {
            return;
        }

        User admin = new User();
        admin.setUsername(adminProperties.username());
        admin.setEmail(adminProperties.email());
        admin.setPassword(passwordEncoder.encode(adminProperties.password()));
        admin.setRole(Role.Admin);
        userRepository.save(admin);

        // Login is by EMAIL, not username (see AuthService.login). Logged at WARN
        // so this still shows up even if logging.level.com.campuscore is raised
        // above DEBUG in production. Password is intentionally never logged -
        // it's set via the ADMIN_PASSWORD env var (or its default) and should be
        // looked up there, not read from logs.
        log.warn("No Admin account existed, so one was seeded automatically. Log in with "
                        + "email='{}' using the configured ADMIN_PASSWORD (or its default). "
                        + "Override via ADMIN_USERNAME/ADMIN_EMAIL/ADMIN_PASSWORD env vars, and "
                        + "change the password after first login.",
                adminProperties.email());
    }
}
