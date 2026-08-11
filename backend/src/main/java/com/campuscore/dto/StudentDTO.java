package com.campuscore.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class StudentDTO {
    private Long studentId;
    private String username;
    private String rollNo;
    private String className;
    private String email;
    private String phone;
    private String fatherEmail;
    private String motherEmail;
}
