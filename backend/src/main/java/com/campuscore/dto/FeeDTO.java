package com.campuscore.dto;

import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;

@Data
public class FeeDTO {
    private Long feeId;
    private Long studentId;
    private String studentName;
    private String feeType;
    private BigDecimal amount;
    private LocalDate dueDate;
    private LocalDate paidDate;
    private String status;
    private String remarks;
}
