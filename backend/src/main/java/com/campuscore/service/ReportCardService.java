package com.campuscore.service;

/**
 * Generates the Student Report Card PDF. Replaces the old Fee Receipt PDF
 * feature (removed). Orchestrates existing StudentService, ResultService,
 * AttendanceService and FeeService rather than duplicating any of their
 * business logic.
 */
public interface ReportCardService {

    /**
     * Builds the Report Card PDF for the given student using live database
     * data. Row-level access control (a Student may only generate their own
     * report card; Admin/Teacher may generate any) is enforced by the
     * underlying services, exactly as it is for attendance/result/fee data.
     *
     * @param studentId the student to generate the report card for
     * @return the generated PDF as raw bytes
     */
    byte[] generateReportCard(Long studentId);
}
