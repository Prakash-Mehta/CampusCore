package com.campuscore.service;

import com.campuscore.dto.AttendanceDTO;
import com.campuscore.dto.FeeDTO;
import com.campuscore.dto.StudentDTO;
import lombok.RequiredArgsConstructor;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDFont;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Builds the Student Report Card PDF from live data, reusing StudentService,
 * ResultService, AttendanceService and FeeService instead of duplicating any
 * of their business logic. This replaces the old (removed) Fee Receipt PDF
 * feature.
 */
@Service
@RequiredArgsConstructor
public class ReportCardServiceImpl implements ReportCardService {

    private final StudentService studentService;
    private final ResultService resultService;
    private final AttendanceService attendanceService;
    private final FeeService feeService;

    @Override
    public byte[] generateReportCard(Long studentId) {
        // Student identity - getStudentProfile() enforces the same ownership
        // check (Student may view only their own; Admin/Teacher any student) as
        // the Attendance/Result/Fee service calls below, so access control is
        // applied consistently across every piece of data on the report card.
        StudentDTO student = studentService.getStudentProfile(studentId);

        // Academic Information: reuse ResultService, then collapse to a single
        // row per subject (most recent by date). A subject may have several exam
        // entries (Mid-term, Unit Test, Final, etc.) but the report card shows
        // only current standing per subject, not a breakdown by exam type.
        List<Map<String, Object>> allResults = resultService.getStudentResults(studentId);
        List<Map<String, Object>> subjectResults = latestResultPerSubject(allResults);

        double totalObtained = 0;
        double totalMax = 0;
        for (Map<String, Object> r : subjectResults) {
            totalObtained += ((Number) r.get("marks")).doubleValue();
            totalMax += ((Number) r.get("maxMarks")).doubleValue();
        }
        // Same weighted formula as Student Analytics (AcademicRecords.jsx):
        // (Total Obtained Marks / Total Maximum Marks) x 100. Intentionally not
        // an average of each subject's percentage, so subjects with different
        // maximum marks are weighted correctly - and the number matches exactly
        // what the subject rows above it add up to.
        double overallPercentage = totalMax > 0 ? (totalObtained / totalMax) * 100 : 0;

        String academicYear = subjectResults.stream()
                .max(Comparator.comparing(r -> String.valueOf(r.get("date"))))
                .map(r -> String.valueOf(r.get("academicYear")))
                .orElse(null);

        // Attendance: reuse AttendanceService, same Present/Total formula used on
        // the Academic Records page.
        List<AttendanceDTO> attendance = attendanceService.getStudentAttendance(studentId);
        long presentDays = attendance.stream().filter(a -> "Present".equalsIgnoreCase(a.getStatus())).count();
        double attendancePercentage = attendance.isEmpty() ? 0 : (presentDays * 100.0) / attendance.size();

        // Fee Status: reuse FeeService. A student is "Unpaid" if any fee record
        // is not Paid, else "Paid" - the same "not Paid" definition already used
        // on the Fee Management page, collapsed to the two values a report card
        // needs (no amounts, due dates, or transaction detail).
        List<FeeDTO> fees = feeService.getStudentFees(studentId);
        boolean hasUnpaidFee = fees.stream().anyMatch(f -> !"Paid".equalsIgnoreCase(f.getStatus()));
        String feeStatus = hasUnpaidFee ? "Unpaid" : "Paid";

        return renderPdf(student, subjectResults, overallPercentage, academicYear, attendancePercentage, feeStatus);
    }

    private List<Map<String, Object>> latestResultPerSubject(List<Map<String, Object>> results) {
        Map<String, Map<String, Object>> latestBySubject = new LinkedHashMap<>();
        for (Map<String, Object> r : results) {
            String subject = String.valueOf(r.get("subject"));
            Map<String, Object> existing = latestBySubject.get(subject);
            if (existing == null
                    || String.valueOf(r.get("date")).compareTo(String.valueOf(existing.get("date"))) > 0) {
                latestBySubject.put(subject, r);
            }
        }
        List<Map<String, Object>> deduped = new ArrayList<>(latestBySubject.values());
        deduped.sort(Comparator.comparing(r -> String.valueOf(r.get("subject"))));
        return deduped;
    }

    private byte[] renderPdf(StudentDTO student, List<Map<String, Object>> subjectResults, double overallPercentage,
                              String academicYear, double attendancePercentage, String feeStatus) {
        try (PDDocument document = new PDDocument()) {
            PDFont fontRegular = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
            PDFont fontBold = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
            PdfCursor cursor = new PdfCursor(document, fontRegular, fontBold);

            cursor.centerText("CampusCore", fontBold, 20);
            cursor.moveDown(24);
            cursor.centerText("Student Report Card", fontRegular, 13);
            cursor.moveDown(20);
            cursor.drawHorizontalLine();
            cursor.moveDown(26);

            cursor.sectionHeading("Student Information");
            cursor.field("Student Name", student.getUsername());
            cursor.field("Roll Number", student.getRollNo());
            cursor.field("Course / Class", student.getClassName());
            cursor.field("Academic Year", academicYear != null && !academicYear.isBlank() ? academicYear : "N/A");
            cursor.moveDown(10);

            cursor.sectionHeading("Academic Information");
            if (subjectResults.isEmpty()) {
                cursor.bodyText("No academic results available.");
            } else {
                cursor.tableHeader("Subject", "Marks Obtained", "Max Marks");
                for (Map<String, Object> r : subjectResults) {
                    cursor.tableRow(
                            String.valueOf(r.get("subject")),
                            formatNumber(((Number) r.get("marks")).doubleValue()),
                            formatNumber(((Number) r.get("maxMarks")).doubleValue())
                    );
                }
                cursor.moveDown(6);
                cursor.field("Overall Percentage", String.format("%.2f%%", overallPercentage));
            }
            cursor.moveDown(10);

            cursor.sectionHeading("Attendance");
            cursor.field("Overall Attendance Percentage", String.format("%.2f%%", attendancePercentage));
            cursor.moveDown(10);

            cursor.sectionHeading("Fee Information");
            cursor.field("Fee Status", feeStatus);

            cursor.footer("Generated on " + LocalDate.now().format(DateTimeFormatter.ofPattern("dd MMM yyyy")));
            cursor.close();

            ByteArrayOutputStream out = new ByteArrayOutputStream();
            document.save(out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new RuntimeException("Failed to generate report card PDF: " + e.getMessage(), e);
        }
    }

    private String formatNumber(double value) {
        // Whole-number marks (the overwhelming common case) print as "85" rather
        // than "85.00"; anything with a fractional part keeps two decimals.
        if (value == Math.floor(value)) {
            return String.valueOf((long) value);
        }
        return String.format("%.2f", value);
    }

    /**
     * Minimal layout helper local to Report Card PDF rendering: tracks the
     * current Y position, opens a new page automatically when content would run
     * past the bottom margin, and provides the handful of drawing primitives
     * (heading, field, table row, footer) this single document needs. Kept
     * private to this file rather than a shared util class, since no other
     * feature in the project generates a PDF.
     */
    private static final class PdfCursor {
        private static final float MARGIN_LEFT = 50f;
        private static final float MARGIN_RIGHT = 50f;
        private static final float MARGIN_TOP = 50f;
        private static final float MARGIN_BOTTOM = 60f;
        private static final float PAGE_WIDTH = PDRectangle.A4.getWidth();
        private static final float PAGE_HEIGHT = PDRectangle.A4.getHeight();
        private static final float COL2_X = MARGIN_LEFT + 260f;
        private static final float COL3_X = MARGIN_LEFT + 400f;

        private final PDDocument document;
        private final PDFont fontRegular;
        private final PDFont fontBold;
        private PDPageContentStream stream;
        private float y;

        PdfCursor(PDDocument document, PDFont fontRegular, PDFont fontBold) throws IOException {
            this.document = document;
            this.fontRegular = fontRegular;
            this.fontBold = fontBold;
            newPage();
        }

        private void newPage() throws IOException {
            if (stream != null) {
                stream.close();
            }
            PDPage page = new PDPage(PDRectangle.A4);
            document.addPage(page);
            stream = new PDPageContentStream(document, page);
            y = PAGE_HEIGHT - MARGIN_TOP;
        }

        private void ensureSpace(float needed) throws IOException {
            if (y - needed < MARGIN_BOTTOM) {
                newPage();
            }
        }

        void moveDown(float amount) {
            y -= amount;
        }

        void centerText(String text, PDFont font, float size) throws IOException {
            ensureSpace(size + 4);
            float width = font.getStringWidth(text) / 1000 * size;
            float x = (PAGE_WIDTH - width) / 2;
            drawText(text, font, size, x, y);
        }

        void drawHorizontalLine() throws IOException {
            ensureSpace(4);
            stream.setLineWidth(1f);
            stream.moveTo(MARGIN_LEFT, y);
            stream.lineTo(PAGE_WIDTH - MARGIN_RIGHT, y);
            stream.stroke();
        }

        void sectionHeading(String heading) throws IOException {
            ensureSpace(28);
            drawText(heading, fontBold, 13, MARGIN_LEFT, y);
            moveDown(6);
            stream.setLineWidth(0.75f);
            stream.moveTo(MARGIN_LEFT, y + 2);
            stream.lineTo(PAGE_WIDTH - MARGIN_RIGHT, y + 2);
            stream.stroke();
            moveDown(16);
        }

        void field(String label, String value) throws IOException {
            ensureSpace(18);
            drawText(label + ":", fontBold, 11, MARGIN_LEFT, y);
            drawText(value != null && !value.isBlank() ? value : "N/A", fontRegular, 11, COL2_X, y);
            moveDown(18);
        }

        void bodyText(String text) throws IOException {
            ensureSpace(18);
            drawText(text, fontRegular, 11, MARGIN_LEFT, y);
            moveDown(18);
        }

        void tableHeader(String col1, String col2, String col3) throws IOException {
            ensureSpace(20);
            drawText(col1, fontBold, 11, MARGIN_LEFT, y);
            drawText(col2, fontBold, 11, COL2_X, y);
            drawText(col3, fontBold, 11, COL3_X, y);
            moveDown(4);
            stream.setLineWidth(0.5f);
            stream.moveTo(MARGIN_LEFT, y + 12);
            stream.lineTo(PAGE_WIDTH - MARGIN_RIGHT, y + 12);
            stream.stroke();
            moveDown(14);
        }

        void tableRow(String col1, String col2, String col3) throws IOException {
            ensureSpace(16);
            drawText(col1, fontRegular, 11, MARGIN_LEFT, y);
            drawText(col2, fontRegular, 11, COL2_X, y);
            drawText(col3, fontRegular, 11, COL3_X, y);
            moveDown(16);
        }

        void footer(String text) throws IOException {
            drawText(text, fontRegular, 9, MARGIN_LEFT, MARGIN_BOTTOM - 20);
        }

        private void drawText(String text, PDFont font, float size, float x, float atY) throws IOException {
            stream.beginText();
            stream.setFont(font, size);
            stream.newLineAtOffset(x, atY);
            stream.showText(text);
            stream.endText();
        }

        void close() throws IOException {
            if (stream != null) {
                stream.close();
            }
        }
    }
}
