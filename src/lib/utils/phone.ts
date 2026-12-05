/**
 * Indian Mobile Number Utilities
 *
 * Indian mobile numbers:
 *  - 10 digits
 *  - Start with 6, 7, 8, or 9
 *  - E.164 format: +91XXXXXXXXXX
 *
 * Examples: +919876543210, +918800001234
 */

/** Normalise any Indian number input → +91XXXXXXXXXX */
export function normaliseIndianPhone(raw: string): string {
    // Strip everything except digits and leading +
    let digits = raw.replace(/[^\d]/g, '');

    // Remove country code if already prefixed
    if (digits.startsWith('91') && digits.length === 12) {
        digits = digits.slice(2); // strip 91
    }
    if (digits.startsWith('0') && digits.length === 11) {
        digits = digits.slice(1); // strip leading 0
    }

    return `+91${digits}`;
}

/** Full E.164 normaliser (supports any country code too) */
export function normalisePhone(raw: string): string {
    const stripped = raw.replace(/[\s\-().]/g, '');
    if (stripped.startsWith('+')) return stripped;
    // Assume Indian if no country code and 10 digits starting with 6-9
    if (/^[6-9]\d{9}$/.test(stripped)) return `+91${stripped}`;
    return `+${stripped}`;
}

/** Validate a fully-normalised Indian number */
export function isValidIndianNumber(e164: string): boolean {
    return /^\+91[6-9]\d{9}$/.test(e164);
}

/** Validate any E.164 number */
export function isValidE164(e164: string): boolean {
    return /^\+\d{7,15}$/.test(e164);
}

/** Format for display: +919876543210 → +91 98765 43210 */
export function formatIndianDisplay(e164: string): string {
    if (!e164.startsWith('+91')) return e164;
    const local = e164.slice(3); // 10 digits
    if (local.length !== 10) return e164;
    return `+91 ${local.slice(0, 5)} ${local.slice(5)}`;
}

/** Check if raw input looks like a 10-digit Indian number */
export function isComplete10Digit(raw: string): boolean {
    const digits = raw.replace(/[^\d]/g, '');
    return digits.length === 10 && /^[6-9]/.test(digits);
}
