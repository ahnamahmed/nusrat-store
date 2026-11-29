// lib/checkoutProtection.ts

const BD_PHONE_REGEX = /^01[3-9]\d{8}$/;
const REPEATED_DIGITS_REGEX = /^01\d(\d)\1{7}$/;
const SEQUENTIAL_PATTERNS = ["12345678", "98765432"];
const ORDER_COOLDOWN_KEY = "nusrat_last_order_ts";
const ORDER_COOLDOWN_MS = 600_000; // 10 minutes
const DEFAULT_MIN_ADDRESS_LENGTH = 12;

export function normalizeBdPhone(rawPhone: string): string {
    return rawPhone.replace(/\D/g, "").replace(/^88/, "");
}

export function isValidBdPhone(cleanPhone: string): boolean {
    if (!BD_PHONE_REGEX.test(cleanPhone)) return false;
    if (REPEATED_DIGITS_REGEX.test(cleanPhone)) return false;
    if (SEQUENTIAL_PATTERNS.some((seq) => cleanPhone.includes(seq))) return false;
    return true;
}

export function validateOrderFields(params: {
    phone: string;
    name: string;
    address: string;
    minAddressLength?: number;
}): { ok: true; cleanPhone: string } | { ok: false; error: string } {
    const cleanPhone = normalizeBdPhone(params.phone);
    if (!isValidBdPhone(cleanPhone)) {
        return {
            ok: false,
            error: "অনুগ্রহ করে একটি সঠিক ১১ ডিজিটের সচল মোবাইল নম্বর দিন (যেমন: 017xxxxxxxx)",
        };
    }

    if (params.name.trim().length < 2) {
        return {
            ok: false,
            error: "অনুগ্রহ করে আপনার সম্পূর্ণ নাম লিখুন।",
        };
    }

    const trimmedAddress = params.address.trim();
    const minAddr = params.minAddressLength ?? DEFAULT_MIN_ADDRESS_LENGTH;
    const wordCount = trimmedAddress ? trimmedAddress.split(/\s+/).length : 0;
    if (trimmedAddress.length < minAddr || wordCount < 2) {
        return {
            ok: false,
            error: "অনুগ্রহ করে বাসা নম্বর, রোড ও এলাকাসহ সম্পূর্ণ ডেলিভারি ঠিকানা লিখুন।",
        };
    }

    return { ok: true, cleanPhone };
}

export function validateCheckoutSubmission(params: {
    phone: string;
    name: string;
    address: string;
    honeypot?: string;
    minAddressLength?: number;
}): { ok: true; cleanPhone: string } | { ok: false; error: string; isBot?: boolean } {
    if (params.honeypot && params.honeypot.trim().length > 0) {
        return { ok: false, error: "", isBot: true };
    }

    const fieldCheck = validateOrderFields(params);
    if (!fieldCheck.ok) {
        return fieldCheck;
    }

    if (typeof window !== "undefined") {
        try {
            const lastTs = Number(window.localStorage.getItem(ORDER_COOLDOWN_KEY) || "0");
            if (lastTs && Date.now() - lastTs < ORDER_COOLDOWN_MS) {
                return {
                    ok: false,
                    error: "আপনার একটি অর্ডার ইতিমধ্যেই প্রক্রিয়াধীন আছে। অনুগ্রহ করে ১০ মিনিট পর আবার চেষ্টা করুন অথবা প্রয়োজনে WhatsApp-এ যোগাযোগ করুন।",
                };
            }
        } catch {
            // Ignore localStorage access errors
        }
    }

    return fieldCheck;
}

export function recordOrderSubmissionTimestamp(): void {
    if (typeof window === "undefined") return;
    try {
        window.localStorage.setItem(ORDER_COOLDOWN_KEY, String(Date.now()));
    } catch {
        // Ignore localStorage access errors
    }
}
