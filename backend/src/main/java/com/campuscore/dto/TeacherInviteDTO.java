package com.campuscore.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

// Deliberately excludes the invite code itself - the code is only ever
// delivered by email, never surfaced in the admin UI/API response.
@Data
@NoArgsConstructor
@AllArgsConstructor
public class TeacherInviteDTO {
    private Long inviteId;
    private String email;
    private String phone;
    private String subject;
    private LocalDateTime createdAt;
}
