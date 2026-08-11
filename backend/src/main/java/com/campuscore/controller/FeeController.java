package com.campuscore.controller;

import org.springframework.security.access.prepost.PreAuthorize;

import com.campuscore.dto.ApiResponse;
import com.campuscore.dto.AssignFeeByClassRequest;
import com.campuscore.dto.AssignFeeByClassResponse;
import com.campuscore.dto.FeeCreateRequest;
import com.campuscore.dto.FeeDTO;
import com.campuscore.dto.FeeUpdateRequest;
import com.campuscore.service.FeeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/studentmanagement/fee")
@RequiredArgsConstructor
public class FeeController {

    private final FeeService feeService;

    // try/catch removed (Phase 5C): the service can throw
    // ResourceNotFoundException (student missing), InvalidRequestException
    // (paid-date consistency), or ResourceAlreadyExistsException("dueDate",
    // ...) (duplicate fee for this student/type/due-date). All three now
    // propagate to GlobalExceptionHandler: not-found -> 404 (intentional
    // status change from the prior local 400); invalid-request -> 400
    // (unaffected); conflict -> 400 with ApiError.field="dueDate" now
    // populated by handleResourceExists, where the old catch built the
    // ApiResponse with a null error and silently dropped the field. See
    // Phase 5A audit (FeeManagement.jsx reads only
    // error.response?.data?.message and never reads .error.field, so no
    // frontend change is required).
    @PreAuthorize("hasRole('Admin')")
    @PostMapping
    public ResponseEntity<ApiResponse<Void>> createFee(@Valid @RequestBody FeeCreateRequest request) {
        feeService.createFee(request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Fee created successfully", null, null));
    }

    // New: assign one fee to every student in a class. Reuses
    // StudentRepository.findByClassName (via FeeService) for the class
    // lookup; does not touch the manual createFee endpoint above.
    //
    // try/catch removed (Phase 5D): the service can throw ResourceNotFoundException
    // (empty/unknown class) or InvalidRequestException (paid-date consistency). Both
    // now propagate to GlobalExceptionHandler: not-found -> 404 (intentional status
    // change from the prior local 400); invalid-request -> 400 (unaffected).
    // Per-student duplicate/save failures stay wrapped inside the service's own loop
    // and are reported in the response body's results array - they never reach this
    // method, so they're unaffected by this change. See Phase 5A audit
    // (FeeManagement.jsx's handleAssignSubmit reads only error.response?.data?.message
    // and never reads status code, so no frontend change is required).
    @PreAuthorize("hasRole('Admin')")
    @PostMapping("/assign-by-class")
    public ResponseEntity<ApiResponse<AssignFeeByClassResponse>> assignFeeToClass(@Valid @RequestBody AssignFeeByClassRequest request) {
        AssignFeeByClassResponse response = feeService.assignFeeToClass(request);
        return ResponseEntity.ok(new ApiResponse<>(true, null, response, null));
    }

    @PreAuthorize("hasRole('Admin')")
    @GetMapping("/all")
    public ResponseEntity<ApiResponse<List<FeeDTO>>> getAllFees() {
        return ResponseEntity.ok(new ApiResponse<>(true, null, feeService.getAllFees(), null));
    }

    @PreAuthorize("hasAnyRole('Student','Admin')")
    @GetMapping("/student/{studentId}")
    public ResponseEntity<ApiResponse<List<FeeDTO>>> getStudentFees(@PathVariable Long studentId) {
        return ResponseEntity.ok(new ApiResponse<>(true, null, feeService.getStudentFees(studentId), null));
    }

    // try/catch removed (Phase 5D): a missing fee or missing student (2 sites) throws
    // ResourceNotFoundException, which now propagates to GlobalExceptionHandler -> 404
    // (intentional status change from the prior local 400). The paid-date consistency
    // InvalidRequestException path is unaffected - GlobalExceptionHandler already
    // returns 400 for it. See Phase 5A audit (FeeManagement.jsx's handleSubmit reads
    // only error.response?.data?.message, so no frontend change is required).
    @PreAuthorize("hasRole('Admin')")
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> updateFee(@PathVariable Long id, @Valid @RequestBody FeeUpdateRequest request) {
        feeService.updateFee(id, request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Fee updated successfully", null, null));
    }

    // No try/catch: the only exception thrown (ResourceNotFoundException) is already
    // mapped by GlobalExceptionHandler to the same 404 this method returned manually.
    @PreAuthorize("hasRole('Admin')")
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteFee(@PathVariable Long id) {
        feeService.deleteFee(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Fee deleted successfully", null, null));
    }
}
