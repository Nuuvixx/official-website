"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { collectScenes, kick, measure, onNativeScroll, setLenis } from "./conductor";

/**
 * Starts the shared motion clock. Smooth wheel scrolling (Lenis) is loaded only on devices with a
 * fine pointer and no reduced-motion preference; touch, keyboard and assistive-technology scrolling
 * stay fully native everywhere.
 */
export default function MotionRoot() {
  const pathname = usePathname();

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    let instance: import("lenis").default | null = null;
    let cancelled = false;

    async function enable() {
      if (instance || reduced.matches || !fine.matches) return;
      const lenisModule = await import("lenis").catch(() => null);
      if (!lenisModule || cancelled || instance || reduced.matches || !fine.matches) return;
      const { default: Lenis } = lenisModule;
      instance = new Lenis({
        autoRaf: false,
        lerp: .11,
        wheelMultiplier: .95,
        smoothWheel: true,
        syncTouch: false,
        anchors: false,
        stopInertiaOnNavigate: true,
        // Let scrollable panels (search results, workbench tables) scroll on their own.
        allowNestedScroll: true,
      });
      setLenis(instance);
    }

    function disable() {
      instance?.destroy();
      instance = null;
      setLenis(null);
    }

    const onPreference = () => { if (reduced.matches || !fine.matches) disable(); else void enable(); };
    const onWheel = () => kick();
    const onResize = () => measure();
    const observer = new ResizeObserver(onResize);
    observer.observe(document.body);

    setLenis(null);
    void enable();
    reduced.addEventListener("change", onPreference);
    fine.addEventListener("change", onPreference);
    window.addEventListener("scroll", onNativeScroll, { passive: true });
    window.addEventListener("wheel", onWheel, { passive: true });
    document.addEventListener("visibilitychange", kick);

    return () => {
      cancelled = true;
      disable();
      observer.disconnect();
      reduced.removeEventListener("change", onPreference);
      fine.removeEventListener("change", onPreference);
      window.removeEventListener("scroll", onNativeScroll);
      window.removeEventListener("wheel", onWheel);
      document.removeEventListener("visibilitychange", kick);
    };
  }, []);

  // Each route brings its own scenes.
  useEffect(() => {
    collectScenes();
  }, [pathname]);

  return null;
}
