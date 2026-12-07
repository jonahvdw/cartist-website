import type { Metadata } from "next";
import { cookiebeleid } from "@/content/juridisch";
import { JuridischePagina } from "@/components/sections/JuridischePagina";

export const metadata: Metadata = {
  title: "Cookiebeleid",
  description: "Welke cookies de website van Cartist gebruikt, waarvoor en hoe lang. Je kiest zelf.",
};

export default function Pagina() {
  return <JuridischePagina tekst={cookiebeleid} />;
}
