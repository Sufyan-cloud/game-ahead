"use client";

import { usePathname } from "next/navigation";
import { useMyList } from "@/lib/my-list";
import { HeartIcon } from "./save-button";
import { SoonLink } from "./soon-link";

export function Logo({ className = "h-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 28" aria-hidden="true" className={className}>
      <circle cx="25" cy="14" r="9" fill="var(--color-sun)" />
      <path d="M0 28 11 10l7 9 6-7 16 16z" fill="currentColor" />
    </svg>
  );
}

export function SiteHeader() {
  const path = usePathname();
  const saved = useMyList((list) => Object.keys(list.games).length);
  const link = (href: string, label: React.ReactNode) => (
    <SoonLink href={href} aria-current={path === href ? "page" : undefined} className="nav-link">{label}</SoonLink>
  );
  return (
    <header className="absolute inset-x-0 top-0 z-40">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
        <SoonLink href="/" className="mr-auto flex min-h-11 items-center gap-2.5 text-lg font-extrabold tracking-tight" style={{ fontStretch: "112%" }}>
          <Logo /> <span className="max-[26rem]:sr-only">Game Ahead</span>
        </SoonLink>
        <nav aria-label="Main" className="flex items-center gap-1">
          {link("/whats-new/", "What’s new")}
          {link("/my-list/", <><HeartIcon filled={saved > 0} className="size-4.5" /> My list{saved > 0 && <small className="tabular-nums">{saved}</small>}</>)}
        </nav>
      </div>
    </header>
  );
}
