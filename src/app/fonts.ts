import localFont from "next/font/local";

/** Archivo — titels en woordmerk (variabel: gewicht 100–900, breedte 62–125%) */
export const archivo = localFont({
  src: "../fonts/Archivo-Variable.ttf",
  variable: "--font-archivo",
  weight: "100 900",
  display: "swap",
  declarations: [{ prop: "font-stretch", value: "62% 125%" }],
});

/** DM Sans — tekst, prijzen, navigatie en knoppen (variabel: gewicht 100–1000) */
export const dmSans = localFont({
  src: "../fonts/DM-Sans-Variable.ttf",
  variable: "--font-dm-sans",
  weight: "100 1000",
  display: "swap",
});
