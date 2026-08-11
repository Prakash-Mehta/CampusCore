package com.campuscore.service;

import com.campuscore.dto.StudentDTO;
import com.campuscore.dto.StudentProfileUpdateRequest;
import com.campuscore.entity.*;
import com.campuscore.exception.ResourceNotFoundException;
import com.campuscore.repository.*;
import lombok.RequiredArgsConstructor;
import org.modelmapper.ModelMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.campuscore.security.OwnershipGuard;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class StudentServiceImpl implements StudentService {

    private final StudentRepository studentRepository;
    private final UserRepository userRepository;
    private final ModelMapper modelMapper;
    private final OwnershipGuard ownershipGuard;

    @Override
    public List<StudentDTO> getAllStudents() {
        List<Student> students = studentRepository.findAll();
        return students.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    @Override
    public StudentDTO getStudentById(Long id) {
        Student student = studentRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Student not found"));
        return toDto(student);
    }

    // Student-facing profile: view only the student's own record. Attendance,
    // fee and result summaries used to be aggregated here too, but that
    // duplicated business logic owned by the Attendance/Fee/Result services
    // (and by the Dashboard, which already aggregates the same data from
    // those services directly). Profile now sticks to identity data only.
    @Override
    public StudentDTO getStudentProfile(Long id) {
        ownershipGuard.assertStudentAccess(id);
        Student student = studentRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Student not found"));
        return toDto(student);
    }

    // Student-facing profile: update only the fields a student may change
    // about themselves. Username, password, rollNo and className are
    // intentionally untouched here - there is no self-service or admin path
    // that changes those fields anymore.
    @Override
    @Transactional
    public void updateStudentProfile(Long id, StudentProfileUpdateRequest request) {
        ownershipGuard.assertStudentAccess(id);
        Student student = studentRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Student not found"));

        student.setEmail(request.getEmail());
        student.setPhone(request.getPhone());
        studentRepository.save(student);

        // Keep User.email/phone in sync with Student's - EmailService reads
        // Student.email first but falls back to User.email, so the two must
        // not drift apart.
        User user = student.getUser();
        if (user != null) {
            user.setEmail(request.getEmail());
            user.setPhone(request.getPhone());
            userRepository.save(user);
        }
    }

    @Override
    public List<String> getAllClassNames() {
        // Business logic: Fetch distinct class names from repository and return
        return studentRepository.findDistinctClassNames();
    }

    @Override
    public List<StudentDTO> getStudentsByClassName(String className) {
        // Business logic: Fetch students by class name and transform to DTOs
        List<Student> students = studentRepository.findByClassName(className);
        return students.stream()
                .map(this::toDto)
                .collect(Collectors.toList());
    }

    private StudentDTO toDto(Student student) {
        StudentDTO dto = modelMapper.map(student, StudentDTO.class);
        if (student.getUser() != null) {
            dto.setUsername(student.getUser().getUsername());
        }
        return dto;
    }
}
