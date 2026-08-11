package com.campuscore.service;

import java.util.List;
import java.util.Map;

import com.campuscore.dto.AdmissionDTO;
import com.campuscore.dto.AdmissionStatusUpdateDTO;

public interface AdmissionService {
    Map<String, Object> applyAdmission(AdmissionDTO admissionDTO);

    Map<String, Object> checkStatus(String applicationNumber);

    Map<String, Object> validateAdmission(String applicationNumber, String email, String phone);

    List<AdmissionDTO> getAllAdmissions();
    
    AdmissionDTO getAdmissionById(Long id);
    
    void updateAdmissionStatus(Long id, AdmissionStatusUpdateDTO statusUpdate);

    void deleteAdmission(Long id);
}
