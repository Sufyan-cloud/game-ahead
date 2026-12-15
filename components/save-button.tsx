"use client";

import { useMyList } from "@/lib/my-list";
import type { When } from "@/lib/when";

export function HeartIcon({ filled = false, className = "size-5" }: { filled?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
      <path d="M12 20.2 4.2 12.6a5 5 0 0 1 7.1-7.1l.7.7.7-.7a5 5 0 0 1 7.1 7.1z" />
    </svg>
  );
}

type Props = { id: string; title: string; when: When; today: string; look?: "icon" | "button" };

export function SaveButton({ id, title, when, today, look = "icon" }: Props) {
  const saved = useMyList((list) => id in list.games);
  const { save, remove } = useMyList.getState();
  const toggle = () => (saved ? remove(id) : save(id, { title, when, savedOn: today }));

  if (look === "button") {
    return (
      <button type="button" onClick={toggle} aria-pressed={saved} className="button-main">
        <HeartIcon filled={saved} /> {saved ? "On my list" : "Add to my list"}
      </button>
    );
  }
  return <Heart saved={saved} title={title} onClick={toggle} />;
}

export function Heart({ saved, title, onClick }: { saved: boolean; title: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={saved} aria-label={`Keep ${title} on my list`} className="heart">
      <HeartIcon filled={saved} />
    </button>
  );
}
