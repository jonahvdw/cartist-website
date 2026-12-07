import type { Metadata } from "next";
import { Beheer } from "@/components/beheer/Beheer";

/** CMS: wagens toevoegen en verwijderen (inloggen verplicht). Nooit in zoekmachines. */
export const metadata: Metadata = {
  title: "Beheer",
  robots: { index: false, follow: false, nocache: true },
};

export default function BeheerPagina() {
  return <Beheer />;
}
