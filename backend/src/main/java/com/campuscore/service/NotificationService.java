package com.campuscore.service;

import com.campuscore.dto.NotificationDTO;
import java.util.List;

public interface NotificationService {
    List<NotificationDTO> getUnreadNotifications(Long userId);

    void markAsRead(Long notificationId);
}
