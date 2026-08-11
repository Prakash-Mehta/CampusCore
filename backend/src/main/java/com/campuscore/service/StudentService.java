package com.campuscore.service;

import com.campuscore.dto.StudentDTO;
import com.campuscore.dto.StudentProfileUpdateRequest;
import java.util.List;

public interface StudentService {
    List<StudentDTO> getAllStudents();

    StudentDTO getStudentById(Long id);

    // Student-facing profile: ownership-checked view of the student's own record.
    StudentDTO getStudentProfile(Long id);

    // Student-facing profile: ownership-checked update of only the fields a
    // student is allowed to change themselves (email, phone). Protected fields
    // (username, password, rollNo, className) are never touched here.
    void updateStudentProfile(Long id, StudentProfileUpdateRequest request);

    // New methods for class-based filtering
    List<String> getAllClassNames();

    List<StudentDTO> getStudentsByClassName(String className);
}

