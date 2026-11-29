"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { isValidBdPhone, normalizeBdPhone } from "@/lib/checkoutProtection";

interface AbandonedLeadSnapshot {
    name: string;
    address: string;
    color: string;
    size: string;
    isComplete: boolean;
}

interface UseAbandonedCheckoutOptions {
    snapshot: AbandonedLeadSnapshot;
    source: string;
    delayMs?: number;
    onValidPhone?: (cleanPhone: string) => void;
}

export function useAbandonedCheckout({
    snapshot,
    source,
    delayMs = 20000,
    onValidPhone,
}: UseAbandonedCheckoutOptions) {
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const hasCapturedRef = useRef(false);
    const [hasCaptured, setHasCaptured] = useState(false);

    const latestRef = useRef<AbandonedLeadSnapshot>(snapshot);
    useEffect(() => {
        latestRef.current = snapshot;
    }, [snapshot]);

    useEffect(() => {
        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, []);

    const cancelAbandonedCapture = useCallback(() => {
        if (timerRef.current) {
            clearTimeout(timerRef.current);
            timerRef.current = null;
        }
    }, []);

    const sendAbandonedRequest = useCallback(
        async (cleanPhone: string) => {
            const current = latestRef.current;
            if (
                hasCapturedRef.current ||
                current.isComplete ||
                !isValidBdPhone(cleanPhone)
            ) {
                return;
            }

            hasCapturedRef.current = true;
            setHasCaptured(true);

            try {
                await fetch("/api/abandoned", {
                    method: "POST",
                    keepalive: true,
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        type: "abandoned",
                        phone: cleanPhone,
                        name: current.name.trim(),
                        color: current.color,
                        size: current.size,
                        address: current.address.trim(),
                        source,
                    }),
                });
            } catch {
                // Background tracking fails silently
            }
        },
        [source]
    );

    const captureAbandonedLead = useCallback(
        (rawPhone: string) => {
            const cleanPhone = normalizeBdPhone(rawPhone);
            if (
                isValidBdPhone(cleanPhone) &&
                !hasCapturedRef.current &&
                !latestRef.current.isComplete
            ) {
                onValidPhone?.(cleanPhone);
                if (timerRef.current) clearTimeout(timerRef.current);
                timerRef.current = setTimeout(() => {
                    sendAbandonedRequest(cleanPhone);
                }, delayMs);
            }
        },
        [delayMs, onValidPhone, sendAbandonedRequest]
    );

    return {
        hasCaptured,
        captureAbandonedLead,
        cancelAbandonedCapture,
    };
}
