package com.campuscore.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

import com.campuscore.validation.ValidationPatterns;

import lombok.Data;

/**
 * Fields a Student is allowed to change on their own profile.
 *
 * Intentionally limited to email and phone: no username, password, rollNo,
 * or className here. There is no path (self-service or admin) that changes
 * those fields anymore.
 */
@Data
public class StudentProfileUpdateRequest {

    @NotBlank(message = "Email is required")
    @Email(message = ValidationPatterns.EMAIL_MESSAGE)
    private String email;

    // Blank allowed - phone is optional.
    @Pattern(regexp = ValidationPatterns.INDIAN_PHONE_OPTIONAL, message = ValidationPatterns.PHONE_MESSAGE)
    private String phone;
}
