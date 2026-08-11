package com.campuscore.service;

import com.campuscore.dto.AssignFeeByClassRequest;
import com.campuscore.dto.AssignFeeByClassResponse;
import com.campuscore.dto.FeeCreateRequest;
import com.campuscore.dto.FeeDTO;
import com.campuscore.dto.FeeUpdateRequest;
import java.util.List;

public interface FeeService {
    void createFee(FeeCreateRequest request);

    List<FeeDTO> getAllFees();

    List<FeeDTO> getStudentFees(Long studentId);

    void updateFee(Long id, FeeUpdateRequest request);

    void deleteFee(Long id);

    // Assigns one fee (same type/amount/dueDate/status) to every student in
    // a class. Reuses the same per-fee validation as createFee; duplicates
    // or per-student failures are skipped, not thrown, so the batch completes.
    AssignFeeByClassResponse assignFeeToClass(AssignFeeByClassRequest request);
}
