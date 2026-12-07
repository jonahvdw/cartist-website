"use client";

import { KnopButton } from "@/components/ui/basis";
import { openCookieInstellingen } from "@/lib/toestemming";

/** Opent het venster met de cookie-instellingen (footer: als tekstlink; cookiebeleid: als Cartist-knop) */
export function CookieInstellingenKnop({ alsLink = false, className }: { alsLink?: boolean; className?: string }) {
  if (alsLink)
    return (
      <button type="button" onClick={openCookieInstellingen} className={className}>
        Cookie-instellingen
      </button>
    );
  return (
    <KnopButton type="button" onClick={openCookieInstellingen} className={className}>
      Cookie-instellingen wijzigen
    </KnopButton>
  );
}
