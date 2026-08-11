package com.campuscore.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Request payload for assigning the same fee to every student in a class.
 * Mirrors FeeCreateRequest's field-level validation (minus studentId, plus
 * className) so per-student fee creation goes through identical checks.
 */
@Data
public class AssignFeeByClassRequest {

    @NotBlank(message = "Class name is required")
    private String className;

    @NotBlank(message = "Fee type is required")
    private String feeType;

    @NotNull(message = "Amount is required")
    @Positive(message = "Amount must be greater than zero")
    private BigDecimal amount;

    @NotNull(message = "Due date is required")
    private LocalDate dueDate;

    private LocalDate paidDate;

    @NotBlank(message = "Status is required")
    private String status;

    private String remarks;
}
