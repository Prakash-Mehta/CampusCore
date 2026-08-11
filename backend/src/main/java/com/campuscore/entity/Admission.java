package com.campuscore.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "admissions")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Admission {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long admissionId;

    // Not a persisted column — mirrors .NET, which never stores an application
    // number and instead always formats it as APP{admissionId:00000} on demand.
    // Kept as a getter (not a field) so Lombok @Data doesn't generate a setter
    // for it, and so ModelMapper still picks it up when mapping to AdmissionDTO.
    @Transient
    public String getApplicationNumber() {
        return admissionId != null ? String.format("APP%05d", admissionId) : null;
    }

    // Personal Details
    @Column(nullable = false)
    private String firstName;

    @Column(nullable = false)
    private String lastName;

    @Column(nullable = false)
    private LocalDate dateOfBirth;

    @Column(nullable = false)
    private String gender;

    @Column(nullable = false)
    private String email;

    @Column(nullable = false)
    private String phone;

    @Column(nullable = false)
    private String address;

    @Column(nullable = false)
    private String city;

    @Column(nullable = false)
    private String state;

    @Column(nullable = false)
    private String pincode;

    // Academic Information
    @Column(nullable = false)
    private String appliedClass;

    @Column(nullable = false)
    private String academicYear;

    // Parent/Guardian Information
    @Column(nullable = false)
    private String fatherName;

    @Column(nullable = false)
    private String fatherOccupation;

    @Column(nullable = false)
    private String fatherPhone;

    @Column(nullable = false)
    private String fatherEmail;

    @Column(nullable = false)
    private String motherName;

    @Column(nullable = false)
    private String motherOccupation;

    @Column(nullable = false)
    private String motherPhone;

    @Column(nullable = false)
    private String motherEmail;

    private String guardianName;
    private String guardianRelation;
    private String guardianPhone;

    // Previous School Information
    private String previousSchool;
    private String previousClass;
    private Double previousMarks;

    // Application Status
    @Column(nullable = false)
    private String status; // Pending, Under Review, Approved, Rejected

    @Column(nullable = false)
    private LocalDateTime applicationDate;

    private String remarks;

    // Roll Number (generated when approved) — null until then.
    // Format mirrors .NET: STU{year}{seq:000}, e.g. STU2026007.
    @Column(unique = true)
    private String rollNo;
}
