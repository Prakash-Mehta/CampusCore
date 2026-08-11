package com.campuscore.dto;

import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class FeeUpdateRequest {

    // All fields optional here — original only updated a field when it was provided.
    private Long studentId;

    private String feeType;

    @Positive(message = "Amount must be greater than zero")
    private BigDecimal amount;

    private LocalDate dueDate;

    private LocalDate paidDate;

    @Pattern(regexp = "Paid|Unpaid", message = "Status must be one of: Paid, Unpaid")
    private String status;

    private String remarks;
}
