package com.campuscore.service;

import com.campuscore.dto.ResultUploadRequest;
import com.campuscore.dto.ResultUpdateRequest;
import com.campuscore.entity.Result;
import com.campuscore.entity.Student;
import com.campuscore.exception.InvalidRequestException;
import com.campuscore.exception.ResourceNotFoundException;
import com.campuscore.repository.ResultRepository;
import com.campuscore.repository.StudentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class ResultServiceImpl implements ResultService {

    private final ResultRepository resultRepository;
    private final StudentRepository studentRepository;
    private final com.campuscore.security.OwnershipGuard ownershipGuard;

    @Override
    public Map<String, Object> uploadBulkResults(List<ResultUploadRequest> requests, Authentication authentication) {
        int successCount = 0;
        int failCount = 0;
        List<String> errors = new java.util.ArrayList<>();

        for (ResultUploadRequest request : requests) {
            try {
                Long studentId = request.getStudentId();
                String subject = request.getSubject();
                Double marks = request.getMarks();
                Double maxMarks = request.getMaxMarks() != null ? request.getMaxMarks() : 100.0;
                String remarks = request.getRemarks() != null ? request.getRemarks() : "";
                String academicYear = request.getAcademicYear() != null ? request.getAcademicYear() : "2025-26";

                if (marks != null && maxMarks != null && marks > maxMarks) {
                    failCount++;
                    errors.add("Marks (" + marks + ") cannot exceed Max Marks (" + maxMarks
                            + ") for Student ID: " + studentId + ", Subject: " + subject);
                    continue;
                }

                Student student = studentRepository.findById(studentId)
                        .orElseThrow(() -> new ResourceNotFoundException("Student ID " + studentId + " not found"));

                boolean exists = resultRepository.existsByStudentAndSubjectAndAcademicYear(
                        student, subject, academicYear);
                
                if (exists) {
                    failCount++;
                    errors.add("Duplicate entry for Student ID: " + studentId + ", Subject: " + subject);
                    continue;
                }

                Result result = createResult(student, subject, marks, maxMarks, remarks, academicYear, authentication);
                resultRepository.save(result);
                successCount++;
            } catch (Exception e) {
                failCount++;
                errors.add("Error processing record: " + e.getMessage());
            }
        }

        Map<String, Object> response = new HashMap<>();
        response.put("message", "Bulk upload completed");
        response.put("totalRecords", requests.size());
        response.put("successCount", successCount);
        response.put("failCount", failCount);
        if (!errors.isEmpty()) {
            response.put("errors", errors);
        }

        return response;
    }

    @Override
    public List<Map<String, Object>> getAllResults(String className, String subject, 
                                                  String academicYear, LocalDate dateFrom, LocalDate dateTo) {
        List<Result> results = resultRepository.findAll();

        results = filterResults(results, className, subject, academicYear, dateFrom, dateTo);

        return results.stream()
                .map(this::convertToMap)
                .collect(Collectors.toList());
    }

    @Override
    public List<Map<String, Object>> getStudentResults(Long studentId) {
        ownershipGuard.assertStudentAccess(studentId);
        List<Result> results = resultRepository.findByStudentStudentId(studentId);
        return results.stream()
                .map(this::convertToMap)
                .collect(Collectors.toList());
    }

    @Override
    public Map<String, Object> updateResult(Long id, ResultUpdateRequest request) {
        Result result = resultRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Result not found"));

        // Resolve the effective post-update values WITHOUT mutating the managed
        // entity yet, so a validation failure below never gets silently flushed
        // to the DB by JPA's dirty checking.
        Student effectiveStudent = result.getStudent();
        if (request.getStudentId() != null) {
            effectiveStudent = studentRepository.findById(request.getStudentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Student not found"));
        }
        String effectiveSubject = request.getSubject() != null ? request.getSubject() : result.getSubject();
        Double effectiveMarks = request.getMarks() != null ? request.getMarks() : result.getMarks();
        Double effectiveMaxMarks = request.getMaxMarks() != null ? request.getMaxMarks() : result.getMaxMarks();
        String effectiveAcademicYear = request.getAcademicYear() != null
                ? request.getAcademicYear() : result.getAcademicYear();

        // FIX 1: Reject marks > maxMarks before saving/updating
        if (effectiveMarks != null && effectiveMaxMarks != null && effectiveMarks > effectiveMaxMarks) {
            throw new InvalidRequestException("Marks (" + effectiveMarks
                    + ") cannot exceed Max Marks (" + effectiveMaxMarks + ")");
        }

        // FIX 2: Prevent duplicate results during editing - check whether another
        // result exists with the same studentId, subject and academicYear,
        // excluding the current record.
        boolean duplicate = resultRepository.existsByStudentAndSubjectAndAcademicYearAndResultIdNot(
                effectiveStudent, effectiveSubject, effectiveAcademicYear, id);
        if (duplicate) {
            throw new InvalidRequestException("Another result already exists for Student ID: "
                    + effectiveStudent.getStudentId() + ", Subject: " + effectiveSubject
                    + ", Academic Year: " + effectiveAcademicYear);
        }

        updateResultFields(result, request);
        resultRepository.save(result);

        return Map.of(
                "message", "Result updated successfully",
                "grade", result.getGrade()
        );
    }

    @Override
    public Map<String, Object> deleteResult(Long id) {
        if (!resultRepository.existsById(id)) {
            throw new ResourceNotFoundException("Result not found");
        }
        resultRepository.deleteById(id);
        return Map.of("message", "Result deleted successfully");
    }

    // Helper methods

    private Result createResult(Student student, String subject, Double marks, Double maxMarks, 
                               String remarks, String academicYear, Authentication authentication) {
        Result result = new Result();
        result.setStudent(student);
        result.setSubject(subject);
        result.setMarks(marks);
        result.setMaxMarks(maxMarks);
        result.setRemarks(remarks);
        result.setAcademicYear(academicYear);
        result.setDate(LocalDate.now());
        result.setUploadedBy(authentication != null ? authentication.getName() : "System");
        return result;
    }

    private List<Result> filterResults(List<Result> results, String className, String subject, 
                                       String academicYear, LocalDate dateFrom, LocalDate dateTo) {
        if (className != null && !className.isEmpty()) {
            results = results.stream()
                    .filter(r -> r.getStudent().getClassName().equals(className))
                    .collect(Collectors.toList());
        }

        if (subject != null && !subject.isEmpty()) {
            results = results.stream()
                    .filter(r -> r.getSubject().equalsIgnoreCase(subject))
                    .collect(Collectors.toList());
        }

        if (academicYear != null && !academicYear.isEmpty()) {
            results = results.stream()
                    .filter(r -> r.getAcademicYear().equals(academicYear))
                    .collect(Collectors.toList());
        }

        if (dateFrom != null) {
            results = results.stream()
                    .filter(r -> !r.getDate().isBefore(dateFrom))
                    .collect(Collectors.toList());
        }

        if (dateTo != null) {
            results = results.stream()
                    .filter(r -> !r.getDate().isAfter(dateTo))
                    .collect(Collectors.toList());
        }

        return results;
    }

    private void updateResultFields(Result result, ResultUpdateRequest request) {
        if (request.getStudentId() != null) {
            Student student = studentRepository.findById(request.getStudentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Student not found"));
            result.setStudent(student);
        }

        if (request.getSubject() != null) {
            result.setSubject(request.getSubject());
        }

        if (request.getMarks() != null) {
            result.setMarks(request.getMarks());
        }

        if (request.getMaxMarks() != null) {
            result.setMaxMarks(request.getMaxMarks());
        }

        if (request.getRemarks() != null) {
            result.setRemarks(request.getRemarks());
        }

        if (request.getAcademicYear() != null) {
            result.setAcademicYear(request.getAcademicYear());
        }
    }

    private Map<String, Object> convertToMap(Result result) {
        Map<String, Object> map = new HashMap<>();
        map.put("resultId", result.getResultId());
        map.put("studentId", result.getStudent().getStudentId());
        map.put("studentName", result.getStudent().getUser().getUsername());
        map.put("rollNo", result.getStudent().getRollNo());
        map.put("className", result.getStudent().getClassName());
        map.put("subject", result.getSubject());
        map.put("marks", result.getMarks());
        map.put("maxMarks", result.getMaxMarks());
        map.put("percentage", String.format("%.2f", result.getPercentage()));
        map.put("grade", result.getGrade());
        map.put("remarks", result.getRemarks());
        map.put("academicYear", result.getAcademicYear());
        map.put("date", result.getDate().toString());
        map.put("uploadedBy", result.getUploadedBy());
        return map;
    }
}
