import { renderOgImage } from "@/lib/og-template";

export const alt = "Gratis webinarer om AI - AI Konsulenterne";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OgImage() {
  return renderOgImage({
    tag: "Webinar",
    title: "Gratis webinarer om AI",
    subtitle: "Konkret og i øjenhøjde. Få besked, når vi holder det næste.",
  });
}
