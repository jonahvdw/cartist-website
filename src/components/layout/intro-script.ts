/** Per bezoek (tabblad) speelt de intro maar één keer. */
export const INTRO_SLEUTEL = "cartist-intro-gezien";

/**
 * Draait vóór de eerste weergave: bepaalt of de intro speelt.
 * Zonder JavaScript blijft data-intro leeg en verschijnt de intro nooit.
 * Bij "beperk beweging" (toegankelijkheid) of een tweede pagina in hetzelfde bezoek: geen intro.
 */
export const introScript = `(function(){var h=document.documentElement;try{if(sessionStorage.getItem("${INTRO_SLEUTEL}")||matchMedia("(prefers-reduced-motion: reduce)").matches){h.dataset.intro="klaar"}else{h.dataset.intro="actief"}}catch(e){h.dataset.intro="klaar"}})();`;
