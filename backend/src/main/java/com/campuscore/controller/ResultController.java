package com.campuscore.controller;

import org.springframework.security.access.prepost.PreAuthorize;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.campuscore.dto.ApiResponse;
import com.campuscore.dto.ResultUploadRequest;
import com.campuscore.dto.ResultUpdateRequest;
import com.campuscore.service.ResultService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/result")
@RequiredArgsConstructor
public class ResultController {

    private final ResultService resultService;

    // No try/catch (none existed before this migration either): per-record failures
    // during bulk upload are captured inside the returned summary map by
    // ResultServiceImpl, not thrown, so this endpoint always succeeds at the HTTP
    // level. The summary map (message/totalRecords/successCount/failCount/errors)
    // is relocated under "data" as-is, unchanged internally.
    @PreAuthorize("hasRole('Teacher')")
    @PostMapping("/upload-bulk")
    public ResponseEntity<ApiResponse<Map<String, Object>>> uploadBulkResults(@Valid @RequestBody List<@Valid ResultUploadRequest> requests,
                                                Authentication authentication) {
        return ResponseEntity.ok(new ApiResponse<>(true, null, resultService.uploadBulkResults(requests, authentication), null));
    }

    @PreAuthorize("hasRole('Teacher')")
    @GetMapping("/all")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getAllResults(
            @RequestParam(required = false) String className,
            @RequestParam(required = false) String subject,
            @RequestParam(required = false) String academicYear,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateTo
    ) {
        return ResponseEntity.ok(new ApiResponse<>(true, null,
                resultService.getAllResults(className, subject, academicYear, dateFrom, dateTo), null));
    }

    @PreAuthorize("hasAnyRole('Student','Teacher','Admin')")
    @GetMapping("/student/{studentId}")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getStudentResults(@PathVariable Long studentId) {
        return ResponseEntity.ok(new ApiResponse<>(true, null, resultService.getStudentResults(studentId), null));
    }

    // No try/catch: ResourceNotFoundException/InvalidRequestException thrown by the
    // service are already mapped by GlobalExceptionHandler to 404/400 - there was
    // never a controller-level catch here to reconsider.
    @PreAuthorize("hasRole('Teacher')")
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> updateResult(@PathVariable Long id, @Valid @RequestBody ResultUpdateRequest request) {
        return ResponseEntity.ok(new ApiResponse<>(true, null, resultService.updateResult(id, request), null));
    }

    // No try/catch: ResourceNotFoundException thrown by the service is already
    // mapped by GlobalExceptionHandler to 404.
    @PreAuthorize("hasRole('Teacher')")
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> deleteResult(@PathVariable Long id) {
        return ResponseEntity.ok(new ApiResponse<>(true, null, resultService.deleteResult(id), null));
    }
}
