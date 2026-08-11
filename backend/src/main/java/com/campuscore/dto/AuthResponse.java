package com.campuscore.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Pure authentication-data payload. As of Phase 5I this no longer carries
 * success/message — those live in the ApiResponse envelope that wraps this
 * DTO at the controller layer. Every soft-failure path that used to return
 * an AuthResponse with success=false now throws instead (see AuthService).
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class AuthResponse {
    private String token;
    private Long userId;
    private String username;
    private String role;
    private String email;
    private Long studentId;
    private Long teacherId;
}
