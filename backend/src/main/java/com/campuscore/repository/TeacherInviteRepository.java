package com.campuscore.repository;

import com.campuscore.entity.TeacherInvite;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TeacherInviteRepository extends JpaRepository<TeacherInvite, Long> {
    boolean existsByInviteCode(String inviteCode);

    Optional<TeacherInvite> findByInviteCode(String inviteCode);

    // Backs the admin "Pending Invites" list - only unclaimed invites are
    // eligible for reissue, so claimed ones are intentionally left out here.
    List<TeacherInvite> findByClaimedFalseOrderByCreatedAtDesc();
}
