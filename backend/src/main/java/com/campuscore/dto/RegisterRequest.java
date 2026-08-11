package com.campuscore.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

import com.campuscore.validation.ValidationPatterns;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RegisterRequest {

    @NotBlank(message = "Username is required")
    @Pattern(regexp = "^[A-Za-z][A-Za-z0-9_.]*$", message = "Username must start with a letter")
    private String username;

    @NotBlank(message = "Password is required")
    @Pattern(regexp = "^(?=.*[a-z])(?=.*[A-Z])(?=.*[\\W_]).{8,}$", message = "Password must contain uppercase, lowercase, special char and be 8+ characters")
    private String password;

    @NotBlank(message = "Role is required")
    private String role;

    @NotBlank(message = "Email is required")
    @Email(message = ValidationPatterns.EMAIL_MESSAGE)
    private String email;

    // Blank allowed here - the actual "is this phone present/correct" check happens
    // against the matching admission/invite record in AuthService. This just rejects
    // clearly malformed values early with a friendly message.
    @Pattern(regexp = ValidationPatterns.INDIAN_PHONE_OPTIONAL, message = ValidationPatterns.PHONE_MESSAGE)
    private String phone;

    private String rollNo;
    private String className;
    private String inviteCode;
}