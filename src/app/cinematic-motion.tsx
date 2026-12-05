"use client";

import { useEffect } from "react";
import { kick, subscribe } from "@/components/motion/conductor";

/**
 * Hero pointer parallax on the shared clock. Scroll depth is pure CSS: the hero is a `data-scene`
 * whose `--p` the conductor writes, so this only eases the pointer offset.
 */
export default function HeroMotion() {
  useEffect(() => {
    const allowed = window.matchMedia("(min-width: 731px) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
    const scene = document.querySelector<HTMLElement>("[data-hero-scene]");
    const hero = scene?.parentElement;
    if (!scene || !hero) return;
    let targetX = 0, targetY = 0, x = 0, y = 0;
    let inside = false;

    const onPointer = (event: PointerEvent) => {
      if (!allowed.matches) return;
      inside = true;
      targetX = (event.clientX / window.innerWidth - .5) * 2;
      targetY = (event.clientY / window.innerHeight - .5) * 2;
      kick();
    };
    const onLeave = () => { inside = false; targetX = targetY = 0; kick(); };

    const unsubscribe = subscribe(frame => {
      if (!inside && Math.abs(x) < 1e-3 && Math.abs(y) < 1e-3) return false;
      const ease = 1 - Math.exp(-frame.dt / .35);
      x += (targetX - x) * ease;
      y += (targetY - y) * ease;
      scene.style.setProperty("--pointer-x", x.toFixed(4));
      scene.style.setProperty("--pointer-y", y.toFixed(4));
      return Math.abs(targetX - x) > 1e-3 || Math.abs(targetY - y) > 1e-3;
    });

    hero.addEventListener("pointermove", onPointer, { passive: true });
    hero.addEventListener("pointerleave", onLeave);
    return () => {
      unsubscribe();
      hero.removeEventListener("pointermove", onPointer);
      hero.removeEventListener("pointerleave", onLeave);
      scene.style.removeProperty("--pointer-x");
      scene.style.removeProperty("--pointer-y");
    };
  }, []);

  return null;
}
