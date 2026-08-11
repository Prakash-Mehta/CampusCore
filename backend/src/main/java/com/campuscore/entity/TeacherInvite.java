package com.campuscore.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "teacher_invites")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class TeacherInvite {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long inviteId;

    @Column(nullable = false, unique = true)
    private String inviteCode;

    @Column(nullable = false)
    private String subject;

    @Column(nullable = false)
    private String email;

    private String phone;

    @Column(nullable = false)
    private boolean claimed = false;

    @Column(nullable = false)
    private LocalDateTime createdAt;
}
