"use client";

import { cn } from "@/lib/utils";
import type { GradesSummary } from "@/lib/types";

interface GradesCardProps {
  summary: GradesSummary;
  delay?: number;
}

function GradeBar({ name, average }: { name: string; average: number }) {
  const pct = (average / 5) * 100;
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-muted-foreground truncate max-w-[70%]">{name}</span>
        <span
          className={cn(
            "font-semibold",
            average >= 4.5
              ? "text-success"
              : average >= 3.5
              ? "text-primary"
              : "text-orange-500"
          )}
        >
          {average.toFixed(1)}
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-muted overflow-hidden">
        <div
          className="h-full rounded-full bg-primary animate-bar-grow motion-reduce:animate-none"
          style={{ width: `${pct}%`, animationDelay: "0.2s" }}
        />
      </div>
    </div>
  );
}

export function GradesCard({ summary, delay = 0 }: GradesCardProps) {
  const avg = summary.average;
  const color =
    avg >= 4.5
      ? "text-success"
      : avg >= 3.5
      ? "text-primary"
      : "text-orange-500";

  return (
    <div
      style={{ animationDelay: `${delay}s` }}
      className="animate-in fade-in slide-in-from-bottom-4 duration-450 ease-out-expo fill-mode-both motion-reduce:animate-none rounded-2xl border border-border bg-card p-5 sm:p-6 flex flex-col gap-5"
    >
      <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
        Успішність
      </h2>

      {/* Average score */}
      <div className="flex items-end gap-3">
        <span className={cn("text-5xl font-bold leading-none", color)}>
          {avg.toFixed(1)}
        </span>
        <div className="pb-1 text-muted-foreground text-sm leading-tight">
          <p>середній бал</p>
          <p>{summary.totalSubjects} предметів</p>
        </div>
      </div>

      {/* Subject bars */}
      <div className="space-y-3">
        {summary.subjects.slice(0, 5).map((s) => (
          <GradeBar key={s.name} name={s.name} average={s.average} />
        ))}
      </div>
    </div>
  );
}
