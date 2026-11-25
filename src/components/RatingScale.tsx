"use client";

export function RatingScale({ value, onChange, name }: { value: number | null; onChange: (v: number) => void; name: string }) {
  return (
    <div>
      <div className="scale" role="radiogroup" aria-label={name}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            className={value === n ? "on" : ""}
            onClick={() => onChange(n)}
            data-rating={n}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="scale-labels">
        <span>Hiç değil</span>
        <span>Tamamen</span>
      </div>
    </div>
  );
}
