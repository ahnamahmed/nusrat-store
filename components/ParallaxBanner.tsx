import Link from "next/link";

export function ParallaxBanner() {
    return (
        <section className="relative z-10 flex h-[75vh] w-full items-end justify-center pb-12 [clip-path:inset(0)] md:h-screen md:items-center md:pb-0">
            {/* Fixed Background Layer (Revealed through this section as you scroll) */}
            <div className="pointer-events-none fixed inset-0 -z-10">
                <img
                    src="/videos/hero-poster.webp"
                    alt="Embrace independence"
                    className="h-full w-full object-cover object-[42%_20%] md:object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent md:bg-[#121212]/25" />
                <div className="bg-noise absolute inset-0 opacity-10" />
            </div>

            {/* Scrolling Content */}
            <div className="relative z-10 flex flex-col items-center gap-6 px-5 text-center md:gap-10">
                <h2
                    className="font-serif-sc text-[28px] min-[810px]:text-[40px] font-semibold uppercase leading-[1.04] text-white"
                    style={{ textShadow: "0 1px 10px rgba(0,0,0,0.25)" }}
                >
                    Embrace independence
                    <br />
                    and redefine
                    <br />
                    your fashion
                </h2>

                <Link
                    href="/our-story"
                    className="border border-white px-6 py-2.5 text-[16px] font-light tracking-[-0.03em] text-white transition-colors hover:bg-white hover:text-[#121212]"
                >
                    OUR STORY
                </Link>
            </div>
        </section>
    );
}