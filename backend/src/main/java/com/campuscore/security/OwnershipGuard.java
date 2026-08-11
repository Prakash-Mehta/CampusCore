package com.campuscore.security;

import com.campuscore.repository.StudentRepository;
import com.campuscore.repository.TeacherRepository;
import com.campuscore.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import lombok.extern.slf4j.Slf4j;

/**
 * Row-level ownership checks for student-scoped data (attendance, fees, results, etc).
 *
 * @PreAuthorize on the controller only confirms *role* (Student/Teacher/Admin) — it can't
 * tell whether the studentId in the URL/body belongs to the caller. This guard closes that
 * gap: Admin/Teacher may access any student's records, but a Student may only access their
 * own, identified by matching the authenticated username to Student.user.username.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class OwnershipGuard {

    private final StudentRepository studentRepository;
    private final TeacherRepository teacherRepository;
    private final UserRepository userRepository;

    /**
     * Throws AccessDeniedException unless the current user is an Admin/Teacher,
     * or a Student whose own record matches the given studentId.
     */
    public void assertStudentAccess(Long studentId) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();

        boolean isPrivileged = auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_Admin") || a.getAuthority().equals("ROLE_Teacher"));
        if (isPrivileged) {
            return;
        }

        boolean isOwnRecord = studentRepository.findById(studentId)
                .map(s -> s.getUser().getUsername().equals(auth.getName()))
                .orElse(false);

        if (!isOwnRecord) {
            log.warn("Access denied: user '{}' attempted to access student record id={}", auth.getName(), studentId);
            throw new AccessDeniedException("You do not have permission to access this student's records");
        }
    }

    /**
     * Throws AccessDeniedException unless the current user is an Admin, or the Teacher
     * whose own record matches the given teacherId. Unlike student records, other Teachers
     * are NOT privileged here — a teacher's contact details (email/phone) are not something
     * a colleague has a legitimate need to fetch by guessing IDs.
     */
    public void assertTeacherAccess(Long teacherId) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();

        boolean isAdmin = auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_Admin"));
        if (isAdmin) {
            return;
        }

        boolean isOwnRecord = teacherRepository.findById(teacherId)
                .map(t -> t.getUser().getUsername().equals(auth.getName()))
                .orElse(false);

        if (!isOwnRecord) {
            log.warn("Access denied: user '{}' attempted to access teacher record id={}", auth.getName(), teacherId);
            throw new AccessDeniedException("You do not have permission to access this teacher's profile");
        }
    }

    /**
     * Throws AccessDeniedException unless the current user is an Admin, or their own
     * account matches the given userId. For resources (like notifications) that belong
     * to any User regardless of role, rather than specifically a Student or Teacher.
     */
    public void assertUserAccess(Long userId) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();

        boolean isAdmin = auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_Admin"));
        if (isAdmin) {
            return;
        }

        boolean isOwnAccount = userRepository.findById(userId)
                .map(u -> u.getUsername().equals(auth.getName()))
                .orElse(false);

        if (!isOwnAccount) {
            log.warn("Access denied: user '{}' attempted to access user id={}", auth.getName(), userId);
            throw new AccessDeniedException("You do not have permission to access this resource");
        }
    }
}
