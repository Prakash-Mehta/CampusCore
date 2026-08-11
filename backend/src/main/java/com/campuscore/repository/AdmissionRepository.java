package com.campuscore.repository;

import com.campuscore.entity.Admission;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface AdmissionRepository extends JpaRepository<Admission, Long> {
    Optional<Admission> findByRollNo(String rollNo);

    boolean existsByRollNo(String rollNo);

    long countByRollNoStartingWith(String prefix);
}
