package com.campuscore.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;

import com.campuscore.validation.ValidationPatterns;

import lombok.Data;

@Data
public class TeacherUpdateRequest {

    // All fields are optional here — original only updated a field when it was provided.
    @Pattern(regexp = "^$|^[A-Za-z][A-Za-z0-9_.]*$", message = "Username must start with a letter")
    private String username;

    @Pattern(regexp = "^$|^(?=.*[a-z])(?=.*[A-Z])(?=.*[\\W_]).{8,}$",
            message = "Password must contain uppercase, lowercase, special char and be 8+ characters")
    private String password;

    @Email(message = ValidationPatterns.EMAIL_MESSAGE)
    private String email;

    @Pattern(regexp = ValidationPatterns.INDIAN_PHONE_OPTIONAL, message = ValidationPatterns.PHONE_MESSAGE)
    private String phone;

    private String subject;

    private String qualification;
}
