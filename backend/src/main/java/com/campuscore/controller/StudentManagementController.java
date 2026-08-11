package com.campuscore.controller;

import com.campuscore.dto.ApiResponse;
import com.campuscore.dto.StudentDTO;
import com.campuscore.dto.StudentProfileUpdateRequest;
import com.campuscore.service.ReportCardService;
import com.campuscore.service.StudentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/**
 * Phase 5G — migrated to the unified ApiResponse envelope.
 *
 * downloadReportCard is intentionally untouched: it returns a binary PDF,
 * explicitly excluded from the envelope by the implementation plan.
 */
@RestController
@RequestMapping("/api/studentmanagement")
@RequiredArgsConstructor
public class StudentManagementController {

    private final StudentService studentService;
    private final ReportCardService reportCardService;

    // try/catch removed entirely. Both exceptions this method could throw map
    // to an identical status whether caught here or left to
    // GlobalExceptionHandler:
    //   - AccessDeniedException (ownershipGuard)      -> 403 either way
    //   - ResourceNotFoundException (student missing) -> 404 either way
    // The only observable change is that the 404 case now carries a message
    // body instead of an empty one — an allowed shape change, not a status
    // change.
    @GetMapping("/profile/{id}")
    public ResponseEntity<ApiResponse<StudentDTO>> getStudentProfile(@PathVariable Long id) {
        StudentDTO profile = studentService.getStudentProfile(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Profile retrieved successfully", profile, null));
    }

    // try/catch removed entirely (Phase 5F). The method can throw
    // AccessDeniedException (ownershipGuard.assertStudentAccess) or
    // ResourceNotFoundException (student missing). Both now propagate to
    // GlobalExceptionHandler: AccessDeniedException -> 403 (unchanged - the
    // dedicated handleAccessDenied handler already produced this same 403);
    // ResourceNotFoundException -> 404 (intentional status change from the
    // prior local 400). The AccessDeniedException clause this catch used to
    // carry was functionally dead code - it only existed because it shared a
    // try block with the RuntimeException clause below it. See Phase 5A audit
    // (StudentProfile.jsx's handleSubmit reads only
    // error.response?.data?.message, so no frontend change is required).
    @PreAuthorize("hasRole('Student')")
    @PutMapping("/profile/{id}")
    public ResponseEntity<ApiResponse<Void>> updateStudentProfile(@PathVariable Long id,
                                                   @Valid @RequestBody StudentProfileUpdateRequest request) {
        studentService.updateStudentProfile(id, request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Profile updated successfully", null, null));
    }

    /**
     * Serves the Student Report Card as a downloadable PDF. Excluded from the
     * ApiResponse envelope by design (Family H / binary response) — unchanged
     * this phase.
     */
    @PreAuthorize("hasAnyRole('Student','Admin','Teacher')")
    @GetMapping("/reportcard/{studentId}")
    public ResponseEntity<byte[]> downloadReportCard(@PathVariable Long studentId) {
        byte[] pdf = reportCardService.generateReportCard(studentId);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDisposition(
                ContentDisposition.attachment().filename("ReportCard_" + studentId + ".pdf").build());

        return new ResponseEntity<>(pdf, headers, HttpStatus.OK);
    }
}
