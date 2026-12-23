import type { Metadata } from "next";
import { paginaMeta } from "@/lib/seo";
import { privacybeleid } from "@/content/juridisch";
import { JuridischePagina } from "@/components/sections/JuridischePagina";

export const metadata: Metadata = paginaMeta({
  titel: "Privacybeleid",
  beschrijving: "Hoe Cartist omgaat met je persoonsgegevens: welke gegevens, waarom, hoe lang en je rechten.",
  pad: "/privacybeleid/",
});

export default function Pagina() {
  return <JuridischePagina tekst={privacybeleid} />;
}
