package com.campuscore.service;

import com.campuscore.dto.TeacherDTO;
import com.campuscore.dto.TeacherInviteDTO;
import com.campuscore.dto.TeacherInviteRequest;
import com.campuscore.dto.TeacherProfileUpdateRequest;
import com.campuscore.dto.TeacherUpdateRequest;
import java.util.List;
import java.util.Map;

public interface TeacherService {
    List<TeacherDTO> getAllTeachers();

    TeacherDTO getTeacherById(Long id);

    void createTeacher(TeacherInviteRequest request);

    List<TeacherInviteDTO> getPendingInvites();

    void reissueInvite(Long inviteId);

    void updateTeacher(Long id, TeacherUpdateRequest request);

    void deleteTeacher(Long id);

    Map<String, Object> getTeacherProfile(Long id);

    void updateTeacherProfile(Long id, TeacherProfileUpdateRequest request);
}
