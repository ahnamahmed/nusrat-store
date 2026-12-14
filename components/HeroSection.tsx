"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";

export function HeroSection() {
    const [shouldLoadVideo, setShouldLoadVideo] = useState(false);
    const [isVideoReady, setIsVideoReady] = useState(false);

    useEffect(() => {
        // Delay video download until after initial page paint & critical assets load
        const timer = setTimeout(() => {
            setShouldLoadVideo(true);
        }, 1200);

        return () => clearTimeout(timer);
    }, []);

    return (
        <section className="sticky top-0 z-0 flex h-[90vh] min-[810px]:h-screen w-full flex-col items-center justify-center overflow-hidden bg-[#121212]">
            {/* 1. Instant Optimized Poster Image (Loads First with Priority) */}
            <Image
                src="/videos/hero-poster.webp"
                alt="Nusrat Panjabi — Fashion That Stands the Test of Time"
                fill
                priority
                sizes="100vw"
                quality={80}
                className="object-cover"
            />

            {/* 2. Deferred Background Video (Fades in smoothly after initial paint) */}
            {shouldLoadVideo && (
                <video
                    autoPlay
                    loop
                    muted
                    playsInline
                    preload="metadata"
                    onLoadedData={() => setIsVideoReady(true)}
                    className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${isVideoReady ? "opacity-100" : "opacity-0"
                        }`}
                >
                    <source src="/videos/hero-video.mp4" type="video/mp4" />
                </video>
            )}

            {/* Dark Bottom Gradient so White & Gold Text Pops */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-black/20" />

            {/* Top Gradient Overlay */}
            <div
                className="pointer-events-none absolute top-0 left-0 right-0 z-10 h-[174px]"
                style={{ background: "linear-gradient(rgba(0,0,0,0.4) 0%, rgba(0,0,0,0) 100%)" }}
            />

            {/* Bottom Gradient Overlay */}
            <div
                className="pointer-events-none absolute bottom-0 left-0 right-0 z-10 h-[348px]"
                style={{ background: "linear-gradient(rgba(0,0,0,0) 0%, rgba(0,0,0,0.5) 100%)" }}
            />

            {/* Dark Tint & Film Noise */}
            <div className="pointer-events-none absolute inset-0 z-10 bg-[#121212]/15" />
            <div className="bg-noise pointer-events-none absolute inset-0 z-10 opacity-10" />

            {/* Bottom Content Row */}
            <div className="absolute bottom-5 left-5 right-5 min-[810px]:bottom-20 min-[810px]:left-6 min-[810px]:right-6 min-[1200px]:left-10 min-[1200px]:right-10 z-20 mx-auto flex max-w-[1120px] flex-col min-[810px]:flex-row items-end justify-between gap-6">
                {/* Left Title Stack */}
                <div className="flex w-full min-[810px]:flex-1 flex-col items-start gap-2.5">
                    <p className="text-[12px] font-medium uppercase tracking-[0.2em] leading-[18px] text-gold">
                        EST..2020
                    </p>
                    <div className="flex flex-col">
                        <h1 className="font-serif-sc text-[40px] min-[810px]:text-[56px] font-medium uppercase leading-none text-white">
                            Fashion That Stands
                        </h1>
                        <h1 className="font-serif-sc text-[40px] min-[810px]:text-[56px] font-medium uppercase leading-none text-white">
                            the Test of Time
                        </h1>
                    </div>
                </div>

                {/* Right Description + CTA */}
                <div className="flex w-full min-[810px]:w-[32%] min-[810px]:max-w-[500px] flex-col items-start gap-6">
                    <p className="text-[16px] font-light tracking-[-0.03em] leading-[1.5] text-white">
                        We bring fashion that transcends time, a blend of classic aesthetics with modern materials.
                    </p>

                    <Link
                        href="/shop/all"
                        className="group relative flex w-full items-center justify-between border border-gold bg-gold px-7 py-3.5 text-xs font-semibold tracking-[0.18em] text-[#121212] uppercase transition-all duration-300 hover:bg-gold-hover hover:text-white"
                    >
                        <span>SHOP NOW</span>
                        <div className="relative flex h-[18px] w-[18px] items-center justify-end overflow-hidden transition-all">
                            <svg
                                viewBox="0 0 256 256"
                                className="h-[18px] w-[18px] shrink-0 fill-current transition-transform duration-300 group-hover:translate-x-1"
                            >
                                <path d="M220.24,132.24l-72,72a6,6,0,0,1-8.48-8.48L201.51,134H40a6,6,0,0,1,0-12H201.51L139.76,60.24a6,6,0,0,1,8.48-8.48l72,72A6,6,0,0,1,220.24,132.24Z" />
                            </svg>
                        </div>
                    </Link>
                </div>
            </div>
        </section>
    );
}