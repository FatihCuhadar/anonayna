"use client";
import { UYUM4 } from "@/lib/themes";

export function RatingScale({ value, onChange, name }: { value: number | null; onChange: (v: number) => void; name: string }) {
  return (
    <div>
      <div className="scale" role="radiogroup" aria-label={name}>
        {UYUM4.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            aria-label={o.label}
            className={value === o.value ? "on" : ""}
            onClick={() => onChange(o.value)}
            data-rating={o.value}
            data-scale={o.id}
          >
            {o.short}
          </button>
        ))}
      </div>
    </div>
  );
}
