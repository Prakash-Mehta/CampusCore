package com.campuscore.dto;

import lombok.Data;

import java.util.List;

/**
 * Summary of a class-wide fee assignment batch: totals plus a per-student
 * breakdown so the caller can see exactly who was skipped or failed and why.
 */
@Data
public class AssignFeeByClassResponse {

    private String className;
    private int totalStudents;
    private int assignedCount;
    private int skippedDuplicateCount;
    private int failedCount;

    private List<FeeAssignmentResultDTO> results;
}
