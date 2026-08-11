package com.campuscore.controller;

import com.campuscore.dto.ApiResponse;
import com.campuscore.dto.TeacherProfileUpdateRequest;
import com.campuscore.service.TeacherService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/teachermanagement")
@RequiredArgsConstructor
public class TeacherManagementController {

    private final TeacherService teacherService;

    // No try/catch: the only exceptions thrown here (AccessDeniedException,
    // ResourceNotFoundException) are already mapped by GlobalExceptionHandler
    // to the same 403/404 status codes this method used to return manually.
    @GetMapping("/profile/{id}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getTeacherProfile(@PathVariable Long id) {
        Map<String, Object> profile = teacherService.getTeacherProfile(id);
        return ResponseEntity.ok(new ApiResponse<>(true, null, profile, null));
    }

    // Self-service only: a teacher editing their own email/phone. Admin's
    // full-field teacher update (including subject/qualification/username/password)
    // stays on PUT /api/user/teachers/{id}.
    //
    // try/catch removed entirely (Phase 5F). Identical situation to
    // StudentManagementController.updateStudentProfile: the method can throw
    // AccessDeniedException (ownershipGuard.assertTeacherAccess) or
    // ResourceNotFoundException (teacher missing). Both now propagate to
    // GlobalExceptionHandler: AccessDeniedException -> 403 (unchanged - the
    // dedicated handleAccessDenied handler already produced this same 403);
    // ResourceNotFoundException -> 404 (intentional status change from the
    // prior local 400). See Phase 5A audit (TeacherProfile.jsx's handleSubmit
    // reads only error.response?.data?.message, so no frontend change is
    // required).
    @PreAuthorize("hasRole('Teacher')")
    @PutMapping("/profile/{id}")
    public ResponseEntity<ApiResponse<Void>> updateTeacherProfile(@PathVariable Long id,
                                                   @Valid @RequestBody TeacherProfileUpdateRequest request) {
        teacherService.updateTeacherProfile(id, request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Profile updated successfully", null, null));
    }
}
