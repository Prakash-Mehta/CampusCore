package com.campuscore.service;

import com.campuscore.dto.AttendanceDTO;
import com.campuscore.dto.AttendanceRequest;
import java.util.List;

public interface AttendanceService {
    // Returns null on full success, or a warning message if attendance was
    // saved but the absence notification email failed to send.
    String markAttendance(AttendanceRequest request);

    List<AttendanceDTO> getAllAttendance();

    List<AttendanceDTO> getStudentAttendance(Long studentId);

    String updateAttendance(Long id, AttendanceRequest request);

    void deleteAttendance(Long id);

    boolean checkAttendanceExists(AttendanceRequest request);
}
