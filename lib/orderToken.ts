// lib/orderToken.ts
import crypto from "crypto";

export interface OrderConfirmationPayload {
    orderId: string;
    phone?: string;
    firstName?: string;
    district?: string;
    amount: number;
    contentIds?: string[];
    productSlug?: string;
    fbp?: string;
    fbc?: string;
    ip?: string;
    ua?: string;
    sourceUrl?: string;
}

function signEncodedPayload(encoded: string, secret: string): string {
    return crypto.createHmac("sha256", secret).update(encoded).digest("base64url");
}

export function createOrderConfirmationToken(
    payload: OrderConfirmationPayload,
    secret: string
): string {
    const compactPayload = Object.fromEntries(
        Object.entries(payload).filter(([, value]) => value !== undefined && value !== "")
    );
    const encoded = Buffer.from(JSON.stringify(compactPayload), "utf8").toString("base64url");
    const signature = signEncodedPayload(encoded, secret);
    return `${encoded}.${signature}`;
}

export function verifyOrderConfirmationToken(
    token: string,
    secret: string
): OrderConfirmationPayload | null {
    const dotIndex = token.indexOf(".");
    if (dotIndex <= 0 || dotIndex === token.length - 1) {
        return null;
    }

    const encoded = token.slice(0, dotIndex);
    const signature = token.slice(dotIndex + 1);
    const expectedSignature = signEncodedPayload(encoded, secret);

    const sigBuf = Buffer.from(signature, "utf8");
    const expectedBuf = Buffer.from(expectedSignature, "utf8");
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
        return null;
    }

    try {
        const decoded = Buffer.from(encoded, "base64url").toString("utf8");
        const parsed = JSON.parse(decoded) as OrderConfirmationPayload;
        if (!parsed || typeof parsed.orderId !== "string" || !parsed.orderId) {
            return null;
        }
        return parsed;
    } catch {
        return null;
    }
}
