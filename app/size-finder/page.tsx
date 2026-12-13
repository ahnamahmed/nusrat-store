import BodyMeasurementTool from "@/components/BodyMeasurementTool";

export const metadata = {
    title: "AI Size Finder | Nusrat Panjabi & Arabian Jubba",
    description: "Find your exact Panjabi or Arabian Jubba size in 20 seconds.",
};

export default function SizeFinderPage() {
    return (
        <main className="min-h-screen bg-[#F5EFE6] px-4 pt-28 pb-12 md:pt-32">
            <BodyMeasurementTool whatsappNumber="8801869493334" />
        </main>
    );
}