import { Container, Knop, Sectie } from "@/components/ui/basis";
import { TitelOrnament } from "@/components/sections/Gedeeld";

export default function NietGevonden() {
  return (
    <Sectie>
      <Container className="max-w-3xl">
        <TitelOrnament />
        <h1 className="t-h1">Deze pagina bestaat niet (meer).</h1>
        <p className="t-intro mt-6 text-tekst-2">Misschien is de wagen ondertussen verkocht, of is de link veranderd.</p>
        <div className="mt-10 flex flex-col gap-4 sm:flex-row">
          <Knop href="/">Naar de homepagina</Knop>
          <Knop href="/aanbod/">Aanbod tweedehands auto’s</Knop>
        </div>
      </Container>
    </Sectie>
  );
}
