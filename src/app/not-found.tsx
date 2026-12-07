import { Container, Knop, Strepen } from "@/components/ui/basis";

/** 404 in de stijl van de homepagina: donkerblauw, label met de strepen, grote titel en een knop. */
export default function NietGevonden() {
  return (
    <section className="formulier-sectie vlak-donker relative isolate flex min-h-[80svh] items-center pt-32 pb-20">
      <Container className="max-w-3xl">
        <p className="t-bovenlabel flex items-center gap-3 text-white/70">
          <Strepen className="h-3.5 w-[17px] shrink-0" />
          Fout 404
        </p>
        <h1 className="t-h1 mt-5 text-balance text-white">Pagina niet gevonden</h1>
        <p className="t-intro mt-5 text-white/75">Deze pagina bestaat niet (meer). Rij gerust verder via de homepagina.</p>
        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <Knop href="/" op="zwart">
            Naar de homepagina
          </Knop>
          <Knop href="/aanbod/" op="zwart">
            Bekijk ons aanbod
          </Knop>
        </div>
      </Container>
    </section>
  );
}
