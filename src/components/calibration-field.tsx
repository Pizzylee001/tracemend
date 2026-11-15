"use client";

import { useEffect, useRef } from "react";

interface CalibrationFieldProps {
  phaseLocked: boolean;
}

export function CalibrationField({ phaseLocked }: CalibrationFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseLockedRef = useRef(phaseLocked);

  useEffect(() => {
    phaseLockedRef.current = phaseLocked;
  }, [phaseLocked]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let isVisible = true;
    let frameId = 0;
    let time = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 }
    );
    observer.observe(canvas);

    const drawFrame = (staticLaminar: boolean) => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width <= 0 || height <= 0) return;

      ctx.clearRect(0, 0, width, height);

      const locked = staticLaminar || phaseLockedRef.current;
      const amplitude = locked ? 4 : 15;
      const ribbonCount = 5;

      for (let i = 0; i < ribbonCount; i++) {
        ctx.beginPath();
        const isAccent = i === 2 || i === 4;
        ctx.strokeStyle = isAccent ? "rgba(189, 47, 22, 0.16)" : "rgba(43, 61, 46, 0.15)";
        ctx.lineWidth = isAccent ? 1.5 : 1.15;

        const baseY = (height * (i + 1)) / (ribbonCount + 1);
        const phaseOffset = locked ? 0 : i * 0.72;
        const frequency = locked ? 0.008 : 0.013 + i * 0.002;

        for (let x = 0; x <= width; x += 12) {
          const drift = locked ? 0 : Math.cos(x * 0.006 - time * 0.9 + i) * 3.5;
          const y = baseY + Math.sin(x * frequency + time + phaseOffset) * amplitude + drift;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    };

    const tick = () => {
      if (mediaQuery.matches) {
        drawFrame(true);
        return;
      }
      if (isVisible) {
        time += phaseLockedRef.current ? 0.014 : 0.032;
        drawFrame(false);
      }
      frameId = window.requestAnimationFrame(tick);
    };

    if (mediaQuery.matches) {
      drawFrame(true);
    } else {
      frameId = window.requestAnimationFrame(tick);
    }

    const onMotionChange = () => {
      if (mediaQuery.matches) {
        if (frameId) window.cancelAnimationFrame(frameId);
        drawFrame(true);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };
    mediaQuery.addEventListener("change", onMotionChange);

    return () => {
      if (frameId) window.cancelAnimationFrame(frameId);
      window.removeEventListener("resize", resize);
      mediaQuery.removeEventListener("change", onMotionChange);
      observer.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-90"
    />
  );
}
