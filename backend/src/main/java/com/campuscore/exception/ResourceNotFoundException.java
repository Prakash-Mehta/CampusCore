package com.campuscore.exception;

/**
 * Thrown by the Service layer when a lookup (by ID or other identifier)
 * finds no matching record. Mapped to HTTP 404 by GlobalExceptionHandler.
 */
public class ResourceNotFoundException extends RuntimeException {

    public ResourceNotFoundException(String message) {
        super(message);
    }
}
