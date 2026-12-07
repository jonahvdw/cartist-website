import type { DetailedHTMLProps, HTMLAttributes } from "react";

/** Draaiend 3D-embleem van Citroën (web component uit public/logo/emblemen/citroen/citroen.js) */
declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "cartist-citroen": DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement>;
    }
  }
}
