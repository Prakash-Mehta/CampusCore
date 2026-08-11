package com.campuscore.config;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import com.campuscore.dto.ApiError;
import com.campuscore.dto.ApiResponse;
import com.campuscore.exception.ResourceAlreadyExistsException;
import com.campuscore.exception.ResourceNotFoundException;
import com.campuscore.exception.InvalidRequestException;
import org.springframework.security.access.AccessDeniedException;
import lombok.extern.slf4j.Slf4j;

@RestControllerAdvice
@Slf4j
public class GlobalExceptionHandler {

    // Added in Phase 5I: AuthService.login() now lets bad credentials throw
    // instead of catching them and returning a 200 with success=false. A
    // generic message is used (never ex.getMessage()) so this can't leak
    // whether a username/email exists in the system.
    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ApiResponse<Void>> handleAuthentication(AuthenticationException ex) {
        log.warn("Authentication failed: {}", ex.getMessage());
        ApiResponse<Void> body = new ApiResponse<>();
        body.setSuccess(false);
        body.setMessage("Invalid credentials");
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(body);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiResponse<Void>> handleAccessDenied(AccessDeniedException ex) {
        log.warn("Access denied: {}", ex.getMessage());
        ApiResponse<Void> body = new ApiResponse<>();
        body.setSuccess(false);
        body.setMessage(ex.getMessage());
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(body);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<Void>> handleAllExceptions(Exception ex) {
        // Full detail (message + stack trace) goes to the server log only.
        // The client gets a generic message so internal details (SQL errors,
        // stack frames, file paths, etc.) never leak in the response.
        log.error("Unhandled exception: {}", ex.getMessage(), ex);
        ApiResponse<Void> body = new ApiResponse<>();
        body.setSuccess(false);
        body.setMessage("An unexpected error occurred. Please try again.");
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(body);
    }

    @ExceptionHandler(ResourceAlreadyExistsException.class)
    public ResponseEntity<ApiResponse<Void>> handleResourceExists(
            ResourceAlreadyExistsException ex) {

        ApiResponse<Void> body = new ApiResponse<>();
        body.setSuccess(false);
        body.setMessage(ex.getMessage());
        body.setError(new ApiError(ex.getField(), null));

        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(body);
    }

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ApiResponse<Void>> handleResourceNotFound(ResourceNotFoundException ex) {
        ApiResponse<Void> body = new ApiResponse<>();
        body.setSuccess(false);
        body.setMessage(ex.getMessage());
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(body);
    }

    @ExceptionHandler(InvalidRequestException.class)
    public ResponseEntity<ApiResponse<Void>> handleInvalidRequest(InvalidRequestException ex) {
        ApiResponse<Void> body = new ApiResponse<>();
        body.setSuccess(false);
        body.setMessage(ex.getMessage());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(body);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<Void>> handleValidationExceptions(MethodArgumentNotValidException ex) {
        ApiResponse<Void> body = new ApiResponse<>();
        body.setSuccess(false);
        body.setMessage(ex.getBindingResult().getAllErrors().get(0).getDefaultMessage());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(body);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiResponse<Void>> handleDuplicate(DataIntegrityViolationException ex) {
        ApiResponse<Void> body = new ApiResponse<>();
        body.setSuccess(false);

        String msg = ex.getMostSpecificCause().getMessage();

        if (msg.contains("roll_no")) {
            body.setError(new ApiError("rollNo", null));
            body.setMessage("Roll number already exists");
        } else if (msg.contains("email")) {
            body.setError(new ApiError("email", null));
            body.setMessage("Email already exists");
        } else if (msg.contains("phone")) {
            body.setError(new ApiError("phone", null));
            body.setMessage("Phone number already exists");
        } else {
            body.setMessage("Duplicate record exists");
        }

        return ResponseEntity.badRequest().body(body);
    }
}
