"use client";

import React, { useEffect, useRef } from "react";

interface VideoCompletionCelebrationProps {
  /** Incremented or toggled to true when the learner newly completes the video */
  triggerKey: number;
}

function playCelebrationChime(): void {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    ctx.resume?.().catch(() => {});
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 - E5 - G5 - C6
    const now = ctx.currentTime;

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * 0.09);

      gain.gain.setValueAtTime(0.001, now + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.09 + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.42);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.46);
    });

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1400);
  } catch {
    // Ignore Web Audio errors if blocked by browser autoplay policy
  }
}

function speakOmedetou(): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance("おめでとう！");
    utterance.lang = "ja-JP";
    utterance.rate = 1.02;
    utterance.pitch = 1.12;
    utterance.volume = 0.9;

    const voices = window.speechSynthesis.getVoices?.() || [];
    const jpVoice =
      voices.find((v) => v.lang?.toLowerCase().startsWith("ja") && /female|kyoko|haruka|nanami|o-ren/i.test(v.name)) ||
      voices.find((v) => v.lang?.toLowerCase().startsWith("ja"));
    if (jpVoice) {
      utterance.voice = jpVoice;
    }

    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore SpeechSynthesis errors if unavailable
  }
}

/**
 * Hiệu ứng nổ chùm bong bóng + confetti toàn màn hình kèm âm thanh "おめでとう！"
 * khi người học hoàn thành >= 90% video lần đầu trong phiên xem.
 */
export function VideoCompletionCelebration({
  triggerKey,
}: VideoCompletionCelebrationProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (triggerKey <= 0) return;

    playCelebrationChime();
    const voiceTimer = window.setTimeout(() => {
      speakOmedetou();
    }, 160);

    const canvas = canvasRef.current;
    if (!canvas) {
      return () => window.clearTimeout(voiceTimer);
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return () => window.clearTimeout(voiceTimer);
    }

    let animId = 0;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const colors = [
      "#5B8267",
      "#10B981",
      "#F59E0B",
      "#3B82F6",
      "#EC4899",
      "#8B5CF6",
      "#34D399",
    ];

    const particles = Array.from({ length: 120 }, (_, i) => {
      const isBubble = i % 3 === 0;
      return {
        x: canvas.width / 2 + (Math.random() - 0.5) * 280,
        y: canvas.height * 0.36 + (Math.random() - 0.5) * 90,
        vx: (Math.random() - 0.5) * (isBubble ? 11 : 15),
        vy: -Math.random() * 12 - 3.5,
        size: isBubble ? 7 + Math.random() * 9 : 6 + Math.random() * 6,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.2,
        color: colors[i % colors.length],
        isBubble,
        alpha: 1,
      };
    });

    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      let alive = false;
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.isBubble ? 0.19 : 0.28;
        p.vx *= 0.99;
        p.rotation += p.vRot;
        if (elapsed > 1900) {
          p.alpha = Math.max(0, p.alpha - 0.02);
        }
        if (p.alpha > 0.01 && p.y < canvas.height + 50) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          if (p.isBubble) {
            ctx.beginPath();
            ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
            ctx.fillStyle = p.color;
            ctx.fill();
            // Subtle glossy highlight on bubble
            ctx.beginPath();
            ctx.arc(-p.size * 0.18, -p.size * 0.18, p.size * 0.16, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(255,255,255,0.65)";
            ctx.fill();
          } else {
            ctx.rotate(p.rotation);
            ctx.fillStyle = p.color;
            ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size * 0.55);
          }
          ctx.restore();
        }
      }

      if (alive && elapsed < 4500) {
        animId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    animId = requestAnimationFrame(tick);

    return () => {
      window.clearTimeout(voiceTimer);
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, [triggerKey]);

  if (triggerKey <= 0) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[120]"
    />
  );
}
