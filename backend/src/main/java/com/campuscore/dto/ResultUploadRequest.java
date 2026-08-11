package com.campuscore.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.Data;

@Data
public class ResultUploadRequest {

    @NotNull(message = "Student ID is required")
    private Long studentId;

    @NotBlank(message = "Subject is required")
    private String subject;

    @NotNull(message = "Marks are required")
    @PositiveOrZero(message = "Marks must be zero or positive")
    private Double marks;

    @Positive(message = "Max marks must be positive")
    private Double maxMarks;

    private String remarks;

    private String academicYear;
}
