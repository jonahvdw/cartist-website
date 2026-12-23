import localFont from "next/font/local";

/*
 * Lettertypes als woff2, beperkt tot Latijnse tekens + leestekens, pijlen, € en ₂ (alle assen en OpenType-functies
 * blijven behouden). Gemaakt uit de .ttf-bronbestanden ernaast met pyftsubset (fonttools):
 *   pyftsubset X.ttf --unicodes="U+0000-00FF,U+0100-017F,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,
 *     U+2000-206F,U+2070-209F,U+20AC,U+2122,U+2190-2193,U+2212,U+2215,U+2248,U+FEFF,U+FFFD" --layout-features="*" --flavor=woff2
 */

/**
 * Archivo — titels en woordmerk (variabel: gewicht 100–900, breedte 62–100%).
 * De breedte-as is ingekort tot wat de site gebruikt (62–100%; −30% bestandsgrootte, letters ongewijzigd):
 *   fonttools varLib.instancer Archivo-Variable.woff2 wdth=62:100 (daarna opnieuw als woff2 bewaard)
 */
export const archivo = localFont({
  src: "../fonts/Archivo-Variable.woff2",
  variable: "--font-archivo",
  weight: "100 900",
  display: "swap",
  declarations: [{ prop: "font-stretch", value: "62% 100%" }],
});

/** DM Sans — tekst, prijzen, navigatie en knoppen (variabel: gewicht 100–1000) */
export const dmSans = localFont({
  src: "../fonts/DM-Sans-Variable.woff2",
  variable: "--font-dm-sans",
  weight: "100 1000",
  display: "swap",
});
