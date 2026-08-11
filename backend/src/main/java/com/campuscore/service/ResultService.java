package com.campuscore.service;

import com.campuscore.dto.ResultUpdateRequest;
import com.campuscore.dto.ResultUploadRequest;
import org.springframework.security.core.Authentication;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public interface ResultService {
    Map<String, Object> uploadBulkResults(List<ResultUploadRequest> requests, Authentication authentication);

    List<Map<String, Object>> getAllResults(String className, String subject,
                                             String academicYear, LocalDate dateFrom, LocalDate dateTo);

    List<Map<String, Object>> getStudentResults(Long studentId);

    Map<String, Object> updateResult(Long id, ResultUpdateRequest request);

    Map<String, Object> deleteResult(Long id);
}
