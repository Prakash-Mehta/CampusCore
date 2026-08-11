package com.campuscore.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AdmissionStatusUpdateDTO {

    @NotBlank(message = "Status is required")
    @Pattern(regexp = "Pending|Under Review|Approved|Rejected",
            message = "Status must be one of: Pending, Under Review, Approved, Rejected")
    private String status;

    private String remarks;
}