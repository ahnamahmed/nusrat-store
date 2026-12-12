"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";
import { MobileBottomBar } from "@/components/MobileBottomBar";
import { MetaPixelScript } from "@/components/MetaPixelScript";

const EXCLUDED_PREFIXES = [
    "/embroidery-collection",
    "/embroidery-collection-03",
    "/embroidery-collection-05",
    "/arabian-jubba-collection-01",
    "/exclusive",
    "/studio",
];

export function SiteShell({ children }: { children: React.ReactNode }) {
    const pathname = usePathname() || "";
    const isExcluded = EXCLUDED_PREFIXES.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );

    if (isExcluded) {
        return <>{children}</>;
    }

    return (
        <>
            <MetaPixelScript />
            <Navbar />
            <CartDrawer />
            <div className="pb-28 md:pb-0">
                {children}
                <Footer />
            </div>
            <MobileBottomBar />
        </>
    );
}
