"use client";

import { type KeyboardEvent, type MouseEvent, useRef } from "react";
import { useTexts } from "@/i18n/LocaleProvider";

// A <details> works with no script (the list opens by itself). The script only closes
// it: on the choice of a link, and on Escape, which gives the focus back to the button.
export function SiteMenu({ children }: { children: React.ReactNode }) {
  const details = useRef<HTMLDetailsElement>(null);

  const { menu } = useTexts();

  const close = () => {
    if (details.current) details.current.open = false;
  };

  const onClick = (event: MouseEvent) => {
    if ((event.target as Element).closest("a")) close();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || !details.current?.open) return;
    close();
    details.current.querySelector("summary")?.focus();
  };

  return (
    <details
      ref={details}
      className="site-menu"
      onClick={onClick}
      onKeyDown={onKeyDown}
    >
      <summary>
        <span className="visually-hidden">{menu.button}</span>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="26" height="26">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </summary>
      {children}
    </details>
  );
}
