package com.campuscore.repository;

import com.campuscore.entity.Result;
import com.campuscore.entity.Student;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ResultRepository extends JpaRepository<Result, Long> {
    
    // Find results by student ID
    List<Result> findByStudentStudentId(Long studentId);

    // Check if result exists for duplicate prevention (create/bulk upload)
    boolean existsByStudentAndSubjectAndAcademicYear(
            Student student, String subject, String academicYear);

    // Check if another result exists for duplicate prevention during editing,
    // excluding the record currently being updated
    boolean existsByStudentAndSubjectAndAcademicYearAndResultIdNot(
            Student student, String subject, String academicYear, Long resultId);
}
