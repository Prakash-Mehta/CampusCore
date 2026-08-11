package com.campuscore.service;

import com.campuscore.dto.AdmissionDTO;
import com.campuscore.dto.AdmissionStatusUpdateDTO;
import com.campuscore.entity.Admission;
import com.campuscore.exception.InvalidRequestException;
import com.campuscore.exception.ResourceAlreadyExistsException;
import com.campuscore.exception.ResourceNotFoundException;
import com.campuscore.repository.AdmissionRepository;
import com.campuscore.repository.StudentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.modelmapper.ModelMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class AdmissionServiceImpl implements AdmissionService {

    private final AdmissionRepository admissionRepository;
    private final ModelMapper modelMapper;
    private final EmailService emailService;
    private final StudentRepository studentRepository;

    @Override
    @Transactional
    public Map<String, Object> applyAdmission(AdmissionDTO admissionDTO) {
        Admission admission = new Admission();
        admission.setFirstName(admissionDTO.getFirstName());
        admission.setLastName(admissionDTO.getLastName());
        admission.setDateOfBirth(admissionDTO.getDateOfBirth());
        admission.setGender(admissionDTO.getGender());
        admission.setEmail(admissionDTO.getEmail());
        admission.setPhone(admissionDTO.getPhone());
        admission.setAddress(admissionDTO.getAddress());
        admission.setCity(admissionDTO.getCity());
        admission.setState(admissionDTO.getState());
        admission.setPincode(admissionDTO.getPincode());
        admission.setAppliedClass(admissionDTO.getAppliedClass());
        admission.setAcademicYear(admissionDTO.getAcademicYear());
        admission.setFatherName(admissionDTO.getFatherName());
        admission.setFatherOccupation(admissionDTO.getFatherOccupation());
        admission.setFatherPhone(admissionDTO.getFatherPhone());
        admission.setFatherEmail(admissionDTO.getFatherEmail());
        admission.setMotherName(admissionDTO.getMotherName());
        admission.setMotherOccupation(admissionDTO.getMotherOccupation());
        admission.setMotherPhone(admissionDTO.getMotherPhone());
        admission.setMotherEmail(admissionDTO.getMotherEmail());
        admission.setGuardianName(admissionDTO.getGuardianName());
        admission.setGuardianRelation(admissionDTO.getGuardianRelation());
        admission.setGuardianPhone(admissionDTO.getGuardianPhone());
        admission.setPreviousSchool(admissionDTO.getPreviousSchool());
        admission.setPreviousClass(admissionDTO.getPreviousClass());
        if (admissionDTO.getPreviousMarks() != null && !admissionDTO.getPreviousMarks().isBlank()) {
            admission.setPreviousMarks(Double.parseDouble(admissionDTO.getPreviousMarks()));
        }

        // admissionId, applicationNumber, status, and applicationDate are always
        // server-assigned below — any values the client sent for these are ignored.
        // (Binding directly to the Admission entity used to let a caller's JSON body
        // set an existing admissionId, which JPA would then treat as an update of
        // that record rather than a new insert.)
        admission.setStatus("Pending");
        admission.setApplicationDate(LocalDateTime.now());

        admissionRepository.save(admission);

        // Mirrors .NET: application number is derived from the saved row's ID,
        // not generated independently, so it can always be parsed back to the ID.
        String applicationNumber = String.format("APP%05d", admission.getAdmissionId());

        Map<String, Object> response = new HashMap<>();
        response.put("message", "Admission application submitted successfully!");
        response.put("admissionId", admission.getAdmissionId());
        response.put("applicationNumber", applicationNumber);

        return response;
    }

    @Override
    public Map<String, Object> checkStatus(String applicationNumber) {
        if (isBlank(applicationNumber)) {
            throw new ResourceNotFoundException("No application found with the provided details");
        }

        // Parse the numeric admission ID out of the application number (e.g. "APP00001" -> 1)
        String numericPart = applicationNumber.trim().toUpperCase().replace("APP", "");
        long admissionId;
        try {
            admissionId = Long.parseLong(numericPart);
        } catch (NumberFormatException e) {
            throw new ResourceNotFoundException("No application found with the provided details");
        }

        Admission admission = admissionRepository.findById(admissionId).orElse(null);
        if (admission == null) {
            throw new ResourceNotFoundException("No application found with the provided details");
        }

        Map<String, Object> response = new HashMap<>();
        response.put("applicationNumber", admission.getApplicationNumber());
        response.put("fullName", admission.getFirstName() + " " + admission.getLastName());
        response.put("appliedClass", admission.getAppliedClass());
        response.put("applicationDate", admission.getApplicationDate().toLocalDate().toString());
        response.put("status", admission.getStatus());
        response.put("remarks", admission.getRemarks());
        response.put("rollNo", admission.getRollNo()); // null until approved

        return response;
    }

    @Override
    public Map<String, Object> validateAdmission(String applicationNumber, String email, String phone) {
        if (isBlank(applicationNumber) || isBlank(email) || isBlank(phone)) {
            throw new InvalidRequestException("Application Number, Email and Phone are required.");
        }

        // Parse the numeric admission ID out of the application number (e.g. "APP00001" -> 1)
        String numericPart = applicationNumber.trim().toUpperCase().replace("APP", "");
        long admissionId;
        try {
            admissionId = Long.parseLong(numericPart);
        } catch (NumberFormatException e) {
            throw new InvalidRequestException("Invalid Application Number.");
        }

        Admission admission = admissionRepository.findById(admissionId).orElse(null);
        if (admission == null) {
            throw new ResourceNotFoundException("No application found with the provided Application Number.");
        }

        if (!"Approved".equals(admission.getStatus())) {
            throw new InvalidRequestException(notApprovedMessage(admission.getStatus()));
        }

        if (!admission.getEmail().equalsIgnoreCase(email)) {
            throw new InvalidRequestException("Email does not match the admission record.");
        }

        if (!admission.getPhone().equals(phone)) {
            throw new InvalidRequestException("Phone number does not match the admission record.");
        }

        if (isBlank(admission.getRollNo())) {
            throw new InvalidRequestException("Roll Number has not been generated yet for this admission.");
        }

        if (studentRepository.existsByRollNo(admission.getRollNo())) {
            throw new ResourceAlreadyExistsException("rollNo", "This admission has already been used to create an account.");
        }

        Map<String, Object> response = new HashMap<>();
        response.put("message", "Admission verified successfully.");
        response.put("rollNo", admission.getRollNo());
        response.put("appliedClass", admission.getAppliedClass());
        response.put("fullName", admission.getFirstName() + " " + admission.getLastName());

        return response;
    }

    private boolean isBlank(String s) {
        return s == null || s.trim().isEmpty();
    }

    /**
     * Builds a clear, status-specific message explaining why registration is
     * blocked, instead of one generic "not approved" message for every case.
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

    @Override
    public List<AdmissionDTO> getAllAdmissions() {
        return admissionRepository.findAll().stream()
                .map(a -> modelMapper.map(a, AdmissionDTO.class))
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void deleteAdmission(Long id) {
        if (!admissionRepository.existsById(id)) {
            throw new ResourceNotFoundException("Admission not found with ID: " + id);
        }
        admissionRepository.deleteById(id);
    }

    @Override
    public AdmissionDTO getAdmissionById(Long id) {
        Admission admission = admissionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Admission not found with ID: " + id));
        return modelMapper.map(admission, AdmissionDTO.class);
    }

    @Override
    @Transactional
    public void updateAdmissionStatus(Long id, AdmissionStatusUpdateDTO statusUpdate) {
        Admission admission = admissionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Admission not found with ID: " + id));

        boolean wasAlreadyApproved = "Approved".equalsIgnoreCase(admission.getStatus());

        admission.setStatus(statusUpdate.getStatus());
        admission.setRemarks(statusUpdate.getRemarks());

        // Only send the approval email the FIRST time an application transitions
        // into Approved (not when remarks are edited or the same status is
        // re-saved). The roll number itself is preserved once generated: if this
        // admission already has one (e.g. it was Approved before, then moved to
        // Under Review/Rejected, and is now being Approved again), that existing
        // roll number is reused instead of generating a new one.
        if ("Approved".equalsIgnoreCase(statusUpdate.getStatus()) && !wasAlreadyApproved) {
            String rollNumber = admission.getRollNo();
            if (isBlank(rollNumber)) {
                rollNumber = generateUniqueRollNumber();
                admission.setRollNo(rollNumber);
            }

            // Send approval email
            try {
                String applicantName = admission.getFirstName() + " " + admission.getLastName();
                emailService.sendAdmissionApprovalEmail(
                        admission.getEmail(),
                        applicantName,
                        rollNumber,
                        admission.getAppliedClass());
            } catch (Exception e) {
                log.error("Failed to send admission approval email to '{}': {}", admission.getEmail(), e.getMessage());
                // Don't fail the status update if email fails
            }
        }

        admissionRepository.save(admission);
    }

    /**
     * Generates a unique roll number in format STU{year}{seq:000}, e.g. STU2026007.
     * Mirrors .NET's GenerateRollNumberAsync exactly: sequence starts at
     * (count of existing roll numbers with this year's prefix) + 1, then walks
     * forward on collision. Uniqueness is checked against Admissions.rollNo only
     * (same scope .NET uses) — not against Students — so this is deliberately
     * kept identical to the reference implementation rather than widened.
     */
    private String generateUniqueRollNumber() {
        int year = java.time.LocalDate.now(java.time.ZoneOffset.UTC).getYear();
        String prefix = "STU" + year;

        long existingCount = admissionRepository.countByRollNoStartingWith(prefix);
        long sequence = existingCount + 1;
        String rollNo = prefix + String.format("%03d", sequence);

        while (admissionRepository.existsByRollNo(rollNo)) {
            sequence++;
            rollNo = prefix + String.format("%03d", sequence);
        }

        return rollNo;
    }
}
