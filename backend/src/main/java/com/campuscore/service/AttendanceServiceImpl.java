package com.campuscore.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

import org.modelmapper.ModelMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.campuscore.dto.AttendanceDTO;
import com.campuscore.dto.AttendanceRequest;
import com.campuscore.entity.Attendance;
import com.campuscore.entity.Notification;
import com.campuscore.entity.Student;
import com.campuscore.exception.ResourceAlreadyExistsException;
import com.campuscore.exception.ResourceNotFoundException;
import com.campuscore.repository.AttendanceRepository;
import com.campuscore.repository.NotificationRepository;
import com.campuscore.repository.StudentRepository;
import com.campuscore.security.OwnershipGuard;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class AttendanceServiceImpl implements AttendanceService {

    private final AttendanceRepository attendanceRepository;
    private final StudentRepository studentRepository;
    private final NotificationRepository notificationRepository;
    private final ModelMapper modelMapper;
    private final EmailService emailService;
    private final OwnershipGuard ownershipGuard;

    @Override
    @Transactional
    public String markAttendance(AttendanceRequest request) {
        Long studentId = request.getStudentId();
        LocalDate date = request.getDate();
        String status = request.getStatus();

        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));

        Attendance attendance = attendanceRepository
                .findByStudentStudentIdAndDate(studentId, date)
                .orElse(new Attendance());

        attendance.setStudent(student);
        attendance.setDate(date);
        attendance.setStatus(status);

        attendanceRepository.save(attendance);

        if (status.equalsIgnoreCase("Absent")) {
            boolean notified = sendNotification(student, date, "ABSENCE");
            if (!notified) {
                return "Attendance saved, but the absence notification email failed to send.";
            }
        }
        return null;
    }

    @Override
    public boolean checkAttendanceExists(AttendanceRequest request) {
        return attendanceRepository.existsByStudentStudentIdAndDate(request.getStudentId(), request.getDate());
    }

    @Override
    public List<AttendanceDTO> getAllAttendance() {
        return attendanceRepository.findAll().stream()
                .map(a -> {
                    AttendanceDTO dto = modelMapper.map(a, AttendanceDTO.class);
                    dto.setStudentId(a.getStudent().getStudentId());
                    dto.setStudentName(a.getStudent().getUser().getUsername());
                    dto.setRollNo(a.getStudent().getRollNo());
                    dto.setClassName(a.getStudent().getClassName());
                    return dto;
                })
                .collect(Collectors.toList());
    }

    @Override
    public List<AttendanceDTO> getStudentAttendance(Long studentId) {
        ownershipGuard.assertStudentAccess(studentId);
        return attendanceRepository.findByStudentStudentId(studentId).stream()
                .map(a -> modelMapper.map(a, AttendanceDTO.class))
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public String updateAttendance(Long id, AttendanceRequest request) {
        Attendance attendance = attendanceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Attendance not found"));

        Long studentId = request.getStudentId();
        LocalDate date = request.getDate();
        String status = request.getStatus();

        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));

        boolean duplicateExists = attendanceRepository
                .existsByStudentStudentIdAndDateAndAttendanceIdNot(studentId, date, id);
        if (duplicateExists) {
            throw new ResourceAlreadyExistsException("date", "Another attendance record already exists for this student on this date");
        }

        attendance.setStudent(student);
        attendance.setDate(date);
        attendance.setStatus(status);

        attendanceRepository.save(attendance);

        if (status.equalsIgnoreCase("Absent")) {
            boolean notified = sendNotification(student, date, "ABSENCE_UPDATE");
            if (!notified) {
                return "Attendance saved, but the absence notification email failed to send.";
            }
        }
        return null;
    }

    @Override
    @Transactional
    public void deleteAttendance(Long id) {
        Attendance attendance = attendanceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Attendance not found"));
        attendanceRepository.delete(attendance);
    }

    private boolean sendNotification(Student student, java.time.LocalDate date, String type) {
        // only save notification if linked user exists (DB column is non-nullable)
        if (student.getUser() != null) {
            Notification notification = new Notification();
            notification.setUser(student.getUser());
            notification.setMessage(type.equals("ABSENCE") || type.equals("ABSENCE_UPDATE")
                    ? "You were marked Absent for " + (date != null ? date.toString() : "")
                    : "Notification");
            notification.setType(type);
            notification.setCreatedAt(LocalDateTime.now());
            notification.setRead(false);
            notificationRepository.save(notification);
        } else {
            log.warn("Skipping notification persist: student has no linked user (studentId={})", student.getStudentId());
        }
        try {
            emailService.sendAbsentNotification(student, date);
            return true;
        } catch (Exception e) {
            log.error("Failed to send absence notification email (studentId={}): {}", student.getStudentId(), e.getMessage());
            return false;
        }
    }
}
