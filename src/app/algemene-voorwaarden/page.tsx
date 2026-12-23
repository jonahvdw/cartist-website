import type { Metadata } from "next";
import { paginaMeta } from "@/lib/seo";
import { algemeneVoorwaarden } from "@/content/juridisch";
import { JuridischePagina } from "@/components/sections/JuridischePagina";

export const metadata: Metadata = paginaMeta({
  titel: "Algemene voorwaarden",
  beschrijving: "De algemene voorwaarden van Cartist voor de aankoop van tweedehandswagens, onderhoud, herstellingen, banden en depannage.",
  pad: "/algemene-voorwaarden/",
});

export default function Pagina() {
  return <JuridischePagina tekst={algemeneVoorwaarden} />;
}
