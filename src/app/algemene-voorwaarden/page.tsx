import type { Metadata } from "next";
import { algemeneVoorwaarden } from "@/content/juridisch";
import { JuridischePagina } from "@/components/sections/JuridischePagina";

export const metadata: Metadata = {
  title: "Algemene voorwaarden",
  description: "De algemene voorwaarden van Cartist voor de aankoop van tweedehandswagens, onderhoud, herstellingen, banden en depannage.",
};

export default function Pagina() {
  return <JuridischePagina tekst={algemeneVoorwaarden} />;
}
