package com.campuscore.dto;

import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Error detail carried inside ApiResponse.error. Both fields are optional:
 * field is set for field-specific errors (validation, duplicates), details
 * is set for multi-error validation responses.
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ApiError {
    private String field;
    private List<String> details;
}
