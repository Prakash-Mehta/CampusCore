package com.campuscore.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Outcome of attempting to create a fee for a single student as part of a
 * class-wide assignment batch.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class FeeAssignmentResultDTO {

    private Long studentId;
    private String rollNo;
    private String studentName;

    // One of: ASSIGNED, SKIPPED_DUPLICATE, FAILED
    private String outcome;

    private String message;
}
