"use client";

import { useState } from "react";

const fieldClass =
  "w-full rounded-[12px] border border-gray-300 bg-white px-4 py-3 text-base text-gray-900 placeholder:text-gray-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30";

export default function WebinarForm({ className = "" }: { className?: string }) {
  const [email, setEmail] = useState("");
  const [hp, setHp] = useState("");
  const [loading, setLoading] = useState(false);
  const [signedUp, setSignedUp] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/webinar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          hp,
          ref: typeof document !== "undefined" ? document.referrer : "",
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Noget gik galt. Prøv igen.");
      }
      setSignedUp(email.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Noget gik galt. Prøv igen.");
    } finally {
      setLoading(false);
    }
  }

  if (signedUp) {
    return (
      <div className={`bg-sand rounded-[20px] p-7 lg:p-10 ${className}`} role="status">
        <p className="text-xl font-bold tracking-heading text-gray-900">
          Tak! Du er skrevet op.
        </p>
        <p className="text-body text-gray-700 mt-2">
          Vi skriver til <strong className="font-semibold">{signedUp}</strong>, når
          næste webinar er på plads.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`relative bg-sand rounded-[20px] p-7 lg:p-10 ${className}`}
    >
      <h2 className="text-2xl font-bold tracking-heading text-gray-900">
        Få besked om næste webinar
      </h2>
      <label className="block mt-6">
        <span className="block text-sm font-semibold text-gray-900 mb-1.5">Din email</span>
        <input
          required
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          placeholder="navn@firma.dk"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={fieldClass}
        />
      </label>

      {/* Skjult felt til robotter. Mennesker ser det ikke og udfylder det ikke. */}
      <div aria-hidden="true" className="absolute -left-[9999px] top-0 h-px w-px overflow-hidden">
        <label>
          Lad dette felt være tomt
          <input
            type="text"
            name="hp"
            tabIndex={-1}
            autoComplete="off"
            value={hp}
            onChange={(e) => setHp(e.target.value)}
          />
        </label>
      </div>

      {error && (
        <p className="text-sm text-red-700 mt-4" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="mt-6 w-full sm:w-auto inline-flex items-center justify-center rounded-full bg-primary px-8 py-3.5 text-base font-semibold text-white transition-all duration-200 hover:bg-primary-dark hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-60"
      >
        {loading ? "Sender..." : "Giv mig besked"}
      </button>
      <p className="text-sm text-gray-500 mt-4">
        Vi skriver kun, når vi holder et gratis webinar. Du kan afmelde dig med ét klik i
        hver mail. Læs vores{" "}
        <a href="/privatlivspolitik" className="underline hover:text-gray-900">
          privatlivspolitik
        </a>
        .
      </p>
    </form>
  );
}
