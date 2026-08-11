package com.campuscore.controller;

import org.springframework.security.access.prepost.PreAuthorize;

import com.campuscore.dto.ApiResponse;
import com.campuscore.dto.StudentDTO;
import com.campuscore.dto.TeacherDTO;
import com.campuscore.dto.TeacherInviteDTO;
import com.campuscore.dto.TeacherInviteRequest;
import com.campuscore.dto.TeacherUpdateRequest;
import com.campuscore.service.StudentService;
import com.campuscore.service.TeacherService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/user")
@RequiredArgsConstructor
public class UserController {

    private final StudentService studentService;
    private final TeacherService teacherService;

    @PreAuthorize("hasAnyRole('Admin','Teacher')")
    @GetMapping("/students")
    public ResponseEntity<ApiResponse<List<StudentDTO>>> getAllStudents() {
        List<StudentDTO> students = studentService.getAllStudents();
        return ResponseEntity.ok(new ApiResponse<>(true, "Students retrieved successfully", students, null));
    }

    // try/catch removed: the service throws only ResourceNotFoundException on
    // a miss, and GlobalExceptionHandler already maps that to the same 404
    // this catch used to build by hand as an empty .build(). Only the body
    // changes (empty -> enveloped), not the status.
    @PreAuthorize("hasAnyRole('Admin','Teacher')")
    @GetMapping("/students/{id}")
    public ResponseEntity<ApiResponse<StudentDTO>> getStudentById(@PathVariable Long id) {
        StudentDTO student = studentService.getStudentById(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Student retrieved successfully", student, null));
    }

    @PreAuthorize("hasAnyRole('Admin','Teacher')")
    @GetMapping("/classes")
    public ResponseEntity<ApiResponse<List<String>>> getAllClasses() {
        List<String> classes = studentService.getAllClassNames();
        return ResponseEntity.ok(new ApiResponse<>(true, "Classes retrieved successfully", classes, null));
    }

    @PreAuthorize("hasAnyRole('Admin','Teacher')")
    @GetMapping("/students/class/{className}")
    public ResponseEntity<ApiResponse<List<StudentDTO>>> getStudentsByClass(@PathVariable String className) {
        List<StudentDTO> students = studentService.getStudentsByClassName(className);
        return ResponseEntity.ok(new ApiResponse<>(true, "Students retrieved successfully", students, null));
    }



    @PreAuthorize("hasRole('Admin')")
    @GetMapping("/teachers")
    public ResponseEntity<ApiResponse<List<TeacherDTO>>> getAllTeachers() {
        List<TeacherDTO> teachers = teacherService.getAllTeachers();
        return ResponseEntity.ok(new ApiResponse<>(true, "Teachers retrieved successfully", teachers, null));
    }

    // try/catch removed: the only exception this method can throw is
    // ResourceNotFoundException on a miss, and GlobalExceptionHandler already
    // maps that to the same 404 this catch used to build by hand as an empty
    // .build(). Only the body changes (empty -> enveloped), not the status.
    // (Same reasoning already applied to getStudentById above.)
    @PreAuthorize("hasRole('Admin')")
    @GetMapping("/teachers/{id}")
    public ResponseEntity<ApiResponse<TeacherDTO>> getTeacherById(@PathVariable Long id) {
        TeacherDTO teacher = teacherService.getTeacherById(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Teacher retrieved successfully", teacher, null));
    }

    // try/catch removed: createTeacher() only ever throws InvalidRequestException
    // (invite-code space exhausted for the year), which GlobalExceptionHandler
    // already maps to the same 400 this catch used to build by hand. No other
    // throw site exists in the service method (email is not a unique column on
    // TeacherInvite, so no duplicate-key path exists here either). Status
    // unchanged; only the body moves from a raw Map to ApiResponse.
    @PreAuthorize("hasRole('Admin')")
    @PostMapping("/teachers")
    public ResponseEntity<ApiResponse<Void>> createTeacher(@Valid @RequestBody TeacherInviteRequest request) {
        teacherService.createTeacher(request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Invite code generated and emailed to the teacher", null, null));
    }

    // try/catch removed (Phase 5B): updateTeacher() throws
    // ResourceNotFoundException (teacher missing) via orElseThrow, which now
    // propagates to GlobalExceptionHandler.handleResourceNotFound -> 404 -
    // an intentional status change from the prior local 400. A duplicate
    // email/username also now flows to GlobalExceptionHandler's
    // DataIntegrityViolationException handler instead of surfacing a raw SQL
    // message. See Phase 5A audit (AdminManageTeachers.jsx reads only
    // error.response?.data?.message, so no frontend change is required).
    @PreAuthorize("hasRole('Admin')")
    @PutMapping("/teachers/{id}")
    public ResponseEntity<ApiResponse<Void>> updateTeacher(@PathVariable Long id, @Valid @RequestBody TeacherUpdateRequest request) {
        teacherService.updateTeacher(id, request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Teacher updated successfully", null, null));
    }

    // try/catch removed: deleteTeacher()'s only throw site is
    // ResourceNotFoundException (teacher missing) via orElseThrow, and this
    // catch already mapped that to 404 - identical to what
    // GlobalExceptionHandler produces on its own. Only the body changes
    // (empty -> enveloped with a message), not the status.
    @PreAuthorize("hasRole('Admin')")
    @DeleteMapping("/teachers/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteTeacher(@PathVariable Long id) {
        teacherService.deleteTeacher(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Teacher deleted successfully", null, null));
    }

    @PreAuthorize("hasRole('Admin')")
    @GetMapping("/teacher-invites")
    public ResponseEntity<ApiResponse<List<TeacherInviteDTO>>> getPendingInvites() {
        List<TeacherInviteDTO> invites = teacherService.getPendingInvites();
        return ResponseEntity.ok(new ApiResponse<>(true, "Pending invites retrieved successfully", invites, null));
    }

    // try/catch removed (Phase 5D): reissueInvite() can throw BOTH
    // ResourceNotFoundException (invite missing) and InvalidRequestException
    // (already claimed). Both now propagate to GlobalExceptionHandler:
    // not-found -> 404 (intentional status change from the prior local 400);
    // already-claimed -> 400 (unaffected). The email-send failure inside the
    // service is caught and logged there, never propagates. See Phase 5A
    // audit (AdminManageTeachers.jsx's confirmReissue reads only
    // error.response?.data?.message, so no frontend change is required).
    @PreAuthorize("hasRole('Admin')")
    @PostMapping("/teacher-invites/{id}/reissue")
    public ResponseEntity<ApiResponse<Void>> reissueInvite(@PathVariable Long id) {
        teacherService.reissueInvite(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "A new invite code has been generated and emailed successfully.", null, null));
    }
}
