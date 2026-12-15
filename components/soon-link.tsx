"use client";

import Link from "next/link";
import { useState } from "react";

/**
 * A link that loads its page ahead of time when someone is about to use it. With hundreds of games
 * on screen, loading every page as it scrolls by would waste people's data.
 */
export function SoonLink({ href, children, ...rest }: { href: string; children: React.ReactNode } & Omit<React.ComponentProps<typeof Link>, "href" | "prefetch">) {
  const [likely, setLikely] = useState(false);
  const soon = () => setLikely(true);
  return (
    <Link href={href} prefetch={likely ? null : false} onPointerEnter={soon} onFocus={soon} {...rest}>
      {children}
    </Link>
  );
}
