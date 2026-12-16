"use client";

import Link from "next/link";
import { ArrowLeft, Bell, BookOpen, CheckSquare, ChevronDown, HelpCircle, Menu, Sparkles } from "lucide-react";
import { useState } from "react";

type Props = {
    title?: string;
    showBack?: boolean;
    onBack?: () => void;
};

export function TopBar({ title = "Exams", showBack, onBack }: Props) {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    return (
        <header className="relative flex items-center justify-between border-b border-border bg-card px-4 py-2.5 lg:px-6">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                {showBack ? (
                    <button
                        type="button"
                        onClick={onBack}
                        aria-label="Go back"
                        className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-muted"
                    >
                        <ArrowLeft className="h-4 w-4 text-foreground" />
                    </button>
                ) : (
                    <div className="h-7 w-7" />
                )}
                <span className="hidden font-medium text-foreground lg:inline">{title}</span>
                <span className="font-semibold text-foreground lg:hidden">VedaAI</span>
            </div>

            <div className="flex items-center gap-1.5">
                <button
                    type="button"
                    aria-label="Help"
                    className="hidden h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted lg:flex"
                >
                    <HelpCircle className="h-4 w-4" />
                </button>
                <button
                    type="button"
                    aria-label="Notifications"
                    className="relative flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
                >
                    <Bell className="h-4 w-4" />
                    <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-destructive" />
                </button>
                <button
                    type="button"
                    aria-label="AI Toolkit"
                    className="hidden h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted lg:flex"
                >
                    <Sparkles className="h-4 w-4" />
                </button>
                <button
                    type="button"
                    className="hidden items-center gap-2 rounded-full py-1 pl-1 pr-2 hover:bg-muted lg:flex"
                >
                    <span className="h-7 w-7 overflow-hidden rounded-full bg-muted text-center text-xs leading-7">
                        👤
                    </span>
                    <span className="text-sm font-medium text-foreground">Madhur Rastogi</span>
                    <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
                <button
                    type="button"
                    aria-label="Account"
                    className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-muted text-xs lg:hidden"
                >
                    👤
                </button>
                <button
                    type="button"
                    aria-label="Open menu"
                    onClick={() => setMobileMenuOpen((v) => !v)}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted lg:hidden"
                >
                    <Menu className="h-4 w-4" />
                </button>
            </div>
            {mobileMenuOpen && (
                <div className="absolute right-4 top-full z-40 mt-1 flex w-44 flex-col rounded-xl border border-border bg-card p-1.5 shadow-lg lg:hidden">
                    <Link
                        href="/"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground hover:bg-muted"
                    >
                        <CheckSquare className="h-4 w-4" />
                        Exams
                    </Link>
                    <Link
                        href="/library"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground hover:bg-muted"
                    >
                        <BookOpen className="h-4 w-4" />
                        My Library
                    </Link>
                </div>
            )}
        </header>
    );
}
