const JUBBA_HEIGHT_BY_LENGTH: Record<string, string> = {
    "52": "৫'৩\"–৫'৫\"",
    "54": "৫'৬\"–৫'৭\"",
    "56": "৫'৮\"–৫'১০\"",
    "58": "৫'১১\"+",
};

const JUBBA_CHEST_BY_FIT: Record<string, string> = {
    S: "৪০–৪২ ইঞ্চি",
    M: "৪২–৪৪ ইঞ্চি",
    L: "৪৪–৪৬ ইঞ্চি",
    XL: "৪৬–৪৮ ইঞ্চি",
};

const PANJABI_HEIGHT_BY_SIZE: Record<number, string> = {
    40: "৫'৪\"–৫'৫\"",
    42: "৫'৬\"–৫'৭\"",
    44: "৫'৮\"–৫'৯\"",
    46: "৫'১০\"–৫'১১\"",
    48: "৬'০\"+",
};

export function getSizeHelperText(size: string | number): string | null {
    const label = String(size).trim();
    if (!label) return null;

    const jubbaMatch = label.match(/^(52|54|56|58)(?:\s*[-–]\s*(S|M|L|XL))?$/i);
    if (jubbaMatch) {
        const length = jubbaMatch[1];
        const fit = jubbaMatch[2]?.toUpperCase();
        const height = JUBBA_HEIGHT_BY_LENGTH[length] || "";
        const chest = fit ? JUBBA_CHEST_BY_FIT[fit] : "৪২–৪৬ ইঞ্চি (আমিরাতি ফিট)";
        return `সাইজ ${label}: উচ্চতা ${height} | বডি ${chest} | লম্বা ${length} ইঞ্চি`;
    }

    const numericSize = Number(label);
    if (!Number.isNaN(numericSize) && numericSize >= 38 && numericSize <= 50) {
        const height = PANJABI_HEIGHT_BY_SIZE[numericSize];
        const heightPart = height ? `উচ্চতা ${height} | ` : "";
        return `সাইজ ${label}: ${heightPart}বডি ${numericSize}–${numericSize + 2} ইঞ্চি | ঝুল ${numericSize} ইঞ্চি`;
    }

    return null;
}
