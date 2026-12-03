import type { Metadata } from "next";
import Link from "next/link";
import FadeIn from "@/components/ui/FadeIn";
import WebinarForm from "@/components/ui/WebinarForm";

export const metadata: Metadata = {
  title: { absolute: "Gratis webinarer om AI | AI Konsulenterne" },
  description:
    "Gratis online webinarer om AI for danske virksomheder, konkret og i øjenhøjde. Skriv dig op, så får du en mail, når vi holder det næste.",
  alternates: { canonical: "/webinar" },
  keywords: [
    "gratis webinar AI",
    "AI webinar",
    "webinar om kunstig intelligens",
    "gratis AI webinar online",
    "AI for virksomheder",
  ],
  openGraph: {
    title: "Gratis webinarer om AI",
    description:
      "Konkret og i øjenhøjde. Skriv dig op, så får du en mail, når vi holder det næste webinar.",
    url: "/webinar",
  },
};

const points = [
  "Vi viser, hvordan AI bruges i praksis, med eksempler fra danske virksomheder.",
  "Vi slutter af med en Q&A, hvor du kan stille dine spørgsmål.",
  "Det er gratis og foregår online.",
];

export default function Webinar() {
  return (
    <section className="pt-[clamp(3.5rem,9vw,7rem)] pb-[clamp(3.5rem,8vw,6rem)]">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-x-16 gap-y-12 items-start">
          <FadeIn>
            <h1 className="text-[2.125rem] sm:text-[2.75rem] lg:text-[3.25rem] font-bold tracking-heading text-gray-900 leading-[1.08] text-balance">
              Gratis webinarer om AI
            </h1>
            <p className="text-lead text-gray-700 mt-6 max-w-xl">
              Nu og da holder vi et gratis webinar, hvor vi tager AI ned i øjenhøjde.
              Skriv dig op, så får du en mail, når det næste er på plads.
            </p>
            <ul className="mt-6 space-y-3 max-w-xl">
              {points.map((t) => (
                <li key={t} className="flex items-start gap-3 text-body text-gray-700">
                  <span
                    className="mt-[0.55em] inline-block w-1.5 h-1.5 rounded-full bg-primary shrink-0"
                    aria-hidden="true"
                  />
                  {t}
                </li>
              ))}
            </ul>
          </FadeIn>

          <FadeIn delay={200}>
            <WebinarForm />
          </FadeIn>
        </div>

        <FadeIn delay={150}>
          <div className="mt-16 pt-10 border-t border-gray-100 max-w-3xl">
            <h2 className="text-xl font-bold tracking-heading text-gray-900">
              Vil du ikke vente til næste webinar?
            </h2>
            <p className="text-body text-gray-700 mt-3">
              Lær i dit eget tempo med{" "}
              <Link href="/academy" className="text-primary font-semibold hover-underline">
                AI-Minds
              </Link>
              , eller{" "}
              <Link href="/kontakt" className="text-primary font-semibold hover-underline">
                book en gratis AI-afklaring
              </Link>
              , hvis I har et konkret spørgsmål i virksomheden.
            </p>
          </div>
        </FadeIn>
      </div>
    </section>
  );
}
