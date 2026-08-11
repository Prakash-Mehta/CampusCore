package com.campuscore.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

import com.campuscore.validation.ValidationPatterns;

import lombok.Data;

@Data
public class TeacherInviteRequest {

    @NotBlank(message = "Email is required")
    @Email(message = ValidationPatterns.EMAIL_MESSAGE)
    private String email;

    // Required at invite time - the admin form marks phone as mandatory when creating
    // a new invite (see AdminManageTeachers.jsx), and the teacher must later re-enter
    // this exact number to complete registration.
    @NotBlank(message = "Phone number is required")
    @Pattern(regexp = ValidationPatterns.INDIAN_PHONE, message = ValidationPatterns.PHONE_MESSAGE)
    private String phone;

    @NotBlank(message = "Subject is required")
    private String subject;
}
