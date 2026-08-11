package com.campuscore.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Generic response envelope for the unified API response contract.
 * Wraps every JSON endpoint response across all 9 controllers as of
 * Phase 6, with the sole exceptions of AuthController.health() (plain
 * string) and StudentManagementController.downloadReportCard() (binary
 * PDF), both intentionally excluded from the envelope by design.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ApiResponse<T> {
    private boolean success;
    private String message;
    private T data;
    private ApiError error;
}
