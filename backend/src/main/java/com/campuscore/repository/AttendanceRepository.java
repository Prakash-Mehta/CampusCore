package com.campuscore.repository;

import com.campuscore.entity.Attendance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface AttendanceRepository extends JpaRepository<Attendance, Long> {
    List<Attendance> findByStudentStudentId(Long studentId);

    Optional<Attendance> findByStudentStudentIdAndDate(Long studentId, LocalDate date);

    boolean existsByStudentStudentIdAndDate(Long studentId, LocalDate date);

    boolean existsByStudentStudentIdAndDateAndAttendanceIdNot(Long studentId, LocalDate date, Long attendanceId);
}
