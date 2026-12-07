import type { Metadata } from "next";
import { privacybeleid } from "@/content/juridisch";
import { JuridischePagina } from "@/components/sections/JuridischePagina";

export const metadata: Metadata = {
  title: "Privacybeleid",
  description: "Hoe Cartist omgaat met je persoonsgegevens: welke gegevens, waarom, hoe lang en je rechten.",
};

export default function Pagina() {
  return <JuridischePagina tekst={privacybeleid} />;
}
