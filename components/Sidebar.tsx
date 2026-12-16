"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    Clock,
    FileText,
    LayoutGrid,
    MonitorPlay,
    Settings,
    Sparkles,
    CheckSquare,
    ChevronLeft,
    ChevronRight,
    BookOpen,
} from "lucide-react";

const NAV_ITEMS = [
    { label: "Home", icon: LayoutGrid, href: "/" },
    { label: "My Classroom", icon: MonitorPlay, href: "#" },
    { label: "Assignments", icon: FileText, href: "#" },
    { label: "Exams", icon: CheckSquare, href: "/" },
    { label: "My Library", icon: BookOpen, href: "/library" },
];

type SidebarProps = {
    isCollapsed: boolean;
    onToggle: () => void;
};

export function Sidebar({ isCollapsed, onToggle }: SidebarProps) {
    const pathname = usePathname();

    return (
        <aside className={`hidden shrink-0 flex-col border-r border-border bg-card transition-all duration-300 lg:flex ${isCollapsed ? "w-[68px] px-2 py-4" : "w-[220px] px-3 py-4"}`}>
            <div className={`mb-6 flex items-center justify-between px-1 ${isCollapsed ? "justify-center" : ""}`}>
                <div className={`flex items-center gap-2 ${isCollapsed ? "hidden" : "flex"}`}>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-foreground text-sm font-bold text-background">
                        V
                    </span>
                    <span className="text-sm font-semibold text-foreground">VedaAI</span>
                </div>
                <button
                    onClick={onToggle}
                    className="flex h-6 w-6 items-center justify-center rounded-md hover:bg-muted"
                >
                    {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
                </button>
            </div>

            <button
                type="button"
                title="AI Teacher's Toolkit"
                className={`mb-5 flex shrink-0 items-center justify-center gap-2 rounded-full bg-foreground font-semibold text-background ring-2 ring-orange-500 transition-all hover:bg-foreground/90 ${isCollapsed ? "h-9 w-9 p-0 mx-auto" : "px-3 py-2 text-xs"}`}
            >
                <Sparkles className="h-3.5 w-3.5 text-accent" />
                {!isCollapsed && <span>AI Teacher&apos;s Toolkit</span>}
            </button>

            <nav className="flex flex-1 flex-col gap-1">
                {NAV_ITEMS.map(({ label, icon: Icon, href }) => {
                    const active =
                        href !== "#" &&
                        (label === "Exams" ? pathname === "/" : pathname === href);

                    if (href === "#") {
                        return (
                            <span
                                key={label}
                                title={isCollapsed ? label : undefined}
                                className={`flex cursor-default items-center rounded-lg text-muted-foreground/70 ${isCollapsed ? "justify-center h-10 w-10 mx-auto" : "gap-2.5 px-3 py-2 text-sm"}`}
                            >
                                <Icon className="h-4 w-4" />
                                {!isCollapsed && <span>{label}</span>}
                            </span>
                        );
                    }

                    return (
                        <Link
                            key={label}
                            href={href}
                            title={isCollapsed ? label : undefined}
                            className={`flex items-center rounded-lg transition-colors ${
                                active
                                    ? "bg-muted font-medium text-foreground"
                                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                            } ${isCollapsed ? "justify-center h-10 w-10 mx-auto" : "gap-2.5 px-3 py-2 text-sm"}`}
                        >
                            <Icon className="h-4 w-4" />
                            {!isCollapsed && <span>{label}</span>}
                        </Link>
                    );
                })}
            </nav>

            <a
                href="#"
                title={isCollapsed ? "Settings" : undefined}
                className={`mb-3 flex items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground ${isCollapsed ? "justify-center h-10 w-10 mx-auto" : "gap-2.5 px-3 py-2 text-sm"}`}
            >
                <Settings className="h-4 w-4" />
                {!isCollapsed && <span>Settings</span>}
            </a>

            <div className={`flex items-center rounded-xl border border-border ${isCollapsed ? "justify-center mx-auto border-none p-0" : "gap-2.5 px-3 py-2.5"}`}>
                <span 
                    className={`flex shrink-0 items-center justify-center rounded-md bg-success/15 text-sm ${isCollapsed ? "h-10 w-10" : "h-8 w-8"}`} 
                    title={isCollapsed ? "Delhi Public School, Bokaro Steel City" : undefined}
                >
                    🏫
                </span>
                {!isCollapsed && (
                    <span className="min-w-0">
                        <span className="block truncate text-xs font-semibold text-foreground">
                            Delhi Public School
                        </span>
                        <span className="block truncate text-[0.7rem] text-muted-foreground">
                            Bokaro Steel City
                        </span>
                    </span>
                )}
            </div>
        </aside>
    );
}