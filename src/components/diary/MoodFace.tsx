import { Portrait } from "@/components/avatars/Portrait"
import type { Look } from "@/lib/avatars/look"
import { feelingOf, moodLabel } from "@/lib/diary/moods"

/** Tu avatar actuando un ánimo, con su nombre debajo. */
export const MoodFace = ({ mood, look }: { mood: string; look: Look }) => (
  <>
    <span className="mood-face">
      <Portrait look={look} feeling={feelingOf(mood)} width={136} height={124} />
    </span>
    {moodLabel(mood)}
  </>
)
