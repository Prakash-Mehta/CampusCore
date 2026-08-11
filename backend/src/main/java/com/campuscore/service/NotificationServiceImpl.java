package com.campuscore.service;

import com.campuscore.dto.NotificationDTO;
import com.campuscore.entity.Notification;
import com.campuscore.exception.ResourceNotFoundException;
import com.campuscore.repository.NotificationRepository;
import com.campuscore.security.OwnershipGuard;
import lombok.RequiredArgsConstructor;
import org.modelmapper.ModelMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class NotificationServiceImpl implements NotificationService {

    private final NotificationRepository notificationRepository;
    private final ModelMapper modelMapper;
    private final OwnershipGuard ownershipGuard;

    @Override
    public List<NotificationDTO> getUnreadNotifications(Long userId) {
        ownershipGuard.assertUserAccess(userId);

        return notificationRepository.findByUserUserIdAndIsReadFalseOrderByCreatedAtDesc(userId).stream()
                .map(n -> modelMapper.map(n, NotificationDTO.class))
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public void markAsRead(Long notificationId) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        ownershipGuard.assertUserAccess(notification.getUser().getUserId());

        notification.setRead(true);
        notificationRepository.save(notification);
    }
}
