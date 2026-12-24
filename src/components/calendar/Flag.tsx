import type { Country } from "@/lib/calendar/holidays"

/** Dibujadas: en Windows los emojis de banderas salen como dos letras. */
export const Flag = ({ country }: { country: Country }) => (
  <svg className="cal-flag" viewBox="0 0 30 20" aria-hidden>
    {country === "CO" ? (
      <>
        <path fill="#fcd34d" d="M0 0h30v10H0Z" />
        <path fill="#4f7fe0" d="M0 10h30v5H0Z" />
        <path fill="#e2476f" d="M0 15h30v5H0Z" />
      </>
    ) : (
      <>
        <path fill="#fffdfa" d="M0 0h30v20H0Z" />
        <path stroke="#e2476f" strokeWidth="2.9" d="M0 1.5h30M0 7.2h30M0 12.9h30M0 18.6h30" />
        <path fill="#4f6fc4" d="M0 0h14v10H0Z" />
        <path stroke="#fffdfa" strokeWidth="1.8" strokeLinecap="round" d="M3 3h0M7 3h0M11 3h0M5 6.8h0M9 6.8h0" />
      </>
    )}
  </svg>
)
