"use client"

import { useEffect, useState } from "react"
import { LogoEmblem } from "@/components/brand/logo"
import { cn } from "@/lib/utils"

/** Скільки оверлей стоїть повністю видимим. */
const VISIBLE_MS = 1800
/** Тривалість згасання; збігається з `duration-500` нижче. */
const FADE_MS = 500

type Phase = "visible" | "leaving" | "gone"

export function Preloader() {
  const [phase, setPhase] = useState<Phase>("visible")

  useEffect(() => {
    // Прибираємо за таймером, а не за onAnimationEnd: з prefers-reduced-motion
    // анімацію вимкнено, подія не прийшла б і оверлей лишився б назавжди.
    const leave = setTimeout(() => setPhase("leaving"), VISIBLE_MS)
    const remove = setTimeout(() => setPhase("gone"), VISIBLE_MS + FADE_MS)
    return () => {
      clearTimeout(leave)
      clearTimeout(remove)
    }
  }, [])

  if (phase === "gone") return null

  // Обертання й пульсація лишаються і з prefers-reduced-motion: це індикатор
  // завантаження (без нього екран виглядає завислим), а не декоративний рух.

  return (
    <div
      className={cn(
        "fixed inset-0 z-[100] flex items-center justify-center bg-background",
        phase === "leaving" &&
          "pointer-events-none animate-out fade-out duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] fill-mode-forwards motion-reduce:animate-none motion-reduce:opacity-0",
      )}
    >
      <div className="relative h-[140px] w-[140px]">
        <div className="pointer-events-none absolute inset-[6px] z-[2] rounded-[36px] border border-foreground/15" />

        <div className="absolute inset-[6px] z-[1] overflow-hidden rounded-[36px]">
          <div
            className="absolute h-[200%] w-[200%] animate-preloader-spin"
            style={{
              top: "-50%",
              left: "-50%",
              background:
                "conic-gradient(from 0deg, transparent 0%, transparent 40%, color-mix(in oklch, var(--primary) 50%, transparent) 70%, var(--primary) 100%)",
              transformOrigin: "50% 50%",
            }}
          />
        </div>

        <div className="absolute inset-0 z-[3] flex items-center justify-center animate-in fade-in zoom-in-85 duration-400 delay-150 ease-out fill-mode-both motion-reduce:animate-none">
          <div className="absolute inset-[10px] z-[-1] rounded-[30px] bg-background" />

          <LogoEmblem title="Логотип КПЕФК" className="h-[96px] w-auto" />
        </div>
      </div>

      <div className="absolute h-[140px] w-[140px] rounded-[42px] border border-primary/30 animate-preloader-pulse" />
    </div>
  )
}