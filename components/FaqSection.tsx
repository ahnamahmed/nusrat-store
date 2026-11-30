"use client";

import { useState } from "react";

const FAQS = [
    {
        question: "অর্ডার করতে কি কোনো অগ্রিম টাকা (Advance) দিতে হবে?",
        answer:
            "না, এক টাকাও অগ্রিম লাগবে না। আমরা সারা দেশে সম্পূর্ণ ক্যাশ অন ডেলিভারিতে (COD) অর্ডার নিই। পার্সেল হাতে পেয়ে ডেলিভারি ম্যানের সামনে প্যাকেট খুলে কাপড়, সেলাই ও সাইজ চেক করে তারপর মূল্য পরিশোধ করতে পারবেন।",
    },
    {
        question: "ডেলিভারি পেতে কত দিন সময় লাগে এবং ডেলিভারি চার্জ কত?",
        answer:
            "ঢাকার ভেতরে ১–২ কার্যদিবসে ডেলিভারি পৌঁছে যায় (চার্জ ৮০ টাকা) এবং ঢাকার বাইরে ২–৩ কার্যদিবসে হোম ডেলিভারি হয় (চার্জ ১১০ টাকা)। এছাড়া ৩,৯৯৯+ টাকার (বা যেকোনো ২টি জুব্বার) অর্ডারে সারাদেশে ডেলিভারি চার্জ সম্পূর্ণ ফ্রি!",
    },
    {
        question: "কাপড়ের মান কেমন এবং পরার পর কি ভাঁজ (Wrinkle) পড়ে?",
        answer:
            "আমাদের প্রতিটি জুব্বা ও পাঞ্জাবি প্রিমিয়াম সফট ও ব্রিদেবল (Breathable) ফেব্রিকে তৈরি, যা গরমেও অত্যন্ত আরামদায়ক। এতে রিঙ্কেল-রেজিস্ট্যান্ট ফিনিশিং থাকায় সারাদিন পরার পরও সহজে ভাঁজ পড়ে না এবং নতুনের মতো পরিপাটি থাকে।",
    },
    {
        question: "সাইজ ছোট বা বড় হলে কি এক্সচেঞ্জ (Exchange) করা যাবে?",
        answer:
            "হ্যাঁ, ডেলিভারি পাওয়ার ৪৮ ঘণ্টার মধ্যে সহজেই সাইজ এক্সচেঞ্জ করতে পারবেন। পণ্যটি অব্যবহৃত, না ধোয়া এবং সিগনেচার গিফট বক্স ও ট্যাগ অক্ষত অবস্থায় থাকলে আমাদের হেল্পলাইনে কল বা WhatsApp করলেই এক্সচেঞ্জের ব্যবস্থা করে দেওয়া হবে।",
    },
];

export function FaqSection() {
    const [openIndex, setOpenIndex] = useState<number | null>(0);

    return (
        <section className="relative z-10 w-full bg-white px-5 py-16 sm:py-24 min-[810px]:px-6 min-[1200px]:px-10">
            <div className="mx-auto flex max-w-[1120px] flex-col items-center gap-10 sm:gap-12">
                <div className="text-center">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#C59B27]">
                        Common Questions
                    </p>
                    <h2 className="font-serif-sc mt-2 text-center text-[30px] font-semibold uppercase leading-[1.04] text-[#121212] min-[810px]:text-[40px]">
                        FAQ
                    </h2>
                </div>

                <div className="flex w-full max-w-[800px] flex-col gap-5 font-bengali">
                    {FAQS.map((faq, idx) => {
                        const isOpen = openIndex === idx;
                        return (
                            <div key={faq.question} className="flex flex-col gap-5">
                                <div
                                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                                    className="flex w-full cursor-pointer flex-col"
                                >
                                    <div className="flex w-full items-center justify-between gap-4">
                                        <h4 className="flex-1 text-left text-[15px] font-semibold leading-[1.45] text-[#121212] sm:text-[17px]">
                                            {faq.question}
                                        </h4>

                                        <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full">
                                            <span className="absolute h-[2px] w-4 rounded-full bg-[#121212]" />
                                            <span
                                                className={`absolute h-4 w-[2px] rounded-full bg-[#121212] transition-transform duration-300 ${isOpen ? "rotate-90 opacity-0" : "rotate-0 opacity-100"
                                                    }`}
                                            />
                                        </div>
                                    </div>

                                    <div
                                        className={`grid transition-all duration-300 ease-in-out ${isOpen
                                            ? "grid-rows-[1fr] pt-2.5 opacity-100"
                                            : "grid-rows-[0fr] opacity-0"
                                            }`}
                                    >
                                        <div className="overflow-hidden">
                                            <p className="text-[14px] font-normal leading-[1.65] text-[#4b4b4b] sm:text-[15px]">
                                                {faq.answer}
                                            </p>
                                        </div>
                                    </div>
                                </div>

                                {idx < FAQS.length - 1 && (
                                    <div className="h-[1px] w-full bg-[#ededed]" />
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}