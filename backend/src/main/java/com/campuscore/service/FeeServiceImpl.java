package com.campuscore.service;

import com.campuscore.dto.AssignFeeByClassRequest;
import com.campuscore.dto.AssignFeeByClassResponse;
import com.campuscore.dto.FeeAssignmentResultDTO;
import com.campuscore.dto.FeeCreateRequest;
import com.campuscore.dto.FeeDTO;
import com.campuscore.dto.FeeUpdateRequest;
import com.campuscore.entity.Fee;
import com.campuscore.entity.Student;
import com.campuscore.exception.InvalidRequestException;
import com.campuscore.exception.ResourceAlreadyExistsException;
import com.campuscore.exception.ResourceNotFoundException;
import com.campuscore.repository.FeeRepository;
import com.campuscore.repository.StudentRepository;
import com.campuscore.security.OwnershipGuard;
import lombok.RequiredArgsConstructor;
import org.modelmapper.ModelMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class FeeServiceImpl implements FeeService {

    private final FeeRepository feeRepository;
    private final StudentRepository studentRepository;
    private final ModelMapper modelMapper;
    private final OwnershipGuard ownershipGuard;

    @Override
    @Transactional
    public void createFee(FeeCreateRequest request) {
        Student student = studentRepository.findById(request.getStudentId())
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));

        validateStatusPaidDateConsistency(request.getStatus(), request.getPaidDate());

        boolean duplicate = feeRepository.existsByStudentStudentIdAndFeeTypeAndDueDate(
                request.getStudentId(), request.getFeeType(), request.getDueDate());
        if (duplicate) {
            throw new ResourceAlreadyExistsException("dueDate",
                    "A " + request.getFeeType() + " fee with the same due date already exists for this student");
        }

        Fee fee = new Fee();
        fee.setStudent(student);
        fee.setFeeType(request.getFeeType());
        fee.setAmount(request.getAmount().setScale(2, RoundingMode.HALF_UP));
        fee.setDueDate(request.getDueDate());
        fee.setStatus(request.getStatus());
        // Unpaid fees never carry a paid date; the check above already
        // guarantees a Paid fee has one, so it's safe to keep as-is here.
        fee.setPaidDate("Paid".equalsIgnoreCase(request.getStatus()) ? request.getPaidDate() : null);
        fee.setRemarks(request.getRemarks());

        feeRepository.save(fee);
    }

    @Override
    public List<FeeDTO> getAllFees() {
        return feeRepository.findAll().stream()
                .map(f -> {
                    FeeDTO dto = modelMapper.map(f, FeeDTO.class);
                    dto.setStudentId(f.getStudent().getStudentId());
                    dto.setStudentName(f.getStudent().getUser().getUsername());
                    return dto;
                })
                .collect(Collectors.toList());
    }

    @Override
    public List<FeeDTO> getStudentFees(Long studentId) {
        ownershipGuard.assertStudentAccess(studentId);
        return feeRepository.findByStudentStudentId(studentId).stream()
                .map(f -> modelMapper.map(f, FeeDTO.class))
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void updateFee(Long id, FeeUpdateRequest request) {
        Fee fee = feeRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Fee not found"));

        if (request.getStudentId() != null) {
            Student student = studentRepository.findById(request.getStudentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Student not found"));
            fee.setStudent(student);
        }

        if (request.getFeeType() != null)
            fee.setFeeType(request.getFeeType());
        if (request.getAmount() != null)
            fee.setAmount(request.getAmount().setScale(2, RoundingMode.HALF_UP));
        if (request.getDueDate() != null)
            fee.setDueDate(request.getDueDate());
        if (request.getPaidDate() != null)
            fee.setPaidDate(request.getPaidDate());
        if (request.getStatus() != null)
            fee.setStatus(request.getStatus());
        if (request.getRemarks() != null)
            fee.setRemarks(request.getRemarks());

        // Re-apply the same Paid/paidDate consistency rule as create, using the
        // fee's resulting state so it holds however this partial update
        // combines with what was already stored.
        validateStatusPaidDateConsistency(fee.getStatus(), fee.getPaidDate());
        if (!"Paid".equalsIgnoreCase(fee.getStatus())) {
            fee.setPaidDate(null);
        }

        feeRepository.save(fee);
    }

    /**
     * Paid fees must carry a paid date; Unpaid fees never do (the caller
     * clears it after this check passes).
     */
    private void validateStatusPaidDateConsistency(String status, LocalDate paidDate) {
        if ("Paid".equalsIgnoreCase(status) && paidDate == null) {
            throw new InvalidRequestException("Paid date is required when status is Paid.");
        }
    }

    @Override
    @Transactional
    public void deleteFee(Long id) {
        if (!feeRepository.existsById(id)) {
            throw new ResourceNotFoundException("Fee record not found with ID: " + id);
        }
        feeRepository.deleteById(id);
    }

    // --- Assign Fee by Class ---
    //
    // Reuses: StudentRepository.findByClassName (existing class lookup),
    // FeeRepository.existsByStudentStudentIdAndFeeTypeAndDueDate (existing
    // duplicate check), validateStatusPaidDateConsistency (existing Paid
    // Date rule), and the same amount scaling as createFee. No schema
    // changes and no changes to createFee/updateFee/deleteFee.
    //
    // The status/paidDate consistency check is request-level (same status
    // and paidDate apply to every student in the batch), so it is validated
    // once up front - an invalid request fails before touching any student.
    // Duplicate checks and saves are per-student and wrapped individually so
    // one skip or failure never stops the rest of the class from being
    // processed. (MySQL/InnoDB does not abort an entire transaction on a
    // single failed statement the way some other databases do, so catching
    // and continuing inside one @Transactional batch is safe here.)
    @Override
    @Transactional
    public AssignFeeByClassResponse assignFeeToClass(AssignFeeByClassRequest request) {
        validateStatusPaidDateConsistency(request.getStatus(), request.getPaidDate());

        List<Student> students = studentRepository.findByClassName(request.getClassName());
        if (students.isEmpty()) {
            throw new ResourceNotFoundException("No registered students found for class: " + request.getClassName());
        }

        List<FeeAssignmentResultDTO> results = new ArrayList<>();
        int assigned = 0;
        int skipped = 0;
        int failed = 0;

        for (Student student : students) {
            String studentName = student.getUser() != null ? student.getUser().getUsername() : null;
            try {
                boolean duplicate = feeRepository.existsByStudentStudentIdAndFeeTypeAndDueDate(
                        student.getStudentId(), request.getFeeType(), request.getDueDate());
                if (duplicate) {
                    skipped++;
                    results.add(new FeeAssignmentResultDTO(student.getStudentId(), student.getRollNo(), studentName,
                            "SKIPPED_DUPLICATE",
                            "A " + request.getFeeType() + " fee with the same due date already exists for this student"));
                    continue;
                }

                Fee fee = new Fee();
                fee.setStudent(student);
                fee.setFeeType(request.getFeeType());
                fee.setAmount(request.getAmount().setScale(2, RoundingMode.HALF_UP));
                fee.setDueDate(request.getDueDate());
                fee.setStatus(request.getStatus());
                fee.setPaidDate("Paid".equalsIgnoreCase(request.getStatus()) ? request.getPaidDate() : null);
                fee.setRemarks(request.getRemarks());

                feeRepository.save(fee);
                assigned++;
                results.add(new FeeAssignmentResultDTO(student.getStudentId(), student.getRollNo(), studentName,
                        "ASSIGNED", "Fee created successfully"));
            } catch (Exception e) {
                failed++;
                results.add(new FeeAssignmentResultDTO(student.getStudentId(), student.getRollNo(), studentName,
                        "FAILED", e.getMessage()));
            }
        }

        AssignFeeByClassResponse response = new AssignFeeByClassResponse();
        response.setClassName(request.getClassName());
        response.setTotalStudents(students.size());
        response.setAssignedCount(assigned);
        response.setSkippedDuplicateCount(skipped);
        response.setFailedCount(failed);
        response.setResults(results);
        return response;
    }
}
