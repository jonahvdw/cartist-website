/** (Niet meer gebruikt om de intro over te slaan: die speelt bij elke lading.) */
export const INTRO_SLEUTEL = "cartist-intro-gezien";
/** Idem voor de inkomende beweging van de hero op de homepagina. */
export const HERO_SLEUTEL = "cartist-hero-gezien";

/**
 * Draait vóór de eerste weergave: bepaalt of de intro en de inkomende beweging van de hero spelen.
 * De intro (laadscherm) speelt bij elke volledige (her)lading van een pagina; navigeren binnen de site laadt de
 * pagina niet opnieuw, dus dan speelt ze niet. Niet bij "beperk beweging" (toegankelijkheid).
 * Zonder JavaScript blijven data-intro en data-hero leeg: geen intro, hero meteen volledig zichtbaar.
 * Vangnet: na 10 s staat de intro hoe dan ook op "klaar", zodat de hero nooit blijft wachten.
 * Bij (her)laden start de pagina altijd bovenaan (bij de hero): de browser onthoudt de scrollpositie niet
 * (behalve bij een link naar een anker, bv. /#formulier).
 */
export const introScript = `(function(){var h=document.documentElement;h.dataset.js="";try{if(!location.hash){history.scrollRestoration="manual";scrollTo(0,0)}}catch(e){}var r=false;try{r=matchMedia("(prefers-reduced-motion: reduce)").matches}catch(e){}h.dataset.intro=r?"klaar":"actief";h.dataset.hero=r?"klaar":"speel";setTimeout(function(){h.dataset.intro="klaar"},10000)})();`;
