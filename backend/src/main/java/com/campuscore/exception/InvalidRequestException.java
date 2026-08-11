package com.campuscore.exception;

/**
 * Thrown by the Service layer when a request fails validation or violates a
 * business rule (missing/mismatched fields, invalid state for the requested
 * operation, a quota/limit being reached, etc.). Mapped to HTTP 400 by
 * GlobalExceptionHandler.
 */
public class InvalidRequestException extends RuntimeException {

    public InvalidRequestException(String message) {
        super(message);
    }
}
