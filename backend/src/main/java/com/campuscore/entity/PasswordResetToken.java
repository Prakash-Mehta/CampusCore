package com.campuscore.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * A single-use, time-limited token issued for the "Forgot Password" flow.
 *
 * Deliberately holds only {@code userId} (not a JPA relationship to
 * {@link User}) so this feature never requires touching User.java.
 *
 * At most one row exists per user at any time:
 *  - a new forgot-password request deletes any prior row for that user
 *    before inserting a new one (AuthService#forgotPassword), and
 *  - the unique constraint on userId backs that up at the DB level.
 * A successful reset deletes the row outright (AuthService#resetPassword),
 * which is what makes the token single-use.
 */
@Entity
@Table(name = "password_reset_tokens")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class PasswordResetToken {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String token;

    @Column(nullable = false, unique = true)
    private Long userId;

    @Column(nullable = false)
    private LocalDateTime expiryDate;

    @Column(nullable = false)
    private LocalDateTime createdAt;
}
