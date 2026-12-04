"use client";

import { useEffect } from "react";

export default function CinematicMotion() {
  useEffect(() => {
    if (!window.matchMedia("(min-width: 731px) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches ||
        (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;

    const scene = document.querySelector<HTMLElement>("[data-cinematic='hero']");
    const hero = scene?.parentElement;
    if (!scene || !hero) return;
    const target = scene;
    let visible = true;
    let frame = 0;
    let pointerX = 0;
    let pointerY = 0;

    function render() {
      frame = 0;
      if (!visible || document.hidden) return;
      const scrollY = Math.min(window.scrollY * .04, 13);
      target.style.setProperty("--scene-x", `${pointerX * 12}px`);
      target.style.setProperty("--scene-y", `${pointerY * 7 + scrollY}px`);
      target.style.setProperty("--light-x", `${pointerX * -28}px`);
      target.style.setProperty("--light-y", `${pointerY * -16}px`);
    }

    function schedule() {
      if (visible && !document.hidden && !frame) frame = requestAnimationFrame(render);
    }

    function pointer(event: PointerEvent) {
      pointerX = (event.clientX / window.innerWidth - .5) * 2;
      pointerY = (event.clientY / window.innerHeight - .5) * 2;
      schedule();
    }

    function resetPointer() {
      pointerX = 0;
      pointerY = 0;
      schedule();
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    });
    observer.observe(hero);
    hero.addEventListener("pointermove", pointer, { passive: true });
    hero.addEventListener("pointerleave", resetPointer);
    window.addEventListener("scroll", schedule, { passive: true });

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      hero.removeEventListener("pointermove", pointer);
      hero.removeEventListener("pointerleave", resetPointer);
      window.removeEventListener("scroll", schedule);
      for (const name of ["--scene-x", "--scene-y", "--light-x", "--light-y"]) target.style.removeProperty(name);
    };
  }, []);

  return null;
}
