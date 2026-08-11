package com.campuscore.controller;

import com.campuscore.dto.ApiResponse;
import com.campuscore.dto.NotificationDTO;
import com.campuscore.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping("/unread/{userId}")
    public ResponseEntity<ApiResponse<List<NotificationDTO>>> getUnreadNotifications(@PathVariable Long userId) {
        List<NotificationDTO> notifications = notificationService.getUnreadNotifications(userId);
        return ResponseEntity.ok(new ApiResponse<>(true, null, notifications, null));
    }

    // No try/catch: markAsRead only throws ResourceNotFoundException and AccessDeniedException.
    // Both are already mapped by GlobalExceptionHandler to the same 404/403 this method used to
    // return manually (the old AccessDeniedException catch was a bare rethrow - no effect either way).
    @PutMapping("/read/{notificationId}")
    public ResponseEntity<ApiResponse<Void>> markAsRead(@PathVariable Long notificationId) {
        notificationService.markAsRead(notificationId);
        return ResponseEntity.ok(new ApiResponse<>(true, "Notification marked as read", null, null));
    }
}
