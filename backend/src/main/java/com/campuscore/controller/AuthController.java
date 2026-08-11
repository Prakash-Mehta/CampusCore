package com.campuscore.controller;

import com.campuscore.dto.ApiResponse;
import com.campuscore.dto.AuthResponse;
import com.campuscore.dto.ForgotPasswordRequest;
import com.campuscore.dto.LoginRequest;
import com.campuscore.dto.RegisterRequest;
import com.campuscore.dto.ResetPasswordRequest;
import com.campuscore.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<AuthResponse>> register(@Valid @RequestBody RegisterRequest request) {
        AuthResponse response = authService.register(request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Registration successful", response, null));
    }

    // No try/catch: bad credentials now throw AuthenticationException from
    // AuthService.login(), which GlobalExceptionHandler maps to 401. This
    // replaces the old soft-failure (200 + success:false) anti-pattern -
    // the highest-risk item in the original migration plan, since
    // AuthContext.jsx's branch on response.data.success had to change in the
    // same deployment. See Frontend/src/context/AuthContext.jsx.
    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest request) {
        AuthResponse response = authService.login(request);
        return ResponseEntity.ok(new ApiResponse<>(true, "Login successful", response, null));
    }

    // try/catch removed: the only exception here is InvalidRequestException,
    // which GlobalExceptionHandler already maps to the same 400 this catch
    // used to build by hand. Body changes from a raw Map to ApiResponse; the
    // message/subject payload moves into `data`.
    @GetMapping("/validate-invite")
    public ResponseEntity<ApiResponse<Map<String, Object>>> validateInvite(@RequestParam(required = false) String inviteCode,
            @RequestParam(required = false) String email) {
        Map<String, Object> result = authService.validateInvite(inviteCode, email);
        return ResponseEntity.ok(new ApiResponse<>(true, (String) result.get("message"), result, null));
    }

    // Untouched per Phase 5I scope: plain-string health check for
    // infra/monitoring consumers, explicitly excluded from the envelope.
    @GetMapping("/health")
    public ResponseEntity<String> health() {
        return ResponseEntity.ok("Backend is running");
    }

    // --- Forgot Password -------------------------------------------------

    /**
     * Always returns the same generic message, whether or not the email
     * matched an account - the service layer is what actually decides
     * silently whether to generate a token and send an email.
     */
    @PostMapping("/forgot-password")
    public ResponseEntity<ApiResponse<Void>> forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        authService.forgotPassword(request.getEmail());
        return ResponseEntity.ok(new ApiResponse<>(true,
                "If an account with this email exists, a password reset link has been sent.", null, null));
    }

    /**
     * Lets the Reset Password page check the token as soon as it loads, so
     * it can show the invalid/expired message immediately instead of only
     * after the user fills out and submits the form.
     *
     * try/catch removed: the only exception here is InvalidRequestException,
     * which GlobalExceptionHandler already maps to the same 400 this catch
     * used to build by hand. The frontend never reads the `valid` key (it
     * branches on the promise resolving vs rejecting), so moving it into
     * `data` on success only is safe.
     */
    @GetMapping("/validate-reset-token")
    public ResponseEntity<ApiResponse<Map<String, Boolean>>> validateResetToken(@RequestParam String token) {
        authService.validateResetToken(token);
        return ResponseEntity.ok(new ApiResponse<>(true, "Token is valid", Map.of("valid", true), null));
    }

    // try/catch removed: the only exception here is InvalidRequestException,
    // which GlobalExceptionHandler already maps to the same 400 this catch
    // used to build by hand.
    @PostMapping("/reset-password")
    public ResponseEntity<ApiResponse<Void>> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        authService.resetPassword(request.getToken(), request.getNewPassword());
        return ResponseEntity.ok(new ApiResponse<>(true,
                "Your password has been reset successfully. You can now log in with your new password.", null, null));
    }
}
