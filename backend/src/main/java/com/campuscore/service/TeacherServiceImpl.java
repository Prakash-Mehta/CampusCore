package com.campuscore.service;

import com.campuscore.dto.TeacherDTO;
import com.campuscore.dto.TeacherInviteDTO;
import com.campuscore.dto.TeacherInviteRequest;
import com.campuscore.dto.TeacherProfileUpdateRequest;
import com.campuscore.dto.TeacherUpdateRequest;
import com.campuscore.entity.Teacher;
import com.campuscore.entity.TeacherInvite;
import com.campuscore.entity.User;
import com.campuscore.exception.InvalidRequestException;
import com.campuscore.exception.ResourceNotFoundException;
import com.campuscore.repository.TeacherInviteRepository;
import com.campuscore.repository.TeacherRepository;
import com.campuscore.repository.UserRepository;
import com.campuscore.security.OwnershipGuard;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.modelmapper.ModelMapper;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class TeacherServiceImpl implements TeacherService {

    private final TeacherRepository teacherRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final ModelMapper modelMapper;
    private final OwnershipGuard ownershipGuard;
    private final TeacherInviteRepository teacherInviteRepository;
    private final EmailService emailService;

    @Override
    public List<TeacherDTO> getAllTeachers() {
        List<Teacher> teachers = teacherRepository.findAll();
        return teachers.stream()
                .map(teacher -> {
                    TeacherDTO dto = modelMapper.map(teacher, TeacherDTO.class);
                    if (teacher.getUser() != null) {
                        dto.setUsername(teacher.getUser().getUsername());
                    }
                    return dto;
                })
                .collect(Collectors.toList());
    }

    @Override
    public TeacherDTO getTeacherById(Long id) {
        Teacher teacher = teacherRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Teacher not found"));
        TeacherDTO dto = modelMapper.map(teacher, TeacherDTO.class);
        if (teacher.getUser() != null) {
            dto.setUsername(teacher.getUser().getUsername());
        }
        return dto;
    }

    @Override
    @Transactional
    public void createTeacher(TeacherInviteRequest request) {
        String inviteCode = generateUniqueInviteCode();

        TeacherInvite invite = new TeacherInvite();
        invite.setInviteCode(inviteCode);
        invite.setSubject(request.getSubject());
        invite.setEmail(request.getEmail());
        invite.setPhone(request.getPhone());
        invite.setClaimed(false);
        invite.setCreatedAt(java.time.LocalDateTime.now());
        teacherInviteRepository.save(invite);

        try {
            emailService.sendTeacherInviteEmail(request.getEmail(), inviteCode, request.getSubject());
        } catch (Exception e) {
            log.error("Failed to send teacher invite email to '{}': {}", request.getEmail(), e.getMessage());
            // Don't fail the invite creation if email fails
        }
    }

    @Override
    public List<TeacherInviteDTO> getPendingInvites() {
        return teacherInviteRepository.findByClaimedFalseOrderByCreatedAtDesc().stream()
                .map(invite -> new TeacherInviteDTO(
                        invite.getInviteId(),
                        invite.getEmail(),
                        invite.getPhone(),
                        invite.getSubject(),
                        invite.getCreatedAt()))
                .collect(Collectors.toList());
    }

    /**
     * Reissues an existing unclaimed invite in place: a fresh invite code is
     * generated and overwrites the old one on the SAME row, so the previous
     * code stops resolving via findByInviteCode() immediately and no
     * duplicate TeacherInvite record is ever created. Email/phone/subject
     * and claimed=false are left untouched.
     */
    @Override
    @Transactional
    public void reissueInvite(Long inviteId) {
        TeacherInvite invite = teacherInviteRepository.findById(inviteId)
                .orElseThrow(() -> new ResourceNotFoundException("Invite not found"));

        if (invite.isClaimed()) {
            throw new InvalidRequestException("This invite has already been used and cannot be reissued.");
        }

        String newInviteCode = generateUniqueInviteCode();
        invite.setInviteCode(newInviteCode);
        teacherInviteRepository.save(invite);

        try {
            emailService.sendTeacherInviteEmail(invite.getEmail(), newInviteCode, invite.getSubject());
        } catch (Exception e) {
            log.error("Failed to send reissued teacher invite email to '{}': {}", invite.getEmail(), e.getMessage());
            // Don't fail the reissue if email fails, matching createTeacher()'s behavior
        }
    }

    /**
     * Generates a unique teacher invite code in format: TYYXX
     * YY = last 2 digits of current year
     * XX = sequential number starting from 01
     */
    private String generateUniqueInviteCode() {
        int currentYear = java.time.Year.now().getValue();
        String yearPrefix = "T" + String.valueOf(currentYear).substring(2);

        int sequentialNumber = 1;
        String inviteCode;

        do {
            inviteCode = yearPrefix + String.format("%02d", sequentialNumber);
            sequentialNumber++;

            if (sequentialNumber > 99) {
                throw new InvalidRequestException("Maximum teacher invite codes reached for year " + currentYear);
            }
        } while (teacherInviteRepository.existsByInviteCode(inviteCode));

        return inviteCode;
    }

    @Override
    @Transactional
    public void updateTeacher(Long id, TeacherUpdateRequest request) {
        Teacher teacher = teacherRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Teacher not found"));

        User user = teacher.getUser();
        if (user != null) {
            // Only update username if provided
            if (request.getUsername() != null && !request.getUsername().isEmpty()) {
                user.setUsername(request.getUsername());
            }
            // Only update password if provided
            if (request.getPassword() != null && !request.getPassword().isEmpty()) {
                user.setPassword(passwordEncoder.encode(request.getPassword()));
            }
            // Update email and phone in User entity if provided
            if (request.getEmail() != null) {
                user.setEmail(request.getEmail());
            }
            if (request.getPhone() != null) {
                user.setPhone(request.getPhone());
            }
            userRepository.save(user);
        }

        // Update teacher-specific fields
        if (request.getSubject() != null && !request.getSubject().isEmpty()) {
            teacher.setSubject(request.getSubject());
        }
        if (request.getQualification() != null) {
            teacher.setQualification(request.getQualification());
        }
        if (request.getEmail() != null) {
            teacher.setEmail(request.getEmail());
        }
        if (request.getPhone() != null) {
            teacher.setPhone(request.getPhone());
        }
        teacherRepository.save(teacher);
    }

    @Override
    @Transactional
    public void deleteTeacher(Long id) {
        Teacher teacher = teacherRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Teacher not found"));
        User user = teacher.getUser();
        teacherRepository.delete(teacher);
        if (user != null) {
            userRepository.delete(user);
        }
    }

    @Override
    public Map<String, Object> getTeacherProfile(Long id) {
        ownershipGuard.assertTeacherAccess(id);

        Teacher teacher = teacherRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Teacher not found"));

        Map<String, Object> response = new java.util.HashMap<>();

        // Teacher Info
        Map<String, Object> teacherInfo = new java.util.HashMap<>();
        teacherInfo.put("teacherId", teacher.getTeacherId());
        teacherInfo.put("username", teacher.getUser().getUsername());
        teacherInfo.put("subject", teacher.getSubject());
        teacherInfo.put("qualification", teacher.getQualification());
        teacherInfo.put("email", teacher.getEmail());
        teacherInfo.put("phone", teacher.getPhone());
        response.put("teacher", teacherInfo);

        // Additional stats can be added here in the future
        // For now, we'll keep it simple with basic information
        Map<String, Object> stats = new java.util.HashMap<>();
        stats.put("status", "Active");
        response.put("stats", stats);

        return response;
    }

    // Teacher-facing profile: update only the fields a teacher may change about
    // themselves. Username, password, subject and qualification are intentionally
    // untouched here - those stay admin-controlled via updateTeacher()/TeacherUpdateRequest.
    @Override
    @Transactional
    public void updateTeacherProfile(Long id, TeacherProfileUpdateRequest request) {
        ownershipGuard.assertTeacherAccess(id);
        Teacher teacher = teacherRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Teacher not found"));

        teacher.setEmail(request.getEmail());
        teacher.setPhone(request.getPhone());
        teacherRepository.save(teacher);

        // Keep User.email/phone in sync with Teacher's, same as updateTeacher()
        // does for the admin path - the two must not drift apart.
        User user = teacher.getUser();
        if (user != null) {
            user.setEmail(request.getEmail());
            user.setPhone(request.getPhone());
            userRepository.save(user);
        }
    }
}
