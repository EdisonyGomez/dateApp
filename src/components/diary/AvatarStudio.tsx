import { memo, useEffect, useMemo, useRef, useState } from "react"
import * as Tabs from "@radix-ui/react-tabs"
import { toast } from "sonner"
import { useTheater } from "@/components/avatars/theater"
import { Portrait } from "@/components/avatars/Portrait"
import type { MoveName } from "@/lib/avatars/engine/moves"
import {
  colorLabel,
  heightOf,
  hiddenFields,
  isPajama,
  OPTIONS,
  PALETTES,
  surpriseLook,
  type ColorField,
  type Look,
  type LookField,
  type OptionField,
} from "@/lib/avatars/look"
import { studioPlacement } from "@/lib/avatars/placement"
import { UndoIcon } from "./icons"
import { useSky } from "./useSky"
import { viewNow } from "./useStaging"

const FIELD_NAMES: Record<LookField, string> = {
  shape: "Forma",
  skin: "Tono de piel",
  eyes: "Ojos",
  eyeColor: "Color de ojos",
  brows: "Cejas",
  extra: "Detalles",
  hairColor: "Color",
  hair: "Peinado",
  top: "Color principal",
  outfit: "Prenda",
  print: "Estampado",
  bottom: "Pantalón",
  shoes: "Zapatos",
  accent: "Color de los detalles",
  hat: "En la cabeza",
  glasses: "Gafas",
  neck: "En el cuello",
}
/** Cada pestaña y el gesto con el que el avatar la recibe. */
const GROUPS: { id: string; name: string; fields: LookField[]; greets: MoveName }[] = [
  { id: "cara", name: "Cara", fields: ["shape", "skin", "eyes", "eyeColor", "brows", "extra"], greets: "enamorado" },
  { id: "pelo", name: "Pelo", fields: ["hairColor", "hair"], greets: "vuelta" },
  { id: "ropa", name: "Ropa", fields: ["top", "outfit", "print", "bottom", "shoes"], greets: "estrenar" },
  { id: "accesorios", name: "Accesorios", fields: ["accent", "hat", "glasses", "neck"], greets: "pensar" },
]
/** Qué parte del cuerpo enseña cada miniatura: [altura del centro, alto visible, giro]. */
const CLOSE_UPS: Record<OptionField, [center: number, tall: number, yaw: number]> = {
  shape: [1.4, 1.6, 0],
  eyes: [1.3, 0.72, 0],
  brows: [1.42, 0.8, 0],
  extra: [1.2, 0.85, 0],
  hair: [1.3, 2.15, -0.35],
  hat: [1.55, 1.9, -0.35],
  glasses: [1.33, 1.2, 0],
  neck: [0.86, 0.95, 0],
  outfit: [0.62, 1.32, 0.3],
  print: [0.62, 0.95, 0],
}
const isOption = (field: LookField): field is OptionField => field in OPTIONS

interface Props {
  look: Look
  /** hay cambios sin guardar */
  changed: boolean
  onWear(look: Look): void
  /** regresa un cambio; null si ya no hay más */
  onUndo(): Look | null
  onSave(look: Look): Promise<void>
  onOverScene(over: boolean): void
}

export function AvatarStudio({ look, changed, onWear, onUndo, onSave, onOverScene }: Props) {
  const { troupe, status, wearSaved } = useTheater()
  const platform = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const [saving, setSaving] = useState(false)
  const latest = useRef({ look, changed })
  latest.current = { look, changed }

  useSky(() => 8, onOverScene)
  useEffect(() => heading.current!.focus({ preventScroll: true }), [])

  const reach = heightOf(look)
  useEffect(() => {
    if (status !== "ready") return
    const stand = () => troupe.place("taller", studioPlacement(platform.current!.getBoundingClientRect(), reach, viewNow()))
    stand()
    addEventListener("resize", stand)
    return () => removeEventListener("resize", stand)
  }, [troupe, status, reach])

  useEffect(() => {
    if (status !== "ready") return
    // se vuelve con cambios a medias: sigue puesto lo que se estaba probando
    if (latest.current.changed) void troupe.tryOn(latest.current.look, "todo")
    return () => {
      // fuera del taller se ve como quedó guardado
      if (latest.current.changed) wearSaved()
    }
  }, [troupe, status, wearSaved])

  const wear = (next: Look, field: LookField | "todo") => {
    onWear(next)
    troupe.tryOn(next, field).catch((error) => console.warn("No se pudo probar:", error))
  }
  const undo = () => {
    const before = onUndo()
    if (before) troupe.tryOn(before, "todo").catch((error) => console.warn("No se pudo deshacer:", error))
  }

  const save = async () => {
    setSaving(true)
    try {
      await onSave(look)
    } catch (error) {
      console.error("No se pudo guardar el avatar:", error)
      toast.error("No se pudo guardar tu avatar", {
        description: "Tus cambios siguen aquí. Revisa tu conexión y vuelve a intentar.",
      })
      setSaving(false)
    }
  }

  const hidden = hiddenFields(look)

  return (
    <div className="studio">
      <div ref={platform} className="studio-platform">
        <div className="studio-disc" />
        {status === "ready" && (
          <label className="studio-turn">
            <span className="sr-only">Girar el avatar</span>
            <input
              type="range"
              min={-180}
              max={180}
              defaultValue={0}
              onChange={(event) => troupe.turn((event.target.valueAsNumber * Math.PI) / 180)}
            />
          </label>
        )}
      </div>

      <div className="studio-closet">
        <h1 ref={heading} tabIndex={-1}>
          Tu avatar
        </h1>
        {status === "unavailable" && (
          <p className="studio-note">
            Este navegador no puede mostrar los avatares en 3D, pero lo que elijas se verá en el teléfono de tu pareja.
          </p>
        )}
        <Tabs.Root
          defaultValue="cara"
          onValueChange={(id) => troupe.act("me", GROUPS.find((group) => group.id === id)!.greets, { thenRest: true })}
        >
          <Tabs.List className="studio-tabs" aria-label="Partes del avatar">
            {GROUPS.map(({ id, name }) => (
              <Tabs.Trigger key={id} value={id}>
                {name}
              </Tabs.Trigger>
            ))}
          </Tabs.List>
          {GROUPS.map(({ id, fields }) => (
            <Tabs.Content key={id} value={id} className="studio-options" tabIndex={-1}>
              {fields
                .filter((field) => !hidden.has(field))
                .map((field) => (
                  <section key={field} aria-labelledby={`studio-${field}`}>
                    <h2 id={`studio-${field}`}>{FIELD_NAMES[field]}</h2>
                    {isOption(field) ? (
                      <div className="studio-grid">
                        {Object.entries(OPTIONS[field]).map(([value, label]) => (
                          <button
                            key={value}
                            type="button"
                            aria-pressed={look[field] === value}
                            onClick={() => wear({ ...look, [field]: value }, field)}
                          >
                            <Thumbnail look={look} field={field} value={value} />
                            {label}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <Swatches look={look} field={field} onPick={(value) => wear({ ...look, [field]: value }, field)} />
                    )}
                  </section>
                ))}
              {id === "accesorios" && isPajama(look.outfit) && (
                <p className="studio-note">Con la pijama puesta, la capucha ocupa el lugar del gorro.</p>
              )}
            </Tabs.Content>
          ))}
        </Tabs.Root>

        <div className="diary-actions studio-actions">
          <button type="button" className="diary-main" aria-busy={saving} disabled={saving} onClick={() => void save()}>
            {saving ? "Guardando…" : "Guardar avatar"}
          </button>
          <button type="button" className="diary-quiet" onClick={() => wear(surpriseLook(), "todo")}>
            Sorpréndeme
          </button>
          <button
            type="button"
            className="diary-round"
            aria-label="Deshacer el último cambio"
            title="Deshacer"
            disabled={!changed}
            onClick={undo}
          >
            <UndoIcon />
          </button>
        </div>
      </div>
    </div>
  )
}

const Swatches = ({ look, field, onPick }: { look: Look; field: ColorField; onPick(value: string): void }) => (
  <div className="studio-colors">
    {Object.entries(PALETTES[field]).map(([value, color]) => (
      <button
        key={value}
        type="button"
        style={{ background: color }}
        aria-label={colorLabel(value)}
        title={colorLabel(value)}
        aria-pressed={look[field] === value}
        onClick={() => onPick(value)}
      />
    ))}
  </div>
)

/** El mismo avatar con solo esa cosa cambiada. */
const Thumbnail = memo(function Thumbnail({ look, field, value }: { look: Look; field: OptionField; value: string }) {
  const [center, tall, yaw] = CLOSE_UPS[field]
  const tried = useMemo(() => ({ ...look, [field]: value }), [look, field, value])
  return (
    <span className="studio-thumbnail">
      <Portrait look={tried} width={176} height={176} center={center} tall={tall} yaw={yaw} />
    </span>
  )
})
