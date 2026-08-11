package com.campuscore.repository;

import com.campuscore.entity.Fee;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.time.LocalDate;
import java.util.List;

@Repository
public interface FeeRepository extends JpaRepository<Fee, Long> {
    List<Fee> findByStudentStudentId(Long studentId);

    boolean existsByStudentStudentIdAndFeeTypeAndDueDate(Long studentId, String feeType, LocalDate dueDate);
}
