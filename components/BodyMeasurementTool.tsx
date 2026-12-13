"use client";

import React, { useEffect, useRef, useState } from "react";
import {
    FilesetResolver,
    PoseLandmarker,
    NormalizedLandmark,
} from "@mediapipe/tasks-vision";

type Lang = "bn" | "en";
type ProductType = "panjabi" | "jubba";
type FitType = "Slim" | "Regular" | "Loose";
type Step = "setup" | "front" | "side" | "result";

interface PanjabiSpec {
    size: "S" | "M" | "L" | "XL";
    length: number;
    chest: number;
    sleeve: number;
    shoulder: number;
}

interface JubbaSpec {
    size: string;
    lengthCode: 52 | 54 | 56;
    length: number;
    chest: number;
    sleeve: number;
    chartFitting: FitType;
}

interface ScanMetrics {
    product: ProductType;
    rawChestInches: number;
    recommendedSize: string;
    specs: {
        length: string;
        chest: string;
        sleeve: string;
        extraLabelBn: string;
        extraLabelEn: string;
        extraValue: string;
    };
    heightNoteBn?: string;
    heightNoteEn?: string;
}

// Exact Nusrat Panjabi Size Chart
const PANJABI_CHART: PanjabiSpec[] = [
    { size: "S", length: 40, chest: 40, sleeve: 24, shoulder: 16 },
    { size: "M", length: 42, chest: 42, sleeve: 24.5, shoulder: 16.5 },
    { size: "L", length: 44, chest: 44, sleeve: 25, shoulder: 17 },
    { size: "XL", length: 46, chest: 46, sleeve: 25.5, shoulder: 18 },
];

// Exact Nusrat Arabian Jubba Size Guide
const JUBBA_CHART: JubbaSpec[] = [
    { size: "52 - S", lengthCode: 52, length: 52, chest: 42, sleeve: 23.5, chartFitting: "Slim" },
    { size: "52 - M", lengthCode: 52, length: 52, chest: 44, sleeve: 23.5, chartFitting: "Regular" },
    { size: "52 - L", lengthCode: 52, length: 52, chest: 46, sleeve: 23.5, chartFitting: "Loose" },
    { size: "54 - S", lengthCode: 54, length: 54, chest: 42, sleeve: 25, chartFitting: "Slim" },
    { size: "54 - M", lengthCode: 54, length: 54, chest: 44, sleeve: 25, chartFitting: "Regular" },
    { size: "54 - L", lengthCode: 54, length: 54, chest: 46, sleeve: 25, chartFitting: "Loose" },
    { size: "56 - S", lengthCode: 56, length: 56, chest: 42, sleeve: 26, chartFitting: "Slim" },
    { size: "56 - M", lengthCode: 56, length: 56, chest: 44, sleeve: 26, chartFitting: "Regular" },
    { size: "56 - L", lengthCode: 56, length: 56, chest: 46, sleeve: 26, chartFitting: "Loose" },
];

const FIT_EASE_INCHES: Record<FitType, number> = {
    Slim: 2.5,
    Regular: 4.0,
    Loose: 5.5,
};

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
function toBnNumber(val: number | string): string {
    return String(val).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

export default function BodyMeasurementTool({
    whatsappNumber = "8801XXXXXXXXX", // Replace with Nusrat WhatsApp number
}: {
    whatsappNumber?: string;
}) {
    const [lang, setLang] = useState<Lang>("bn");
    const [voiceOn, setVoiceOn] = useState<boolean>(true);
    const [landmarker, setLandmarker] = useState<PoseLandmarker | null>(null);
    const [modelLoading, setModelLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // User Inputs
    const [product, setProduct] = useState<ProductType>("panjabi");
    const [feet, setFeet] = useState<number>(5);
    const [inches, setInches] = useState<number>(5);
    const [fit, setFit] = useState<FitType>("Regular");

    // Capture Flow
    const [step, setStep] = useState<Step>("setup");
    const [cameraActive, setCameraActive] = useState(false);
    const [facingMode, setFacingMode] = useState<"user" | "environment">("environment");
    const [countdown, setCountdown] = useState<number | null>(null);

    const [frontPreview, setFrontPreview] = useState<string | null>(null);
    const [sidePreview, setSidePreview] = useState<string | null>(null);

    const [frontStats, setFrontStats] = useState<{
        pxPerInch: number;
        chestWidthPx: number;
    } | null>(null);
    const [result, setResult] = useState<ScanMetrics | null>(null);

    const videoRef = useRef<HTMLVideoElement | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const timerRef = useRef<NodeJS.Timeout | null>(null);

    // Gentle Bangla/English Voice Prompt
    const speakInstruction = (bnText: string, enText: string) => {
        if (!voiceOn || typeof window === "undefined" || !("speechSynthesis" in window)) {
            return;
        }
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(lang === "bn" ? bnText : enText);
        utterance.lang = lang === "bn" ? "bn-BD" : "en-US";
        utterance.rate = 0.9; // Slightly slower pace for elders
        window.speechSynthesis.speak(utterance);
    };

    // 1. Initialize MediaPipe Pose Landmarker
    useEffect(() => {
        let active = true;
        async function initMediaPipe() {
            try {
                const vision = await FilesetResolver.forVisionTasks(
                    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
                );
                const pose = await PoseLandmarker.createFromOptions(vision, {
                    baseOptions: {
                        modelAssetPath:
                            "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task",
                        delegate: "GPU",
                    },
                    runningMode: "IMAGE",
                    numPoses: 1,
                    outputSegmentationMasks: true,
                });
                if (active) {
                    setLandmarker(pose);
                    setModelLoading(false);
                }
            } catch {
                if (active) {
                    setError(
                        lang === "bn"
                            ? "সাইজ মাপার সিস্টেম চালু হতে সমস্যা হচ্ছে। অনুগ্রহ করে পেজটি রিফ্রেশ দিন।"
                            : "Could not load scanner. Please refresh the page."
                    );
                    setModelLoading(false);
                }
            }
        }
        initMediaPipe();
        return () => {
            active = false;
            stopCamera();
            if (timerRef.current) clearInterval(timerRef.current);
        };
    }, []);

    // 2. Camera Controls (Defaults to Back Camera so family member can take photo)
    const startCamera = async (mode = facingMode) => {
        stopCamera();
        setError(null);
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: mode,
                    width: { ideal: 1080 },
                    height: { ideal: 1920 },
                },
                audio: false,
            });
            streamRef.current = stream;
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                await videoRef.current.play();
            }
            setCameraActive(true);
        } catch {
            setCameraActive(false);
            setError(
                lang === "bn"
                    ? "ক্যামেরা চালু করা যাচ্ছে না। নিচের বাটন থেকে গ্যালারির ছবি দিন অথবা হোয়াটসঅ্যাপে যোগাযোগ করুন।"
                    : "Camera blocked. Please upload a photo from gallery or contact us on WhatsApp."
            );
        }
    };

    const stopCamera = () => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((t) => t.stop());
            streamRef.current = null;
        }
        setCameraActive(false);
    };

    const toggleCamera = () => {
        const next = facingMode === "environment" ? "user" : "environment";
        setFacingMode(next);
        startCamera(next);
    };

    // 5-Second Self Timer so user can prop phone up
    const startCountdownCapture = () => {
        if (countdown !== null) return;
        let sec = 5;
        setCountdown(sec);
        speakInstruction(
            "৫ সেকেন্ড পর ছবি তোলা হবে। সোজা হয়ে দাঁড়ান।",
            "Taking photo in 5 seconds. Please stand straight."
        );
        timerRef.current = setInterval(() => {
            sec -= 1;
            if (sec <= 0) {
                if (timerRef.current) clearInterval(timerRef.current);
                setCountdown(null);
                handleCaptureFromVideo();
            } else {
                setCountdown(sec);
            }
        }, 1000);
    };

    // 3. Size Calculation Logic (Panjabi & Arabian Jubba)
    const calculateProductSize = (rawChestInches: number): ScanMetrics => {
        const totalUserInches = feet * 12 + inches;
        const ease = FIT_EASE_INCHES[fit];
        const targetGarmentChest = rawChestInches + ease;

        if (product === "panjabi") {
            const matched =
                PANJABI_CHART.find((item) => targetGarmentChest <= item.chest + 0.5) ??
                PANJABI_CHART[PANJABI_CHART.length - 1];

            return {
                product: "panjabi",
                rawChestInches: Number(rawChestInches.toFixed(1)),
                recommendedSize: matched.size,
                specs: {
                    length: `${matched.length}"`,
                    chest: `${matched.chest}"`,
                    sleeve: `${matched.sleeve}"`,
                    extraLabelBn: "কাঁধ",
                    extraLabelEn: "Shoulder",
                    extraValue: `${matched.shoulder}"`,
                },
            };
        }

        // Arabian Jubba: Height determines 52 / 54 / 56; Chest determines S / M / L
        let lengthCode: 52 | 54 | 56 = 54;
        let heightNoteBn: string | undefined;
        let heightNoteEn: string | undefined;

        if (totalUserInches <= 64) {
            lengthCode = 52;
            if (totalUserInches < 62) {
                heightNoteBn = "আপনার উচ্চতা ৫'২\"-এর কম হওয়ায় ৫২ লম্বা জুব্বা নিচে সামান্য সেলাই লাগতে পারে।";
                heightNoteEn = "Under 5'2\" — length 52 may need slight bottom hemming.";
            }
        } else if (totalUserInches <= 67) {
            lengthCode = 54;
        } else {
            lengthCode = 56;
            if (totalUserInches > 70) {
                heightNoteBn = "৫৬ আমাদের সবচেয়ে লম্বা স্ট্যান্ডার্ড জুব্বা সাইজ।";
                heightNoteEn = "56 is our longest standard Jubba length.";
            }
        }

        const lengthGroup = JUBBA_CHART.filter((j) => j.lengthCode === lengthCode);
        const matchedJubba =
            lengthGroup.find((item) => targetGarmentChest <= item.chest + 0.75) ??
            lengthGroup[lengthGroup.length - 1];

        return {
            product: "jubba",
            rawChestInches: Number(rawChestInches.toFixed(1)),
            recommendedSize: matchedJubba.size,
            specs: {
                length: `${matchedJubba.length}"`,
                chest: `${matchedJubba.chest}"`,
                sleeve: `${matchedJubba.sleeve}"`,
                extraLabelBn: "কাটিং",
                extraLabelEn: "Cut",
                extraValue:
                    matchedJubba.chartFitting === "Slim"
                        ? "স্লিম"
                        : matchedJubba.chartFitting === "Regular"
                            ? "রেগুলার"
                            : "লুজ",
            },
            heightNoteBn,
            heightNoteEn,
        };
    };

    // 4. Mask Measurement Helper
    const measureMaskSpanAtY = (
        maskData: Float32Array,
        maskW: number,
        maskH: number,
        normY: number,
        minNormX: number,
        maxNormX: number
    ): number => {
        const row = Math.min(maskH - 1, Math.max(0, Math.round(normY * maskH)));
        const startCol = Math.max(0, Math.floor(minNormX * maskW));
        const endCol = Math.min(maskW - 1, Math.ceil(maxNormX * maskW));

        let firstPersonCol = -1;
        let lastPersonCol = -1;

        for (let col = startCol; col <= endCol; col++) {
            if (maskData[row * maskW + col] > 0.5) {
                if (firstPersonCol === -1) firstPersonCol = col;
                lastPersonCol = col;
            }
        }

        if (firstPersonCol === -1 || lastPersonCol <= firstPersonCol) return 0;
        return (lastPersonCol - firstPersonCol) / maskW;
    };

    // 5. Analyze Photo
    const analyzeCanvas = (
        canvas: HTMLCanvasElement,
        view: "front" | "side"
    ): boolean => {
        if (!landmarker) return false;
        setError(null);

        const detection = landmarker.detect(canvas);
        if (!detection.landmarks || detection.landmarks.length === 0) {
            const msgBn = "পুরো শরীর ছবিতে আসেনি। ক্যামেরা থেকে একটু দূরে দাঁড়ান যেন মাথা থেকে পা পর্যন্ত দেখা যায়।";
            const msgEn = "Full body not visible. Step back so head to feet appear in frame.";
            setError(lang === "bn" ? msgBn : msgEn);
            speakInstruction(msgBn, msgEn);
            return false;
        }

        const lm: NormalizedLandmark[] = detection.landmarks[0];
        const mask = detection.segmentationMasks?.[0];

        const nose = lm[0];
        const leftShoulder = lm[11];
        const rightShoulder = lm[12];
        const leftHip = lm[23];
        const rightHip = lm[24];
        const leftHeel = lm[29];
        const rightHeel = lm[30];

        if (
            (leftHeel.visibility ?? 0) < 0.4 ||
            (rightHeel.visibility ?? 0) < 0.4 ||
            (leftShoulder.visibility ?? 0) < 0.5
        ) {
            mask?.close();
            const msgBn = "পা বা কাঁধ কেটে গেছে। অনুগ্রহ করে পা থেকে মাথা পর্যন্ত পুরো ছবি তুলুন।";
            const msgEn = "Feet or shoulders are cut off. Keep your full body inside the frame.";
            setError(lang === "bn" ? msgBn : msgEn);
            speakInstruction(msgBn, msgEn);
            return false;
        }

        const shoulderMidY = (leftShoulder.y + rightShoulder.y) / 2;
        const hipMidY = (leftHip.y + rightHip.y) / 2;
        const heelMidY = Math.max(leftHeel.y, rightHeel.y);

        const headTopY = Math.max(0.01, nose.y - (shoulderMidY - nose.y) * 0.45);
        const bodyPixelHeight = (heelMidY - headTopY) * canvas.height;

        const totalUserInches = feet * 12 + inches;
        const pxPerInch = bodyPixelHeight / totalUserInches;
        const chestY = shoulderMidY + (hipMidY - shoulderMidY) * 0.22;

        if (view === "front") {
            const shoulderSpanNorm = Math.abs(leftShoulder.x - rightShoulder.x);
            const minX = Math.min(leftShoulder.x, rightShoulder.x);
            const maxX = Math.max(leftShoulder.x, rightShoulder.x);

            let chestWidthPx = shoulderSpanNorm * canvas.width * 0.9;

            if (mask) {
                const maskFloat = mask.getAsFloat32Array();
                const spanNorm = measureMaskSpanAtY(
                    maskFloat,
                    mask.width,
                    mask.height,
                    chestY,
                    minX,
                    maxX
                );
                if (spanNorm > 0.05) {
                    chestWidthPx = spanNorm * canvas.width;
                }
            }

            mask?.close();
            setFrontStats({ pxPerInch, chestWidthPx });
            speakInstruction(
                "সামনের ছবি ঠিক আছে। এবার একপাশে ঘুরে পাশের ছবি তুলুন।",
                "Front photo captured. Now turn sideways for the side photo."
            );
            return true;
        }

        if (view === "side" && frontStats) {
            const torsoCenterX =
                (leftShoulder.x + rightShoulder.x + leftHip.x + rightHip.x) / 4;

            let chestDepthPx = 0;
            if (mask) {
                const maskFloat = mask.getAsFloat32Array();
                const spanNorm = measureMaskSpanAtY(
                    maskFloat,
                    mask.width,
                    mask.height,
                    chestY,
                    torsoCenterX - 0.18,
                    torsoCenterX + 0.18
                );
                chestDepthPx = spanNorm * canvas.width;
            }

            mask?.close();

            if (chestDepthPx <= 10) {
                const msgBn = "পাশের মাপ বোঝা যাচ্ছে না। একপাশে ঘুরে সোজা হয়ে দাঁড়ান।";
                const msgEn = "Side view unclear. Please stand straight sideways.";
                setError(lang === "bn" ? msgBn : msgEn);
                speakInstruction(msgBn, msgEn);
                return false;
            }

            const chestWidthInches = frontStats.chestWidthPx / frontStats.pxPerInch;
            const chestDepthInches = chestDepthPx / pxPerInch;

            const a = chestWidthInches / 2;
            const b = chestDepthInches / 2;
            const rawChestInches =
                Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));

            const computed = calculateProductSize(rawChestInches);
            setResult(computed);
            speakInstruction(
                `আপনার মাপ সম্পন্ন হয়েছে। আপনার জন্য সেরা সাইজ ${computed.recommendedSize}।`,
                `Measurement complete. Your recommended size is ${computed.recommendedSize}.`
            );
            return true;
        }

        mask?.close();
        return false;
    };

    // 6. Capture & Upload
    const handleCaptureFromVideo = () => {
        const video = videoRef.current;
        if (!video) return;

        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.9);

        if (step === "front") {
            if (analyzeCanvas(canvas, "front")) {
                setFrontPreview(dataUrl);
                setStep("side");
            }
        } else if (step === "side") {
            if (analyzeCanvas(canvas, "side")) {
                setSidePreview(dataUrl);
                stopCamera();
                setStep("result");
            }
        }
    };

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement("canvas");
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext("2d");
            if (!ctx) return;
            ctx.drawImage(img, 0, 0);
            const dataUrl = canvas.toDataURL("image/jpeg", 0.9);

            if (step === "front") {
                if (analyzeCanvas(canvas, "front")) {
                    setFrontPreview(dataUrl);
                    stopCamera();
                    setStep("side");
                }
            } else if (step === "side") {
                if (analyzeCanvas(canvas, "side")) {
                    setSidePreview(dataUrl);
                    stopCamera();
                    setStep("result");
                }
            }
        };
        img.src = URL.createObjectURL(file);
    };

    const resetScan = () => {
        stopCamera();
        if (timerRef.current) clearInterval(timerRef.current);
        setCountdown(null);
        setFrontPreview(null);
        setSidePreview(null);
        setFrontStats(null);
        setResult(null);
        setError(null);
        setStep("setup");
    };

    const buildOrderWhatsAppLink = () => {
        if (!result) return "#";
        const prodBn = result.product === "panjabi" ? "পাঞ্জাবি" : "এরাবিয়ান জুব্বা";
        const msg = encodeURIComponent(
            `আসসালামু আলাইকুম নুসরাত! সাইজ ফাইন্ডার থেকে আমার সঠিক মাপ পেয়েছি:\n` +
            `• পোশাক: ${prodBn}\n` +
            `• নির্বাচিত সাইজ: ${result.recommendedSize}\n` +
            `• উচ্চতা: ${feet}'${inches}" | বুক: ${result.rawChestInches}"\n` +
            `আমি এই সাইজটি অর্ডার করতে চাই।`
        );
        return `https://wa.me/${whatsappNumber}?text=${msg}`;
    };

    const helpWhatsAppLink = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
        "আসসালামু আলাইকুম নুসরাত! আমার পাঞ্জাবি/জুব্বার সঠিক সাইজ বুঝতে একটু সাহায্য লাগবে।"
    )}`;

    const fitLabels: Record<FitType, { bn: string; subBn: string; en: string }> = {
        Slim: { bn: "স্লিম ফিট", subBn: "শরীরের সাথে মানানসই", en: "Slim Fit" },
        Regular: { bn: "রেগুলার ফিট", subBn: "স্বাভাবিক আরামদায়ক", en: "Regular Fit" },
        Loose: { bn: "লুজ ফিট", subBn: "ঢিলেঢালা আরাম", en: "Loose Fit" },
    };

    return (
        <div className="mx-auto max-w-lg rounded-3xl border-2 border-[#D6C7B2] bg-[#FAF7F2] p-6 text-[#2C221E] shadow-xl">
            {/* Top Bar: Brand + Language & Voice Controls */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DACB] pb-4">
                <div>
                    <h2 className="text-xl font-bold text-[#2C221E]">
                        {lang === "bn" ? "নুসরাত সাইজ ফাইন্ডার" : "Nusrat Size Finder"}
                    </h2>
                    <p className="text-sm text-[#6E5D52]">
                        {lang === "bn"
                            ? "সহজেই আপনার সঠিক মাপ জেনে নিন"
                            : "Find your comfortable fit in 2 easy steps"}
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    {/* Voice Guide Toggle */}
                    <button
                        type="button"
                        onClick={() => setVoiceOn(!voiceOn)}
                        aria-label="Toggle Voice Guide"
                        className={`rounded-xl border px-3 py-2 text-sm font-semibold transition ${voiceOn
                                ? "border-[#9A6522] bg-[#9A6522]/15 text-[#7A4E16]"
                                : "border-[#D6C7B2] bg-white text-[#6E5D52]"
                            }`}
                    >
                        {voiceOn
                            ? lang === "bn"
                                ? "🔊 ভয়েস চালু"
                                : "🔊 Voice On"
                            : lang === "bn"
                                ? "🔇 ভয়েস বন্ধ"
                                : "🔇 Muted"}
                    </button>

                    {/* Language Toggle */}
                    <button
                        type="button"
                        onClick={() => setLang(lang === "bn" ? "en" : "bn")}
                        className="rounded-xl border border-[#2C221E] bg-[#2C221E] px-3.5 py-2 text-sm font-bold text-[#FAF7F2]"
                    >
                        {lang === "bn" ? "English" : "বাংলা"}
                    </button>
                </div>
            </div>

            {modelLoading && (
                <div className="py-12 text-center text-base font-medium text-[#5C4D44]">
                    {lang === "bn"
                        ? "অনুগ্রহ করে একটু অপেক্ষা করুন, মাপ নেওয়ার ব্যবস্থা চালু হচ্ছে..."
                        : "Please wait a moment, loading measurement guide..."}
                </div>
            )}

            {error && (
                <div className="mb-5 rounded-2xl border-2 border-red-300 bg-red-50 p-4 text-base font-medium leading-relaxed text-red-900">
                    {error}
                </div>
            )}

            {/* STEP 1: SIMPLE SETUP */}
            {!modelLoading && step === "setup" && (
                <div className="space-y-6">
                    {/* 1. Product Choice */}
                    <div>
                        <label className="mb-2 block text-base font-bold text-[#2C221E]">
                            {lang === "bn"
                                ? "১. আপনি কোন পোশাকটি নিতে চান?"
                                : "1. Which garment would you like?"}
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                            <button
                                type="button"
                                onClick={() => setProduct("panjabi")}
                                className={`rounded-2xl border-2 p-4 text-left transition ${product === "panjabi"
                                        ? "border-[#9A6522] bg-[#9A6522]/15 shadow-sm"
                                        : "border-[#DDD0BE] bg-white hover:border-[#B5A38C]"
                                    }`}
                            >
                                <div className="text-lg font-bold text-[#2C221E]">
                                    {lang === "bn" ? "পাঞ্জাবি" : "Panjabi"}
                                </div>
                                <div className="mt-0.5 text-sm text-[#6E5D52]">
                                    {lang === "bn" ? "সাইজ: S – XL" : "Sizes: S – XL"}
                                </div>
                            </button>

                            <button
                                type="button"
                                onClick={() => setProduct("jubba")}
                                className={`rounded-2xl border-2 p-4 text-left transition ${product === "jubba"
                                        ? "border-[#9A6522] bg-[#9A6522]/15 shadow-sm"
                                        : "border-[#DDD0BE] bg-white hover:border-[#B5A38C]"
                                    }`}
                            >
                                <div className="text-lg font-bold text-[#2C221E]">
                                    {lang === "bn" ? "এরাবিয়ান জুব্বা" : "Arabian Jubba"}
                                </div>
                                <div className="mt-0.5 text-sm text-[#6E5D52]">
                                    {lang === "bn" ? "সাইজ: ৫২ – ৫৬" : "Sizes: 52 – 56"}
                                </div>
                            </button>
                        </div>
                    </div>

                    {/* 2. Height Selection */}
                    <div>
                        <label className="mb-2 block text-base font-bold text-[#2C221E]">
                            {lang === "bn"
                                ? "২. আপনার উচ্চতা কত?"
                                : "2. What is your height?"}
                        </label>
                        <div className="grid grid-cols-2 gap-3">
                            <select
                                value={feet}
                                onChange={(e) => setFeet(Number(e.target.value))}
                                className="w-full rounded-2xl border-2 border-[#D6C7B2] bg-white px-4 py-3.5 text-lg font-bold text-[#2C221E] focus:border-[#9A6522] focus:outline-none"
                            >
                                {[4, 5, 6, 7].map((f) => (
                                    <option key={f} value={f}>
                                        {lang === "bn" ? `${toBnNumber(f)} ফুট` : `${f} Feet`}
                                    </option>
                                ))}
                            </select>

                            <select
                                value={inches}
                                onChange={(e) => setInches(Number(e.target.value))}
                                className="w-full rounded-2xl border-2 border-[#D6C7B2] bg-white px-4 py-3.5 text-lg font-bold text-[#2C221E] focus:border-[#9A6522] focus:outline-none"
                            >
                                {Array.from({ length: 12 }, (_, i) => i).map((inch) => (
                                    <option key={inch} value={inch}>
                                        {lang === "bn" ? `${toBnNumber(inch)} ইঞ্চি` : `${inch} Inches`}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* 3. Comfort / Fit Selection */}
                    <div>
                        <label className="mb-2 block text-base font-bold text-[#2C221E]">
                            {lang === "bn"
                                ? "৩. কেমন ফিটিং পছন্দ করেন?"
                                : "3. How comfortable should the fit be?"}
                        </label>
                        <div className="grid grid-cols-3 gap-2.5">
                            {(["Slim", "Regular", "Loose"] as FitType[]).map((option) => (
                                <button
                                    key={option}
                                    type="button"
                                    onClick={() => setFit(option)}
                                    className={`rounded-2xl border-2 px-2 py-3.5 text-center transition ${fit === option
                                            ? "border-[#9A6522] bg-[#9A6522]/15 text-[#2C221E]"
                                            : "border-[#DDD0BE] bg-white text-[#5C4D44]"
                                        }`}
                                >
                                    <div className="text-base font-bold">
                                        {lang === "bn" ? fitLabels[option].bn : fitLabels[option].en}
                                    </div>
                                    {lang === "bn" && (
                                        <div className="mt-0.5 text-xs text-[#6E5D52]">
                                            {fitLabels[option].subBn}
                                        </div>
                                    )}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Family-Helper Advice Box */}
                    <div className="rounded-2xl border border-[#D6C7B2] bg-white p-4 text-sm leading-relaxed text-[#4A3C35]">
                        <p className="font-bold text-[#2C221E]">
                            {lang === "bn"
                                ? "সহজ পরামর্শ (পরিবারের কারো সাহায্য নিন):"
                                : "Helpful Tip (Ask a family member to hold the phone):"}
                        </p>
                        <ul className="mt-1.5 list-disc space-y-1 pl-5">
                            <li>
                                {lang === "bn"
                                    ? "ঢিলেঢালা পাঞ্জাবির বদলে সাধারণ গেঞ্জি বা শার্ট পরে ছবি তুললে মাপ একদম নিখুঁত আসে।"
                                    : "Wear a regular t-shirt or shirt instead of a loose Panjabi for the best accuracy."}
                            </li>
                            <li>
                                {lang === "bn"
                                    ? "ক্যামেরা থেকে ৬-৭ হাত দূরে দাঁড়ান যেন মাথা থেকে পা পর্যন্ত পুরোটা দেখা যায়।"
                                    : "Stand 6–7 feet back so your head to feet fit inside the screen."}
                            </li>
                        </ul>
                    </div>

                    <button
                        type="button"
                        onClick={() => {
                            setStep("front");
                            startCamera();
                            speakInstruction(
                                "ধাপ ১। ক্যামেরার দিকে সোজা হয়ে তাকিয়ে দাঁড়ান, যেন মাথা থেকে পা পর্যন্ত দেখা যায়।",
                                "Step 1. Stand straight facing the camera so head to feet are visible."
                            );
                        }}
                        className="w-full rounded-2xl bg-[#9A6522] py-4 text-lg font-bold text-white shadow-md transition hover:bg-[#7F5219]"
                    >
                        {lang === "bn" ? "ছবি তুলে মাপ শুরু করুন →" : "Start Photo Measurement →"}
                    </button>
                </div>
            )}

            {/* STEP 2 & 3: FRONT & SIDE PHOTO CAPTURE */}
            {!modelLoading && (step === "front" || step === "side") && (
                <div className="space-y-4">
                    <div className="rounded-2xl border-2 border-[#9A6522]/40 bg-[#9A6522]/10 p-4">
                        <div className="text-sm font-bold uppercase tracking-wide text-[#7A4E16]">
                            {step === "front"
                                ? lang === "bn"
                                    ? "ধাপ ১ / ২ : সামনের ছবি"
                                    : "Step 1 of 2 : Front Photo"
                                : lang === "bn"
                                    ? "ধাপ ২ / ২ : পাশের ছবি"
                                    : "Step 2 of 2 : Side Photo"}
                        </div>
                        <p className="mt-1 text-base font-medium leading-snug text-[#2C221E]">
                            {step === "front"
                                ? lang === "bn"
                                    ? "ক্যামেরার দিকে সোজা হয়ে দাঁড়ান। হাত দুটি শরীর থেকে সামান্য ফাঁকা রাখুন।"
                                    : "Face the camera straight with arms slightly relaxed away from your body."
                                : lang === "bn"
                                    ? "এবার ডান বা বাম দিকে ঘুরে পাশ ফিরে সোজা হয়ে দাঁড়ান।"
                                    : "Now turn 90 degrees sideways and stand straight."}
                        </p>
                    </div>

                    {/* Camera Viewport */}
                    <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border-2 border-[#B5A38C] bg-[#2C221E]">
                        <video
                            ref={videoRef}
                            playsInline
                            muted
                            className={`h-full w-full object-cover ${cameraActive ? "block" : "hidden"
                                }`}
                        />

                        {!cameraActive && (
                            <div className="flex h-full flex-col items-center justify-center p-6 text-center text-base text-white">
                                <p className="mb-4">
                                    {lang === "bn" ? "ক্যামেরা বন্ধ আছে" : "Camera is currently off"}
                                </p>
                                <button
                                    type="button"
                                    onClick={() => startCamera()}
                                    className="rounded-xl bg-[#9A6522] px-5 py-3 text-base font-bold text-white"
                                >
                                    {lang === "bn" ? "ক্যামেরা চালু করুন" : "Turn On Camera"}
                                </button>
                            </div>
                        )}

                        {/* Countdown Overlay */}
                        {countdown !== null && (
                            <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                                <div className="flex h-28 w-28 items-center justify-center rounded-full bg-[#9A6522] text-6xl font-extrabold text-white shadow-2xl">
                                    {lang === "bn" ? toBnNumber(countdown) : countdown}
                                </div>
                            </div>
                        )}

                        {/* High-Visibility Head & Feet Alignment Lines */}
                        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-between p-4">
                            <div className="w-44 rounded-lg bg-black/60 px-2 py-1 text-center text-sm font-bold text-amber-300 border-b-2 border-dashed border-amber-300">
                                {lang === "bn" ? "↑ মাথার উপর এখানে" : "↑ HEAD TOP HERE"}
                            </div>
                            <div className="h-3/4 w-48 rounded-full border-2 border-dashed border-amber-300/60" />
                            <div className="w-44 rounded-lg bg-black/60 px-2 py-1 text-center text-sm font-bold text-amber-300 border-t-2 border-dashed border-amber-300">
                                {lang === "bn" ? "↓ পায়ের গোড়ালি এখানে" : "↓ FEET / HEELS HERE"}
                            </div>
                        </div>
                    </div>

                    {/* Large Action Buttons */}
                    {cameraActive && (
                        <div className="space-y-2.5">
                            <button
                                type="button"
                                onClick={handleCaptureFromVideo}
                                className="w-full rounded-2xl bg-[#9A6522] py-4 text-lg font-bold text-white shadow-md hover:bg-[#7F5219]"
                            >
                                {step === "front"
                                    ? lang === "bn"
                                        ? "📸 সামনের ছবি তুলুন"
                                        : "📸 Capture Front Photo"
                                    : lang === "bn"
                                        ? "📸 পাশের ছবি তুলুন"
                                        : "📸 Capture Side Photo"}
                            </button>

                            <div className="grid grid-cols-2 gap-2.5">
                                <button
                                    type="button"
                                    onClick={startCountdownCapture}
                                    className="rounded-xl border-2 border-[#9A6522] bg-white py-3 text-sm font-bold text-[#7A4E16]"
                                >
                                    {lang === "bn" ? "⏱️ ৫ সেকেন্ড টাইমার" : "⏱️ 5s Self-Timer"}
                                </button>
                                <button
                                    type="button"
                                    onClick={toggleCamera}
                                    className="rounded-xl border-2 border-[#D6C7B2] bg-white py-3 text-sm font-bold text-[#2C221E]"
                                >
                                    {lang === "bn" ? "🔄 ক্যামেরা ঘোরান" : "🔄 Flip Camera"}
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Gallery Upload Option */}
                    <label className="block cursor-pointer rounded-2xl border-2 border-dashed border-[#B5A38C] bg-white py-3.5 text-center text-base font-semibold text-[#4A3C35] hover:border-[#9A6522]">
                        {lang === "bn"
                            ? "অথবা ফোনের গ্যালারি থেকে ছবি দিন"
                            : "Or choose photo from phone gallery"}
                        <input
                            type="file"
                            accept="image/*"
                            onChange={handleFileUpload}
                            className="hidden"
                        />
                    </label>
                </div>
            )}

            {/* STEP 4: CLEAR, HIGH-CONTRAST RESULT */}
            {!modelLoading && step === "result" && result && (
                <div className="space-y-5">
                    <div className="rounded-3xl border-2 border-[#9A6522] bg-white p-6 text-center shadow-sm">
                        <p className="text-base font-bold text-[#7A4E16]">
                            {result.product === "panjabi"
                                ? lang === "bn"
                                    ? "আপনার পাঞ্জাবির সঠিক সাইজ"
                                    : "Your Recommended Panjabi Size"
                                : lang === "bn"
                                    ? "আপনার এরাবিয়ান জুব্বার সঠিক সাইজ"
                                    : "Your Recommended Jubba Size"}
                        </p>
                        <div className="my-2 text-6xl font-extrabold tracking-tight text-[#2C221E]">
                            {result.recommendedSize}
                        </div>
                        <p className="text-base text-[#5C4D44]">
                            {lang === "bn"
                                ? `আপনার বুকের মাপ: ${toBnNumber(result.rawChestInches)} ইঞ্চি`
                                : `Your Body Chest: ${result.rawChestInches}"`}
                        </p>
                    </div>

                    {/* Simple Bengali Spec Boxes */}
                    <div className="rounded-2xl border border-[#D6C7B2] bg-white p-4">
                        <p className="mb-3 text-sm font-bold text-[#6E5D52]">
                            {lang === "bn"
                                ? "পোশাকের বিস্তারিত মাপ (ইঞ্চিতে):"
                                : "Garment Measurements (Inches):"}
                        </p>
                        <div className="grid grid-cols-4 gap-2 text-center">
                            <div className="rounded-xl bg-[#FAF7F2] p-2.5">
                                <div className="text-xs font-semibold text-[#6E5D52]">
                                    {lang === "bn" ? "লম্বা" : "Length"}
                                </div>
                                <div className="mt-1 text-lg font-extrabold text-[#2C221E]">
                                    {lang === "bn" ? toBnNumber(result.specs.length) : result.specs.length}
                                </div>
                            </div>
                            <div className="rounded-xl bg-[#FAF7F2] p-2.5">
                                <div className="text-xs font-semibold text-[#6E5D52]">
                                    {lang === "bn" ? "বুক" : "Chest"}
                                </div>
                                <div className="mt-1 text-lg font-extrabold text-[#2C221E]">
                                    {lang === "bn" ? toBnNumber(result.specs.chest) : result.specs.chest}
                                </div>
                            </div>
                            <div className="rounded-xl bg-[#FAF7F2] p-2.5">
                                <div className="text-xs font-semibold text-[#6E5D52]">
                                    {lang === "bn" ? "হাতা" : "Sleeve"}
                                </div>
                                <div className="mt-1 text-lg font-extrabold text-[#2C221E]">
                                    {lang === "bn" ? toBnNumber(result.specs.sleeve) : result.specs.sleeve}
                                </div>
                            </div>
                            <div className="rounded-xl bg-[#FAF7F2] p-2.5">
                                <div className="text-xs font-semibold text-[#6E5D52]">
                                    {lang === "bn" ? result.specs.extraLabelBn : result.specs.extraLabelEn}
                                </div>
                                <div className="mt-1 text-lg font-extrabold text-[#2C221E]">
                                    {lang === "bn"
                                        ? toBnNumber(result.specs.extraValue)
                                        : result.specs.extraValue}
                                </div>
                            </div>
                        </div>
                    </div>

                    {(result.heightNoteBn || result.heightNoteEn) && (
                        <div className="rounded-2xl border border-amber-400 bg-amber-50 p-3.5 text-sm font-medium text-amber-950">
                            {lang === "bn" ? result.heightNoteBn : result.heightNoteEn}
                        </div>
                    )}

                    {frontPreview && sidePreview && (
                        <div className="grid grid-cols-2 gap-3">
                            <img
                                src={frontPreview}
                                alt="Front scan"
                                className="h-28 w-full rounded-xl border border-[#D6C7B2] object-cover"
                            />
                            <img
                                src={sidePreview}
                                alt="Side scan"
                                className="h-28 w-full rounded-xl border border-[#D6C7B2] object-cover"
                            />
                        </div>
                    )}

                    <div className="space-y-3">
                        <a
                            href={buildOrderWhatsAppLink()}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block w-full rounded-2xl bg-[#1E7E34] py-4 text-center text-lg font-bold text-white shadow-md transition hover:bg-[#186429]"
                        >
                            {lang === "bn"
                                ? `হোয়াটসঅ্যাপে (${result.recommendedSize}) অর্ডার করুন`
                                : `Order Size ${result.recommendedSize} on WhatsApp`}
                        </a>

                        <button
                            type="button"
                            onClick={resetScan}
                            className="w-full rounded-2xl border-2 border-[#D6C7B2] bg-white py-3.5 text-base font-bold text-[#4A3C35] hover:bg-[#F2ECE1]"
                        >
                            {lang === "bn" ? "আবার নতুন করে মাপ নিন" : "Measure Again"}
                        </button>
                    </div>
                </div>
            )}

            {/* Permanent Elder Support Footer */}
            <div className="mt-6 border-t border-[#E5DACB] pt-4 text-center">
                <a
                    href={helpWhatsAppLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block text-sm font-bold text-[#7A4E16] underline underline-offset-4"
                >
                    {lang === "bn"
                        ? "মাপ নিতে অসুবিধা হচ্ছে? সরাসরি হোয়াটসঅ্যাপে আমাদের জিজ্ঞাসা করুন"
                        : "Need help measuring? Ask our team directly on WhatsApp"}
                </a>
            </div>
        </div>
    );
}