import type { ReactNode } from "react"
import { drawCouple } from "@/lib/album/art/mascots"
import type { Ctx } from "@/lib/album/art/shapes"
import { Drawing } from "./Drawing"

const drawBoth = (g: Ctx) => drawCouple(g, 230, 262, 200)

/** Lo que se ve cuando todavía no hay álbum que abrir. */
export function AlbumNotice({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="album-notice album-cloth">
      <div className="album-notice__card">
        <Drawing width={460} height={290} draw={drawBoth} />
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  )
}
