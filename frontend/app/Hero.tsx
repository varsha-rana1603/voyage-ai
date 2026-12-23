"use client";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { type Destination, fetchShowcase } from "../lib/api";

// [left, top, width, height] in %, measured from the design. One row per arrangement.
const LAYOUTS = [
  [[72.8, 10.7, 17, 35.5], [57.6, 46.3, 16.7, 46.3], [75.4, 60.3, 19.6, 37.2]],
  [[65.9, 10.7, 26.4, 33], [59, 52, 17.4, 41.3], [77.9, 43.8, 19.2, 53.7]],
  [[60.1, 9.9, 25, 39.7], [58.3, 62, 21.4, 31.4], [80.4, 43, 16.3, 54.5]],
  [[57.6, 9.9, 22.1, 43.8], [59, 58.7, 23.6, 35.5], [81.2, 19.8, 15.9, 67.8]],
  [[58, 11.6, 22.5, 50.4], [59.4, 66.1, 32.6, 32.2], [81.5, 21.5, 15.9, 50.4]],
];
const EASE = { duration: 0.8, ease: [0.65, 0, 0.35, 1] as const };

function SlidingImage({ src, alt, dir }: { src: string; alt: string; dir: number }) {
  return (
    <AnimatePresence initial={false} custom={dir}>
      <motion.img
        key={src}
        src={src}
        alt={alt}
        custom={dir}
        variants={{
          enter: (d: number) => ({ x: `${d * 100}%` }),
          center: { x: "0%" },
          exit: (d: number) => ({ x: `${d * -100}%` }),
        }}
        initial="enter"
        animate="center"
        exit="exit"
        className="absolute inset-0 h-full w-full object-cover"
      />
    </AnimatePresence>
  );
}

export default function Hero() {
  const [loaded, setItems] = useState<Destination[] | null>(null);
  const items = loaded ?? [];
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [[index, dir], setSlide] = useState([0, 1]);
  const [paused, setPaused] = useState(false);
  const count = items.length;
  const go = (next: number, d = next > index ? 1 : -1) => setSlide([(next + count) % count, d]);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    // Generous timeout: sleeping free-tier hosts can be slow to wake.
    const timer = setTimeout(() => controller.abort(), 60_000);
    setError("");
    fetchShowcase(controller.signal)
      .then((data) => !cancelled && setItems(data))
      .catch((e: Error) => {
        if (cancelled) return;
        setError(e.name === "AbortError" ? "The API took too long to respond." : e.message);
      })
      .finally(() => clearTimeout(timer));
    return () => {
      cancelled = true;
      clearTimeout(timer);
      controller.abort();
    };
  }, [attempt]);

  useEffect(() => {
    if (!count) return;
    const next = items[(index + 1) % count];
    [next.hero, ...next.cards].forEach((src) => (new Image().src = src)); // preload
    if (paused) return;
    const timer = setTimeout(() => setSlide([(index + 1) % count, 1]), 5000);
    return () => clearTimeout(timer);
  }, [loaded, count, index, paused]);

  if (error)
    return (
      <div role="alert" className="text-center">
        <p>Couldn’t load destinations. {error}</p>
        <button onClick={() => setAttempt((n) => n + 1)} className="mt-4 rounded-full bg-white px-5 py-2 text-slate-950">
          Try again
        </button>
      </div>
    );
  if (!loaded)
    return <div role="status" aria-label="Loading destinations" className="aspect-[2.28] animate-pulse rounded-2xl bg-slate-800" />;
  if (!count) return <p className="text-center">No destinations yet.</p>;
  const d = items[index];

  return (
    <MotionConfig reducedMotion="user" transition={EASE}>
      <section
        aria-roledescription="carousel"
        aria-label="Featured destinations"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(index + 1, 1);
          if (e.key === "ArrowLeft") go(index - 1, -1);
        }}
      >
        <div className="relative aspect-[2.28] overflow-hidden rounded-2xl">
          <SlidingImage src={d.hero} alt={`${d.name}, ${d.country}`} dir={dir} />
          {[0, 1, 2].map((slot) => {
            const [left, top, width, height] = LAYOUTS[index % LAYOUTS.length][slot].map((n) => `${n}%`);
            return (
              <motion.div
                key={slot}
                initial={false}
                animate={{ left, top, width, height }}
                transition={{ ...EASE, delay: slot * 0.07 }}
                className="absolute overflow-hidden rounded-xl border-[3px] border-white shadow-xl"
              >
                <SlidingImage src={d.cards[slot]} alt="" dir={dir} />
              </motion.div>
            );
          })}
          <div className="absolute inset-x-0 bottom-3 flex justify-center gap-2">
            {items.map((item, i) => (
              <button
                key={item.slug}
                aria-label={`Show ${item.name}`}
                onClick={() => go(i)}
                className={`h-2 rounded-full bg-white transition-all ${i === index ? "w-6" : "w-2 opacity-60"}`}
              />
            ))}
          </div>
        </div>
        <nav className="mt-6 flex justify-center gap-3">
          {items.map((item, i) => (
            <button
              key={item.slug}
              aria-current={i === index}
              onClick={() => go(i)}
              className={`rounded-full px-5 py-2 ${i === index ? "bg-white text-slate-950" : "text-slate-300 hover:bg-white/10"}`}
            >
              {item.name}
            </button>
          ))}
        </nav>
      </section>
    </MotionConfig>
  );
}