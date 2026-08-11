package com.campuscore.dto;

import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import lombok.Data;

/**
 * All fields optional - only non-null fields are applied (partial update).
 */
@Data
public class ResultUpdateRequest {

    private Long studentId;

    private String subject;

    @PositiveOrZero(message = "Marks must be zero or positive")
    private Double marks;

    @Positive(message = "Max marks must be positive")
    private Double maxMarks;

    private String remarks;

    private String academicYear;
}
