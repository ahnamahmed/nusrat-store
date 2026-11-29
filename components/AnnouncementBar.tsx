"use client";

import React from "react";

const ANNOUNCEMENTS = [
    "যেকোনো ২টি জুব্বার অর্ডারে সারাদেশে ফ্রি ডেলিভারি!",
    "পার্সেল হাতে পেয়ে খুলে চেক করে পেমেন্ট করুন",
    "প্রতিটি জুব্বার সাথে থাকছে প্রিমিয়াম সিগনেচার গিফট বক্স",
];

function MarqueeTrack({ ariaHidden = false }: { ariaHidden?: boolean }) {
    return (
        <div
            aria-hidden={ariaHidden}
            className="flex shrink-0 items-center gap-6 pr-6 whitespace-nowrap"
        >
            {ANNOUNCEMENTS.map((text, idx) => (
                <React.Fragment key={idx}>
                    <span className="font-bengali text-xs font-medium tracking-normal text-[#D4AF37] sm:text-sm">
                        {text}
                    </span>
                    <span className="text-xs text-[#D4AF37]" aria-hidden="true">
                        •
                    </span>
                </React.Fragment>
            ))}
        </div>
    );
}

export function AnnouncementBar() {
    return (
        <div className="w-full overflow-hidden bg-[#111111] h-9 flex items-center select-none">
            <style>{`
                @keyframes jubba-marquee {
                    0% {
                        transform: translateX(0%);
                    }
                    100% {
                        transform: translateX(-50%);
                    }
                }
                .jubba-marquee-track {
                    animation: jubba-marquee 28s linear infinite;
                }
                .jubba-marquee-wrapper:hover .jubba-marquee-track {
                    animation-play-state: paused;
                }
            `}</style>
            <div className="jubba-marquee-wrapper w-full overflow-hidden">
                <div className="jubba-marquee-track flex w-max items-center">
                    <MarqueeTrack />
                    <MarqueeTrack ariaHidden />
                </div>
            </div>
        </div>
    );
}
