package com.campuscore.controller;

import jakarta.validation.Valid;

import org.springframework.security.access.prepost.PreAuthorize;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.campuscore.dto.AdmissionDTO;
import com.campuscore.dto.AdmissionStatusUpdateDTO;
import com.campuscore.dto.ApiResponse;
import com.campuscore.service.AdmissionService;

import lombok.RequiredArgsConstructor;

/**
 * Phase 5F — migrated to the unified ApiResponse envelope.
 * Phase 5B (centralized exception-handling migration) — updateAdmissionStatus
 * (PUT /{id}/status) had its try/catch removed; it now lets
 * ResourceNotFoundException propagate to GlobalExceptionHandler -> 404
 * (an intentional status change from the prior local 400).
 * Phase 5E — validate-admission's try/catch removed too; it now lets
 * InvalidRequestException, ResourceNotFoundException, and
 * ResourceAlreadyExistsException all propagate to GlobalExceptionHandler.
 * Every method in this controller now follows the same thin, no-try/catch
 * shape; GlobalExceptionHandler is the sole source of status-code decisions.
 */
@RestController
@RequestMapping("/api/admission")
@RequiredArgsConstructor
public class AdmissionController {

    private final AdmissionService admissionService;

    @PostMapping("/apply")
    public ResponseEntity<ApiResponse<Map<String, Object>>> applyAdmission(
            @Valid @RequestBody AdmissionDTO admissionDTO) {
        Map<String, Object> result = admissionService.applyAdmission(admissionDTO);
        String message = (String) result.get("message");
        return ResponseEntity.ok(new ApiResponse<>(true, message, result, null));
    }

    // try/catch removed: the service now throws only ResourceNotFoundException
    // on every failure path (blank / unparseable / unknown application
    // number), and GlobalExceptionHandler.handleResourceNotFound already
    // returns the same 404 this catch used to build by hand. Dropping it only
    // changes the body from a raw {message} map to the envelope — not the
    // status.
    @GetMapping("/check-status")
    public ResponseEntity<ApiResponse<Map<String, Object>>> checkStatus(
            @RequestParam(required = false) String applicationNumber) {
        Map<String, Object> result = admissionService.checkStatus(applicationNumber);
        return ResponseEntity.ok(new ApiResponse<>(true, "Application status retrieved successfully", result, null));
    }

    // try/catch removed (Phase 5E): the service can throw InvalidRequestException
    // (blank params, unparseable/unknown application number, admission not yet
    // Approved, email mismatch, phone mismatch, or roll number not yet generated —
    // 6 sites total), ResourceNotFoundException (application number not found), or
    // ResourceAlreadyExistsException("rollNo", ...) (already registered). All three
    // now propagate to GlobalExceptionHandler: invalid-request -> 400 (unaffected);
    // not-found -> 404 (intentional status change from the prior local 400);
    // already-exists -> 400 with ApiError.field="rollNo", now populated by
    // handleResourceExists the same way this catch used to build it by hand — the
    // field behavior itself is unchanged, only which code populates it. See Phase 5A
    // audit (Register.jsx's handleVerifyAdmission reads only
    // err.response?.data?.message and never reads status code or .error.field, so no
    // frontend change is required).
    @GetMapping("/validate-admission")
    public ResponseEntity<ApiResponse<Map<String, Object>>> validateAdmission(
            @RequestParam(required = false) String applicationNumber,
            @RequestParam(required = false) String email,
            @RequestParam(required = false) String phone) {
        Map<String, Object> result = admissionService.validateAdmission(applicationNumber, email, phone);
        String message = (String) result.get("message");
        return ResponseEntity.ok(new ApiResponse<>(true, message, result, null));
    }

    @PreAuthorize("hasRole('Admin')")
    @GetMapping("/all")
    public ResponseEntity<ApiResponse<List<AdmissionDTO>>> getAllAdmissions() {
        List<AdmissionDTO> admissions = admissionService.getAllAdmissions();
        return ResponseEntity.ok(new ApiResponse<>(true, "Admissions retrieved successfully", admissions, null));
    }

    // try/catch removed: the service always throws ResourceNotFoundException
    // on a miss, and GlobalExceptionHandler already maps that to the same 404
    // this catch used to build by hand as an empty .build(). The 404 now
    // carries a message body instead of nothing — an allowed shape change,
    // not a status change.
    @PreAuthorize("hasRole('Admin')")
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<AdmissionDTO>> getAdmissionById(@PathVariable Long id) {
        AdmissionDTO admission = admissionService.getAdmissionById(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Admission retrieved successfully", admission, null));
    }

    // try/catch removed (Phase 5B): the only failure mode here is
    // ResourceNotFoundException (admission id not found), which now
    // propagates to GlobalExceptionHandler.handleResourceNotFound -> 404.
    // This is an intentional status change from the prior local 400, bringing
    // this endpoint in line with the rest of the app; see Phase 5A audit
    // (AdminManageAdmissions.jsx reads only error.response?.data?.message, so
    // no frontend change is required).
    @PreAuthorize("hasRole('Admin')")
    @PutMapping("/{id}/status")
    public ResponseEntity<ApiResponse<Void>> updateAdmissionStatus(
            @PathVariable Long id,
            @Valid @RequestBody AdmissionStatusUpdateDTO statusUpdate) {
        admissionService.updateAdmissionStatus(id, statusUpdate);
        return ResponseEntity.ok(new ApiResponse<>(true, "Admission status updated successfully", null, null));
    }

    // try/catch removed: the service throws ResourceNotFoundException on a
    // miss, which GlobalExceptionHandler already maps to the same 404 this
    // catch used to build by hand. Body shape changes (raw {message} ->
    // envelope); status does not.
    @PreAuthorize("hasRole('Admin')")
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteAdmission(@PathVariable Long id) {
        admissionService.deleteAdmission(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Admission deleted successfully", null, null));
    }
}
