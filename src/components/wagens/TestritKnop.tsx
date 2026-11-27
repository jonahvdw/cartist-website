"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { Container, KnopButton, Strepen } from "@/components/ui/basis";
import { IconKruis } from "@/components/ui/Icons";
import { ContactFormulier } from "@/components/forms/ContactFormulier";
import { standaardVelden } from "@/components/forms/velden";

/**
 * "Plan nu een testrit in." — eerst het e-mailadres, daarna opent het volledige formulier
 * over het hele scherm (geen afleiding tijdens het invullen).
 */
export function TestritKnop({
  knopTekst,
  slogan,
  wagenTitel,
}: {
  knopTekst: string;
  slogan: string;
  wagenTitel: string;
}) {
  const id = useId();
  const dialoog = useRef<HTMLDialogElement>(null);
  const [email, setEmail] = useState("");

  function start(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    dialoog.current?.showModal();
  }

  const velden = standaardVelden.map((v) => (v.naam === "email" ? { ...v, standaard: email } : v));

  return (
    <>
      <form onSubmit={start} className="flex flex-col gap-3">
        <label htmlFor={`${id}-email`} className="t-knop">
          Je e-mailadres
        </label>
        <input
          id={`${id}-email`}
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="t-body w-full border border-veldrand bg-white px-4 py-3 text-black"
        />
        <KnopButton type="submit" breed>
          {knopTekst}
        </KnopButton>
      </form>

      <dialog
        ref={dialoog}
        aria-labelledby={`${id}-titel`}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-white p-0 text-black backdrop:bg-black/60"
      >
        <div className="flex min-h-full flex-col">
          <div className="flex justify-end px-4 pt-4 sm:px-6">
            <button
              type="button"
              onClick={() => dialoog.current?.close()}
              className="inline-flex size-12 items-center justify-center border border-veldrand hover:bg-black hover:text-white"
              aria-label="Sluiten"
            >
              <IconKruis className="size-6" />
            </button>
          </div>
          <Container className="flex flex-1 items-center py-10">
            <div className="grid w-full gap-10 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <Strepen className="mb-5 h-6 w-7" />
                <h2 id={`${id}-titel`} className="t-h1">
                  {knopTekst}
                </h2>
                <p className="t-h3 mt-4">{slogan}</p>
                <p className="t-intro mt-6 text-tekst-2">{wagenTitel}</p>
              </div>
              <div className="lg:col-span-7">
                <ContactFormulier
                  key={email}
                  velden={velden}
                  onderwerp={`Testrit — ${wagenTitel}`}
                  knopTekst="Verstuur"
                  autoFocus
                />
              </div>
            </div>
          </Container>
        </div>
      </dialog>
    </>
  );
}
