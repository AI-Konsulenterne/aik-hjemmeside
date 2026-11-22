import { NextRequest, NextResponse } from "next/server";
import { leadLogLine } from "@/lib/leadLog";

/**
 * Tilmelding på /webinar: besked om næste webinar og, hvis man sætter
 * flueben, nyhedsbrevet.
 *
 * Alle tilmeldinger ligger i ét segment i Resend. Hvad den enkelte har sagt ja
 * til, står i to emner (Topics), begge med standard "Opt-out", så kun dem der
 * selv har sagt ja, får mails:
 *   - RESEND_SEGMENT_ID: segmentet tilmeldingerne lægges i
 *   - RESEND_WEBINAR_TOPIC_ID: emnet "Webinarer" (alle tilmeldinger)
 *   - RESEND_NEWSLETTER_TOPIC_ID: emnet "Nyhedsbrev" (kun med flueben)
 *   - RESEND_CONTACTS_API_KEY: nøgle med "Full access" (falder tilbage til
 *     RESEND_API_KEY). En nøgle med kun "Sending access" må ikke oprette
 *     kontakter og giver 401 restricted_api_key.
 *   - Slack (SLACK_WEBHOOK_URL) får en linje med LEAD-LOG som de andre formularer.
 *
 * Mails sendes som Broadcasts fra Resend. Vælg ALTID emnet, når der sendes:
 * uden emne går mailen til hele segmentet, også til dem der kun har sagt ja
 * til det andet emne eller har afmeldt sig emnet.
 *
 * Resends dokumentation siger ikke, hvad der sker, når samme email oprettes to
 * gange, eller lægges i et segment den allerede er i. Derfor slås kontakten op
 * først, og der bruges kun dokumenterede kald.
 */

const RESEND_KEY = process.env.RESEND_CONTACTS_API_KEY || process.env.RESEND_API_KEY;
const SEGMENT_ID = process.env.RESEND_SEGMENT_ID;
const WEBINAR_TOPIC_ID = process.env.RESEND_WEBINAR_TOPIC_ID;
const NEWSLETTER_TOPIC_ID = process.env.RESEND_NEWSLETTER_TOPIC_ID;
const SLACK_WEBHOOK_URL = process.env.SLACK_WEBHOOK_URL;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FAILED =
  "Vi kunne ikke skrive dig op lige nu. Prøv igen om lidt, eller skriv til kontakt@ai-konsulenterne.dk.";

type Payload = {
  email?: unknown;
  newsletter?: unknown;
  /** Skjult felt, som kun robotter udfylder. */
  hp?: unknown;
  ref?: unknown;
};

async function resend(method: "GET" | "POST" | "PATCH", path: string, body?: unknown) {
  const res = await fetch(`https://api.resend.com${path}`, {
    method,
    headers: { Authorization: `Bearer ${RESEND_KEY}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    console.error("[Webinar] Resend-nøglen må ikke håndtere kontakter. Brug en nøgle med Full access.");
  }
  return { ok: res.ok, status: res.status, data };
}

/** Skriver emailen op. Returnerer true, når den står i segmentet med de valgte emner. */
async function subscribe(email: string, newsletter: boolean): Promise<boolean> {
  const contactPath = `/contacts/${encodeURIComponent(email)}`;
  const existing = await resend("GET", contactPath);

  if (existing.ok) {
    // En ny tilmelding er et nyt samtykke, også fra én der har afmeldt sig før.
    if (existing.data?.unsubscribed === true) {
      const updated = await resend("PATCH", contactPath, { unsubscribed: false });
      if (!updated.ok) {
        console.error(`[Webinar] Kunne ikke tilmelde igen (${updated.status}):`, updated.data);
        return false;
      }
    }
  } else {
    const created = await resend("POST", "/contacts", { email, unsubscribed: false });
    if (!created.ok) {
      console.error(`[Webinar] Kunne ikke oprette kontakten (${created.status}):`, created.data);
      return false;
    }
  }

  const added = await resend("POST", `${contactPath}/segments/${encodeURIComponent(SEGMENT_ID!)}`);
  // Kendte kontakter står måske allerede i segmentet. Om Resend så svarer med en
  // konflikt- eller valideringsfejl er ikke dokumenteret, så de svar regnes som
  // "står der allerede". Nye kontakter regnes aldrig sådan, så en forkert
  // opsætning viser sig ved første nye tilmelding.
  const inSegment = added.ok || (existing.ok && (added.status === 409 || added.status === 422));
  if (!inSegment) {
    console.error(`[Webinar] Kunne ikke lægge kontakten i segmentet (${added.status}):`, added.data);
    return false;
  }

  // Kun det, der er sagt ja til nu, sendes med. Et manglende flueben afmelder
  // ikke et nyhedsbrev, man har sagt ja til tidligere.
  const topics = [{ id: WEBINAR_TOPIC_ID, subscription: "opt_in" }];
  if (newsletter) topics.push({ id: NEWSLETTER_TOPIC_ID, subscription: "opt_in" });
  const subscribed = await resend("PATCH", `${contactPath}/topics`, topics);
  if (!subscribed.ok) {
    console.error(`[Webinar] Kunne ikke sætte emner (${subscribed.status}):`, subscribed.data);
    return false;
  }
  return true;
}

async function notifySlack(text: string) {
  if (!SLACK_WEBHOOK_URL) return;
  const res = await fetch(SLACK_WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) console.error(`[Webinar] Slack fejl ${res.status}`);
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as Payload;

    // Robotter udfylder det skjulte felt. De får et pænt svar, men intet gemmes.
    if (typeof body.hp === "string" && body.hp.trim() !== "") {
      return NextResponse.json({ success: true });
    }

    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { error: "Skriv en gyldig email-adresse, fx navn@firma.dk." },
        { status: 400 },
      );
    }
    const newsletter = body.newsletter === true;

    if (!RESEND_KEY || !SEGMENT_ID || !WEBINAR_TOPIC_ID || !NEWSLETTER_TOPIC_ID) {
      if (process.env.NODE_ENV !== "production") {
        console.log(`[Webinar] Modtaget (Resend er ikke sat op): ${email}${newsletter ? " + nyhedsbrev" : ""}`);
        return NextResponse.json({ success: true, mode: "dev-no-delivery" });
      }
      // I produktion må en tilmelding aldrig forsvinde i stilhed.
      console.error("[Webinar] Resend-nøgle, segment eller emner mangler. Tilmeldingen blev ikke gemt.");
      return NextResponse.json({ error: FAILED }, { status: 503 });
    }

    if (!(await subscribe(email, newsletter))) {
      return NextResponse.json({ error: FAILED }, { status: 502 });
    }

    const sourceUrl = req.headers.get("referer") || "https://ai-konsulenterne.dk/webinar";
    const logLine = leadLogLine({ form: "webinar", pageUrl: sourceUrl, referrer: body.ref });
    await notifySlack(
      `:calendar: Ny på webinar-listen${newsletter ? " (+ nyhedsbrev)" : ""}: *${email}*\n${logLine}`,
    ).catch((err) => console.error("[Webinar] Slack fejlede:", err));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[Webinar] Uventet fejl:", error);
    return NextResponse.json({ error: FAILED }, { status: 500 });
  }
}
