package com.campuscore.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

import com.campuscore.validation.ValidationPatterns;

import lombok.Data;

/**
 * Fields a Teacher is allowed to change on their own profile.
 *
 * Deliberately narrower than {@link TeacherUpdateRequest}: no username, password,
 * subject, or qualification here. Those remain admin-controlled via
 * TeacherUpdateRequest / UserController's teacher endpoints.
 */
@Data
public class TeacherProfileUpdateRequest {

    @NotBlank(message = "Email is required")
    @Email(message = ValidationPatterns.EMAIL_MESSAGE)
    private String email;

    // Blank allowed - phone is optional, matches TeacherUpdateRequest's convention.
    @Pattern(regexp = ValidationPatterns.INDIAN_PHONE_OPTIONAL, message = ValidationPatterns.PHONE_MESSAGE)
    private String phone;
}
