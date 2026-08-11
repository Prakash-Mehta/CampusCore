package com.campuscore.controller;

import org.springframework.security.access.prepost.PreAuthorize;

import com.campuscore.dto.ApiResponse;
import com.campuscore.dto.AttendanceDTO;
import com.campuscore.dto.AttendanceRequest;
import com.campuscore.service.AttendanceService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/attendance")
@RequiredArgsConstructor
public class AttendanceController {

    private final AttendanceService attendanceService;

    // try/catch removed (Phase 5B): the only exception this method can throw
    // is ResourceNotFoundException (missing student), which now propagates to
    // GlobalExceptionHandler.handleResourceNotFound -> 404. This is an
    // intentional status change from the prior local 400, bringing this
    // endpoint in line with the rest of the app; see Phase 5A audit
    // (Attendance.jsx reads only err.response?.data?.message, so no frontend
    // change is required). The duplicate-attendance check below is a plain
    // boolean branch, not an exception, so it is unaffected and kept as-is.
    @PreAuthorize("hasRole('Teacher')")
    @PostMapping("/mark")
    public ResponseEntity<ApiResponse<Map<String, String>>> markAttendance(@Valid @RequestBody AttendanceRequest request) {
        boolean exists = attendanceService.checkAttendanceExists(request);
        if (exists) {
            return ResponseEntity.badRequest()
                .body(new ApiResponse<>(false, "Attendance already marked for this student on this date", null, null));
        }

        String notificationWarning = attendanceService.markAttendance(request);
        if (notificationWarning != null) {
            return ResponseEntity.ok(new ApiResponse<>(true, "Attendance marked successfully",
                    Map.of("warning", notificationWarning), null));
        }
        return ResponseEntity.ok(new ApiResponse<>(true, "Attendance marked successfully", null, null));
    }

    @PreAuthorize("hasRole('Teacher')")
    @GetMapping("/all")
    public ResponseEntity<ApiResponse<List<AttendanceDTO>>> getAllAttendance() {
        return ResponseEntity.ok(new ApiResponse<>(true, null, attendanceService.getAllAttendance(), null));
    }

    @PreAuthorize("hasAnyRole('Student','Teacher','Admin')")
    @GetMapping("/student/{studentId}")
    public ResponseEntity<ApiResponse<List<AttendanceDTO>>> getStudentAttendance(@PathVariable Long studentId) {
        return ResponseEntity.ok(new ApiResponse<>(true, null, attendanceService.getStudentAttendance(studentId), null));
    }

    // try/catch removed (Phase 5C): the service can throw
    // ResourceNotFoundException (attendance or student missing, 2 sites) or
    // ResourceAlreadyExistsException("date", ...) (another record already
    // exists for this student on this date). Both now propagate to
    // GlobalExceptionHandler: not-found -> 404 (intentional status change
    // from the prior local 400); conflict -> 400 with ApiError.field="date"
    // now populated by handleResourceExists, where the old catch built the
    // ApiResponse with a null error and silently dropped the field. See
    // Phase 5A audit (Attendance.jsx reads only err.response?.data?.message
    // and never reads .error.field, so no frontend change is required).
    @PreAuthorize("hasRole('Teacher')")
    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<Map<String, String>>> updateAttendance(@PathVariable Long id, @Valid @RequestBody AttendanceRequest request) {
        String notificationWarning = attendanceService.updateAttendance(id, request);
        if (notificationWarning != null) {
            return ResponseEntity.ok(new ApiResponse<>(true, "Attendance updated successfully",
                    Map.of("warning", notificationWarning), null));
        }
        return ResponseEntity.ok(new ApiResponse<>(true, "Attendance updated successfully", null, null));
    }

    // No try/catch: the only exception thrown (ResourceNotFoundException) is already
    // mapped by GlobalExceptionHandler to the same 404 this method returned manually.
    @PreAuthorize("hasRole('Teacher')")
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteAttendance(@PathVariable Long id) {
        attendanceService.deleteAttendance(id);
        return ResponseEntity.ok(new ApiResponse<>(true, "Attendance deleted successfully", null, null));
    }
}
