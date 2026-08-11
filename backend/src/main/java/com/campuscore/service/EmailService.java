package com.campuscore.service;

import com.campuscore.config.EmailProperties;
import com.campuscore.entity.Student;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;

@Slf4j
@Service
public class EmailService {

    private final JavaMailSender mailSender;
    private final String senderName;
    private final String senderEmail;

    public EmailService(JavaMailSender mailSender, EmailProperties emailProperties) {
        this.mailSender = mailSender;
        this.senderName = emailProperties.name();
        this.senderEmail = emailProperties.email();
    }

    public void sendAbsentNotification(Student student, java.time.LocalDate date) {
        String to = resolveAbsenceRecipient(student);

        if (to == null || to.isBlank()) {
            return; // no email available
        }

        String childName = (student.getUser() != null && student.getUser().getUsername() != null)
                ? student.getUser().getUsername()
                : (student.getRollNo() != null ? student.getRollNo() : "Student");

        String formattedDate = date != null ? date.format(java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy"))
                : "";

        String html = "<html>" +
                "<body style='font-family: Arial, sans-serif; padding: 20px;'>" +
                "<h2 style='color: #d32f2f;'>📧 Absence Notification</h2>" +
                "<p>Dear Parent,</p>" +
                "<p>This is to inform you that your child <strong>" + escapeHtml(childName)
                + "</strong> was marked as <strong>ABSENT</strong> on <strong>" + formattedDate + "</strong>.</p>" +
                "<p>Please contact the school if you have any questions.</p>" +
                "<hr>" +
                "<p style='color: #666; font-size: 12px;'>This is an automated message from CampusCore.</p>" +
                "</body></html>";

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setText(html, true);
            helper.setTo(to);
            helper.setSubject("Absence Notification - " + formattedDate);
            helper.setFrom(senderEmail, senderName);
            mailSender.send(message);
        } catch (MessagingException e) {
            log.error("Failed to send absence notification email to '{}': {}", to, e.getMessage());
        } catch (Exception e) {
            log.error("Unexpected error while sending absence notification email to '{}': {}", to, e.getMessage());
        }
    }

    public void sendAdmissionApprovalEmail(String recipientEmail, String applicantName, String rollNumber,
            String appliedClass) {
        if (recipientEmail == null || recipientEmail.isBlank()) {
            log.warn("Cannot send admission approval email: recipient email is empty");
            return;
        }

        String html = "<html>" +
                "<body style='font-family: Arial, sans-serif; padding: 20px; background-color: #f5f5f5;'>" +
                "<div style='max-width: 600px; margin: 0 auto; background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);'>"
                +
                "<h2 style='color: #4CAF50; text-align: center;'>🎉 Admission Approved!</h2>" +
                "<p>Dear <strong>" + escapeHtml(applicantName) + "</strong>,</p>" +
                "<p>Congratulations! We are pleased to inform you that your admission application has been <strong style='color: #4CAF50;'>APPROVED</strong>.</p>"
                +
                "<div style='background-color: #e8f5e9; padding: 20px; border-radius: 5px; margin: 20px 0;'>" +
                "<h3 style='color: #2e7d32; margin-top: 0;'>Your Registration Details:</h3>" +
                "<p style='margin: 10px 0;'><strong>Roll Number:</strong> <span style='font-size: 24px; color: #1976d2;'>"
                + escapeHtml(rollNumber) + "</span></p>" +
                "<p style='margin: 10px 0;'><strong>Class:</strong> " + escapeHtml(appliedClass) + "</p>" +
                "</div>" +
                "<div style='background-color: #fff3e0; padding: 15px; border-left: 4px solid #ff9800; margin: 20px 0;'>"
                +
                "<h4 style='color: #e65100; margin-top: 0;'>Next Steps:</h4>" +
                "<p>You can now register as a student using your assigned <strong>Roll Number: "
                + escapeHtml(rollNumber) + "</strong></p>" +
                "<p>Please visit the student registration portal and use this roll number to complete your registration.</p>"
                +
                "</div>" +
                "<p>If you have any questions, please feel free to contact the school administration.</p>" +
                "<p style='margin-top: 30px;'>Best regards,<br><strong>CampusCore Administration</strong></p>" +
                "<hr style='border: none; border-top: 1px solid #e0e0e0; margin: 20px 0;'>" +
                "<p style='color: #666; font-size: 12px; text-align: center;'>This is an automated message from CampusCore.</p>"
                +
                "</div>" +
                "</body></html>";

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setText(html, true);
            helper.setTo(recipientEmail);
            helper.setSubject("🎉 Admission Approved - Welcome to CampusCore!");
            helper.setFrom(senderEmail, senderName);
            mailSender.send(message);
            log.info("Admission approval email sent successfully to: {}", recipientEmail);
        } catch (MessagingException e) {
            log.error("Failed to send admission approval email to '{}': {}", recipientEmail, e.getMessage());
        } catch (Exception e) {
            log.error("Unexpected error while sending admission approval email to '{}': {}", recipientEmail, e.getMessage());
        }
    }

    
    public void sendTeacherInviteEmail(String recipientEmail, String inviteCode, String subject) {
        if (recipientEmail == null || recipientEmail.isBlank()) {
            log.warn("Cannot send teacher invite email: recipient email is empty");
            return;
        }

        String html = "<html>" +
                "<body style='font-family: Arial, sans-serif; padding: 20px; background-color: #f5f5f5;'>" +
                "<div style='max-width: 600px; margin: 0 auto; background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);'>"
                +
                "<h2 style='color: #4CAF50; text-align: center;'>Welcome to CampusCore!</h2>" +
                "<p>Dear Teacher,</p>" +
                "<p>An account has been set up for you to join CampusCore as a <strong>"
                + escapeHtml(subject) + "</strong> teacher.</p>" +
                "<div style='background-color: #e8f5e9; padding: 20px; border-radius: 5px; margin: 20px 0;'>" +
                "<h3 style='color: #2e7d32; margin-top: 0;'>Your Invite Code:</h3>" +
                "<p style='margin: 10px 0;'><span style='font-size: 24px; color: #1976d2;'>"
                + escapeHtml(inviteCode) + "</span></p>" +
                "</div>" +
                "<div style='background-color: #fff3e0; padding: 15px; border-left: 4px solid #ff9800; margin: 20px 0;'>"
                +
                "<h4 style='color: #e65100; margin-top: 0;'>Next Steps:</h4>" +
                "<p>Please visit the registration portal and use this invite code to set up your own username and password.</p>"
                +
                "</div>" +
                "<p>If you have any questions, please feel free to contact the school administration.</p>" +
                "<p style='margin-top: 30px;'>Best regards,<br><strong>CampusCore Administration</strong></p>" +
                "<hr style='border: none; border-top: 1px solid #e0e0e0; margin: 20px 0;'>" +
                "<p style='color: #666; font-size: 12px; text-align: center;'>This is an automated message from CampusCore.</p>"
                +
                "</div>" +
                "</body></html>";

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setText(html, true);
            helper.setTo(recipientEmail);
            helper.setSubject("Welcome to CampusCore - Your Teacher Invite Code");
            helper.setFrom(senderEmail, senderName);
            mailSender.send(message);
            log.info("Teacher invite email sent successfully to: {}", recipientEmail);
        } catch (MessagingException e) {
            log.error("Failed to send teacher invite email to '{}': {}", recipientEmail, e.getMessage());
        } catch (Exception e) {
            log.error("Unexpected error while sending teacher invite email to '{}': {}", recipientEmail, e.getMessage());
        }
    }

    /**
     * Sends the "Forgot Password" reset link. resetLink is expected to already
     * be the full, ready-to-click frontend URL (built in AuthService).
     */
    public void sendPasswordResetEmail(String recipientEmail, String resetLink) {
        if (recipientEmail == null || recipientEmail.isBlank()) {
            log.warn("Cannot send password reset email: recipient email is empty");
            return;
        }

        String html = "<html>" +
                "<body style='font-family: Arial, sans-serif; padding: 20px; background-color: #f5f5f5;'>" +
                "<div style='max-width: 600px; margin: 0 auto; background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);'>"
                +
                "<h2 style='color: #1976d2; text-align: center;'>Password Reset Request</h2>" +
                "<p>Hello,</p>" +
                "<p>A request was received to reset your CampusCore password.</p>" +
                "<div style='text-align: center; margin: 30px 0;'>" +
                "<a href='" + resetLink
                + "' style='background-color: #1976d2; color: white; padding: 12px 28px; border-radius: 5px; text-decoration: none; display: inline-block;'>Reset Password</a>"
                +
                "</div>" +
                "<p style='color: #666; font-size: 13px;'>Or copy and paste this link into your browser:<br>"
                + "<a href='" + resetLink + "'>" + resetLink + "</a></p>" +
                "<div style='background-color: #fff3e0; padding: 15px; border-left: 4px solid #ff9800; margin: 20px 0;'>"
                +
                "<p style='margin: 0;'>This link expires in <strong>30 minutes</strong>.</p>" +
                "</div>" +
                "<p>If you did not request a password reset, you can safely ignore this email.</p>" +
                "<hr style='border: none; border-top: 1px solid #e0e0e0; margin: 20px 0;'>" +
                "<p style='color: #666; font-size: 12px; text-align: center;'>This is an automated message from CampusCore.</p>"
                +
                "</div>" +
                "</body></html>";

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setText(html, true);
            helper.setTo(recipientEmail);
            helper.setSubject("Password Reset Request");
            helper.setFrom(senderEmail, senderName);
            mailSender.send(message);
            log.info("Password reset email sent successfully to: {}", recipientEmail);
        } catch (MessagingException e) {
            log.error("Failed to send password reset email to '{}': {}", recipientEmail, e.getMessage());
        } catch (Exception e) {
            log.error("Unexpected error while sending password reset email to '{}': {}", recipientEmail,
                    e.getMessage());
        }
    }

    /**
     * Absence notification recipient priority: fatherEmail, then motherEmail
     * (both populated from the approved Admission at student registration),
     * falling back to the student's own email for legacy records that predate
     * these fields.
     */
    private String resolveAbsenceRecipient(Student student) {
        if (notBlank(student.getFatherEmail())) {
            return student.getFatherEmail();
        }
        if (notBlank(student.getMotherEmail())) {
            return student.getMotherEmail();
        }
        if (notBlank(student.getEmail())) {
            return student.getEmail();
        }
        return student.getUser() != null ? student.getUser().getEmail() : null;
    }

    private boolean notBlank(String s) {
        return s != null && !s.isBlank();
    }

    private String escapeHtml(String s) {
        if (s == null)
            return "";
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace("\"", "&quot;").replace("'",
                "&#39;");
    }

}
