package com.campuscore.service;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.campuscore.config.FrontendProperties;
import com.campuscore.security.CustomUserDetails;
import com.campuscore.dto.AuthResponse;
import com.campuscore.dto.LoginRequest;
import com.campuscore.dto.RegisterRequest;
import com.campuscore.entity.Admission;
import com.campuscore.entity.PasswordResetToken;
import com.campuscore.entity.Role;
import com.campuscore.entity.Student;
import com.campuscore.entity.Teacher;
import com.campuscore.entity.TeacherInvite;
import com.campuscore.entity.User;
import com.campuscore.exception.InvalidRequestException;
import com.campuscore.exception.ResourceAlreadyExistsException;
import com.campuscore.repository.AdmissionRepository;
import com.campuscore.repository.PasswordResetTokenRepository;
import com.campuscore.repository.StudentRepository;
import com.campuscore.repository.TeacherInviteRepository;
import com.campuscore.repository.TeacherRepository;
import com.campuscore.repository.UserRepository;
import com.campuscore.util.JwtUtil;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthService {

    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final TeacherRepository teacherRepository;
    private final AdmissionRepository admissionRepository;
    private final TeacherInviteRepository teacherInviteRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final EmailService emailService;
    private final AuthenticationManager authenticationManager;
    private final FrontendProperties frontendProperties;

    private static final int RESET_TOKEN_VALID_MINUTES = 30;
    private final SecureRandom secureRandom = new SecureRandom();

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        // Public self-registration must never be able to create an Admin (or any
        // other unrecognized) account. Only Student and Teacher are self-assignable
        // here; Admin accounts must be provisioned out-of-band, not through this
        // open endpoint.
        if (!"Student".equals(request.getRole()) && !"Teacher".equals(request.getRole())) {
            log.warn("Registration rejected: disallowed role '{}' requested for username '{}'",
                    request.getRole(), request.getUsername());
            throw new InvalidRequestException("Registration is only allowed for Student or Teacher roles");
        }

        // Check if username already exists
        if (userRepository.existsByUsername(request.getUsername())) {
            log.warn("Registration rejected: username '{}' already exists", request.getUsername());
            throw new ResourceAlreadyExistsException("username", "Username already exists");
        }

        // Check if email already exists. Login authenticates by email, so a
        // duplicate here would make login ambiguous - reject before user creation.
        if (userRepository.existsByEmail(request.getEmail())) {
            log.warn("Registration rejected: email '{}' already exists", request.getEmail());
            throw new ResourceAlreadyExistsException("email", "Email already exists");
        }

        TeacherInvite teacherInvite = null;
        Admission admission = null;

        if (request.getRole().equals("Student")) {

            admission = admissionRepository.findByRollNo(request.getRollNo()).orElse(null);
            if (admission == null) {
                log.warn("Registration rejected: roll number '{}' does not match any admission",
                        request.getRollNo());
                throw new InvalidRequestException(
                        "Roll number not recognized. Please complete the admission process and use the roll number from your approval email.");
            }

            // Admission may have moved out of Approved (e.g. to Under Review or
            // Rejected) between the verify step and this final submit - re-check
            // here and return the same clear, status-specific messages.
            if (!"Approved".equalsIgnoreCase(admission.getStatus())) {
                log.warn("Registration rejected: roll number '{}' matched admission with non-approved status '{}'",
                        request.getRollNo(), admission.getStatus());
                throw new InvalidRequestException(notApprovedMessage(admission.getStatus()));
            }

            if (!admission.getEmail().equalsIgnoreCase(request.getEmail())) {
                log.warn("Registration rejected: email '{}' does not match admission record for roll number '{}'",
                        request.getEmail(), request.getRollNo());
                throw new InvalidRequestException(
                        "The email you entered does not match the email on your admission record.");
            }

            if (!admission.getPhone().equals(request.getPhone())) {
                log.warn("Registration rejected: phone '{}' does not match admission record for roll number '{}'",
                        request.getPhone(), request.getRollNo());
                throw new InvalidRequestException(
                        "The phone number you entered does not match the phone number on your admission record.");
            }

            if (studentRepository.existsByRollNo(request.getRollNo())) {
                throw new ResourceAlreadyExistsException(
                        "rollNo",
                        "Roll number already exists");
            }

            if (studentRepository.existsByPhone(request.getPhone())) {
                throw new ResourceAlreadyExistsException(
                        "phone",
                        "Phone number already exists");
            }
        } else if (request.getRole().equals("Teacher")) {

            teacherInvite = teacherInviteRepository.findByInviteCode(request.getInviteCode()).orElse(null);
            if (teacherInvite == null || teacherInvite.isClaimed()) {
                log.warn("Registration rejected: invite code '{}' is invalid or already used",
                        request.getInviteCode());
                throw new InvalidRequestException(
                        "Invite code not recognized or already used. Please use the code emailed to you by the school admin.");
            }

            if (!teacherInvite.getEmail().equalsIgnoreCase(request.getEmail())) {
                log.warn("Registration rejected: email '{}' does not match invite code '{}'",
                        request.getEmail(), request.getInviteCode());
                throw new InvalidRequestException(
                        "Email does not match this invite code. Please use the email address the invite was sent to.");
            }

            if (teacherInvite.getPhone() == null || !teacherInvite.getPhone().equals(request.getPhone())) {
                log.warn("Registration rejected: phone '{}' does not match invite code '{}'",
                        request.getPhone(), request.getInviteCode());
                throw new InvalidRequestException("Phone number does not match this invite.");
            }
        }

        // Create user
        User user = new User();
        user.setUsername(request.getUsername());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(Role.valueOf(request.getRole()));
        user.setEmail(request.getEmail());
        user.setPhone(request.getPhone());

        user = userRepository.save(user);

        // Create Student or Teacher based on role
        Long studentId = null;
        Long teacherId = null;

        if (request.getRole().equals("Student")) {
            Student student = new Student();
            student.setUser(user);
            student.setRollNo(request.getRollNo());
            student.setClassName(request.getClassName());
            student.setEmail(request.getEmail());
            student.setPhone(request.getPhone());
            // admission is guaranteed non-null here: registration already returned
            // early above if no approved admission matched this roll number.
            student.setFatherEmail(admission.getFatherEmail());
            student.setMotherEmail(admission.getMotherEmail());
            student = studentRepository.save(student);
            studentId = student.getStudentId();
        } else if (request.getRole().equals("Teacher")) {
            Teacher teacher = new Teacher();
            teacher.setUser(user);
            teacher.setEmail(request.getEmail());
            teacher.setPhone(request.getPhone());
            teacher.setSubject(teacherInvite.getSubject());
            teacher = teacherRepository.save(teacher);
            teacherId = teacher.getTeacherId();

            teacherInvite.setClaimed(true);
            teacherInviteRepository.save(teacherInvite);
        }

        // Generate token
        String token = jwtUtil.generateToken(user.getUsername(), user.getRole().name());

        log.info("User registered successfully: username='{}', role={}", user.getUsername(), user.getRole());
        return new AuthResponse(
                token,
                user.getUserId(),
                user.getUsername(),
                user.getRole().name(),
                user.getEmail(),
                studentId,
                teacherId);
    }

    /**
     * Lets the Register page confirm an invite code (and the email it was sent
     * to) is real and unclaimed before the teacher submits the full form —
     * same purpose as admission verification serves for Students. Error
     * messages intentionally match the checks inside register() above.
     */
    public Map<String, Object> validateInvite(String inviteCode, String email) {
        if (isBlank(inviteCode) || isBlank(email)) {
            throw new InvalidRequestException("Invite Code and Email are required.");
        }

        TeacherInvite invite = teacherInviteRepository.findByInviteCode(inviteCode.trim()).orElse(null);

        if (invite == null || invite.isClaimed()) {
            throw new InvalidRequestException(
                    "Invite code not recognized or already used. Please use the code emailed to you by the school admin.");
        }

        if (!invite.getEmail().equalsIgnoreCase(email)) {
            throw new InvalidRequestException(
                    "Email does not match this invite code. Please use the email address the invite was sent to.");
        }

        Map<String, Object> response = new HashMap<>();
        response.put("message", "Invite code verified successfully.");
        response.put("subject", invite.getSubject());
        return response;
    }

    private boolean isBlank(String s) {
        return s == null || s.trim().isEmpty();
    }

    /**
     * Same clear, status-specific messaging used by AdmissionServiceImpl's
     * validate-admission check, kept local here since this is the final
     * registration-submit gate rather than the pre-check gate.
     */
    private String notApprovedMessage(String status) {
        if ("Under Review".equals(status)) {
            return "Your admission is currently under review. Registration is temporarily unavailable.";
        } else if ("Rejected".equals(status)) {
            return "Your admission has been rejected. Registration is not allowed.";
        } else {
            return "Your admission status is currently '" + status + "'. Registration is not available until it is approved.";
        }
    }

    public AuthResponse login(LoginRequest request) {
        // No try/catch: AuthenticationException (bad credentials) now propagates
        // to GlobalExceptionHandler, which maps it to 401. Previously this was
        // caught here and returned as a 200 with success=false - the exact
        // anti-pattern flagged in the Phase 1 analysis.
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword()));

        User user = ((CustomUserDetails) authentication.getPrincipal()).getUser();

        Long studentId = null;
        Long teacherId = null;

        if (user.getStudent() != null) {
            studentId = user.getStudent().getStudentId();
        }
        if (user.getTeacher() != null) {
            teacherId = user.getTeacher().getTeacherId();
        }

        String token = jwtUtil.generateToken(user.getUsername(), user.getRole().name());

        log.info("Login successful: username='{}', role={}", user.getUsername(), user.getRole());
        return new AuthResponse(
                token,
                user.getUserId(),
                user.getUsername(),
                user.getRole().name(),
                user.getEmail(),
                studentId,
                teacherId);
    }

    /**
     * Handles a "Forgot Password" request for any role (Admin, Teacher, or
     * Student - all share the users table, so no role branching is needed).
     *
     * Deliberately never reveals whether the email matched an account: the
     * controller always returns the same generic message regardless of what
     * happens in here. When the email doesn't match, this method is a no-op.
     */
    @Transactional
    public void forgotPassword(String email) {
        User user = userRepository.findByEmail(email).orElse(null);
        if (user == null) {
            log.info("Password reset requested for an email with no matching account");
            return;
        }

        // Only one active token per user: replace any previous one instead of
        // accumulating rows.
        passwordResetTokenRepository.findByUserId(user.getUserId())
                .ifPresent(passwordResetTokenRepository::delete);

        String token = generateSecureToken();

        PasswordResetToken resetToken = new PasswordResetToken();
        resetToken.setToken(token);
        resetToken.setUserId(user.getUserId());
        resetToken.setExpiryDate(LocalDateTime.now().plusMinutes(RESET_TOKEN_VALID_MINUTES));
        resetToken.setCreatedAt(LocalDateTime.now());
        passwordResetTokenRepository.save(resetToken);

        String resetLink = frontendProperties.url() + "/reset-password?token=" + token;
        emailService.sendPasswordResetEmail(user.getEmail(), resetLink);

        // Deliberately not logging the token value itself.
        log.info("Password reset token generated for user id={}", user.getUserId());
    }

    /**
     * Lets the Reset Password page check the token from the email link
     * before showing the new-password form. Throws with a user-facing
     * message on any invalid state (not found / expired) - same pattern as
     * validateInvite() above.
     */
    public void validateResetToken(String token) {
        getUnexpiredToken(token);
    }

    /**
     * Applies a new password for the account tied to a valid reset token,
     * then deletes the token so it cannot be reused.
     */
    @Transactional
    public void resetPassword(String token, String newPassword) {
        PasswordResetToken resetToken = getUnexpiredToken(token);

        User user = userRepository.findById(resetToken.getUserId())
                .orElseThrow(() -> new InvalidRequestException("This password reset link is invalid or has expired."));

        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);

        passwordResetTokenRepository.delete(resetToken);

        log.info("Password reset completed for user id={}", user.getUserId());
    }

    private PasswordResetToken getUnexpiredToken(String token) {
        PasswordResetToken resetToken = passwordResetTokenRepository.findByToken(token).orElse(null);
        if (resetToken == null || resetToken.getExpiryDate().isBefore(LocalDateTime.now())) {
            throw new InvalidRequestException("This password reset link is invalid or has expired.");
        }
        return resetToken;
    }

    /** 256 bits of randomness, URL-safe encoded so it drops cleanly into a query param. */
    private String generateSecureToken() {
        byte[] randomBytes = new byte[32];
        secureRandom.nextBytes(randomBytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes);
    }
}
