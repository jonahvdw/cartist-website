import type { Metadata } from "next";
import { paginaMeta } from "@/lib/seo";
import { cookiebeleid } from "@/content/juridisch";
import { JuridischePagina } from "@/components/sections/JuridischePagina";

export const metadata: Metadata = paginaMeta({
  titel: "Cookiebeleid",
  beschrijving: "Welke cookies de website van Cartist gebruikt, waarvoor en hoe lang. Je kiest zelf.",
  pad: "/cookiebeleid/",
});

export default function Pagina() {
  return <JuridischePagina tekst={cookiebeleid} />;
}
