package com.campuscore.validation;

/**
 * Centralized, reusable format-validation rules for email and phone fields.
 *
 * Every DTO in the project should reference these constants instead of
 * declaring its own regex/message, so the rules (and the user-facing text)
 * stay identical everywhere an email or phone number is accepted.
 *
 * Scope: these check FORMAT ONLY.
 *  - Email format is validated using jakarta.validation's built-in {@code @Email}
 *    annotation (no custom regex needed/duplicated).
 *  - Phone numbers are restricted to Indian mobile numbers: exactly 10 digits
 *    starting with 6, 7, 8, or 9, with an optional "+91" prefix.
 * Neither of these rules verifies that the email/phone actually exists, is
 * reachable, or is active (no OTP, no verification link, no DNS/mailbox
 * lookup) — that is intentionally out of scope.
 */
public final class ValidationPatterns {

    private ValidationPatterns() {
        // no instances
    }

    /** Required Indian mobile number, e.g. "9876543210" or "+919876543210". */
    public static final String INDIAN_PHONE = "^(\\+91)?[6-9][0-9]{9}$";

    /** Same rule as {@link #INDIAN_PHONE}, but also accepts an empty string — for optional phone fields. */
    public static final String INDIAN_PHONE_OPTIONAL = "^$|^(\\+91)?[6-9][0-9]{9}$";

    /** Shared user-facing message for both {@link #INDIAN_PHONE} and {@link #INDIAN_PHONE_OPTIONAL}. */
    public static final String PHONE_MESSAGE =
            "Enter a valid 10-digit Indian mobile number starting with 6-9 (optionally prefixed with +91)";

    /** Shared user-facing message for {@code @Email} validation failures. */
    public static final String EMAIL_MESSAGE = "Enter a valid email address";
}
