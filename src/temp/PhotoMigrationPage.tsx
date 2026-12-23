// TEMPORAL — ver photoMigration.ts
import { useEffect, useMemo, useState } from "react"
import { AuthForm } from "@/components/AuthForm"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { useAuth } from "@/contexts/AuthProvider"
import { usePhotoUrls } from "@/hooks/usePhotoUrls"
import {
  compressAll,
  createBackup,
  deleteOriginals,
  listFiles,
  readLog,
  undoAll,
  verifyBackup,
  type Files,
  type Swap,
} from "./photoMigration"

const mb = (bytes: number) => `${(bytes / 1e6).toFixed(1)} MB`

function Tool({ userId }: { userId: string }) {
  const [summary, setSummary] = useState("Contando fotos…")
  const [hasFiles, setHasFiles] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [progress, setProgress] = useState(0)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const [backup, setBackup] = useState<Files | null>(null)
  const [log, setLog] = useState<Swap[]>(() => readLog(userId))
  const [reviewed, setReviewed] = useState(false)

  const lightUrls = usePhotoUrls(log.map((s) => s.newPath))
  const originalUrls = useMemo(
    () => log.map((s) => (backup?.[s.oldPath] ? URL.createObjectURL(new Blob([backup[s.oldPath] as BlobPart])) : undefined)),
    [log, backup],
  )
  useEffect(() => () => originalUrls.forEach((url) => url && URL.revokeObjectURL(url)), [originalUrls])

  const refresh = async () => {
    const files = await listFiles(userId)
    setHasFiles(files.length > 0)
    setSummary(
      files.length > 0
        ? `En esta cuenta hay ${files.length} fotos guardadas, ${mb(files.reduce((sum, f) => sum + f.size, 0))} en total.`
        : "Esta cuenta no tiene fotos guardadas. Entra con la cuenta que las subió.",
    )
    setLog(readLog(userId))
  }
  useEffect(() => {
    refresh().catch((err) => setSummary(`No se pudieron leer las fotos: ${err.message}`))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId])

  // cerrar a mitad de un paso no pierde fotos, pero lo deja incompleto
  useEffect(() => {
    if (!busy) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [busy])

  const run = async (label: string, task: () => Promise<{ ok: boolean; text: string }>) => {
    setBusy(label)
    setProgress(0)
    setMessage(null)
    try {
      setMessage(await task())
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : String(err) })
    }
    await refresh().catch(() => undefined)
    setBusy(null)
  }
  const onProgress = (done: number, total: number) => setProgress((done / total) * 100)

  const onDownload = () =>
    run("Descargando las fotos…", async () => {
      const url = URL.createObjectURL(await createBackup(userId, onProgress))
      const a = document.createElement("a")
      a.href = url
      a.download = "copia-fotos-diario.zip"
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
      return { ok: true, text: "Copia descargada. Ahora elígela en el paso 2 para comprobarla." }
    })

  const onVerify = (file: File) =>
    run("Comprobando la copia…", async () => {
      setBackup(null)
      const files = await verifyBackup(userId, file)
      setBackup(files)
      return { ok: true, text: `Copia correcta: ${Object.keys(files).length} fotos intactas. Guárdala en un lugar seguro.` }
    })

  const onCompress = () =>
    run("Comprimiendo…", async () => {
      const { skipped, errors } = await compressAll(userId, backup!, onProgress)
      const done = readLog(userId)
      const text =
        `${done.length} fotos comprimidas: de ${mb(done.reduce((s, x) => s + x.before, 0))} a ${mb(done.reduce((s, x) => s + x.after, 0))}. ` +
        `${skipped} ya eran pequeñas y no se tocaron.`
      return errors.length > 0
        ? { ok: false, text: `${text} ${errors.length} fallaron y siguen con su original: ${errors.join("; ")}` }
        : { ok: true, text }
    })

  const onUndo = () =>
    run("Restaurando…", async () => {
      await undoAll(userId, onProgress)
      return { ok: true, text: "Todo volvió a las fotos originales." }
    })

  const onDelete = () => {
    if (!window.confirm(`Se borrarán ${log.length} originales de Supabase. Solo quedarán en tu copia. ¿Continuar?`)) return
    void run("Borrando originales…", async () => {
      const { deleted, kept } = await deleteOriginals(userId)
      setReviewed(false)
      return kept > 0
        ? { ok: false, text: `${deleted} originales borrados. ${kept} se conservaron porque su entrada cambió.` }
        : { ok: true, text: `Listo: ${deleted} originales borrados.` }
    })
  }

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4">
      <h1 className="text-2xl font-bold">Comprimir las fotos antiguas</h1>
      <p>{summary}</p>

      <div aria-live="polite" className="sticky top-0 z-10 space-y-2 bg-background py-2">
        {busy && (
          <>
            <p>{busy} No cierres esta página.</p>
            <Progress value={progress} />
          </>
        )}
        {message && (
          <p className={message.ok ? "rounded border border-green-600 p-3" : "rounded border border-red-600 p-3"}>{message.text}</p>
        )}
      </div>

      <Card>
        <CardHeader><CardTitle>1. Descargar la copia</CardTitle></CardHeader>
        <CardContent>
          <Button onClick={onDownload} disabled={!!busy || !hasFiles}>Descargar copia</Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>2. Comprobar la copia</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <label htmlFor="zip" className="block">Elige el archivo copia-fotos-diario.zip que acabas de descargar.</label>
          <input
            id="zip"
            type="file"
            accept=".zip"
            disabled={!!busy || !hasFiles}
            onChange={(e) => {
              const file = e.target.files?.[0]
              e.target.value = ""
              if (file) void onVerify(file)
            }}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>3. Comprimir</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <p>Las entradas pasan a usar la versión ligera. Los originales siguen guardados.</p>
          <p>
            <strong>Antes de empezar, cierren la app en todos los dispositivos</strong> y ábranla de nuevo al terminar. Una pestaña
            abierta desde antes todavía tiene las fotos anteriores.
          </p>
          <Button onClick={onCompress} disabled={!!busy || !backup}>Comprimir fotos</Button>
        </CardContent>
      </Card>

      {log.length > 0 && (
        <Card>
          <CardHeader><CardTitle>4. Revisar y terminar</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <ul className="space-y-4">
              {log.map((swap, i) => (
                <li key={swap.newPath} className="grid grid-cols-2 gap-2">
                  <figure>
                    {originalUrls[i] ? (
                      <img src={originalUrls[i]} loading="lazy" alt={`Original ${i + 1}`} className="h-64 w-full bg-muted object-contain" />
                    ) : (
                      <p className="flex h-64 items-center justify-center bg-muted p-4 text-center text-sm">Elige la copia en el paso 2 para comparar</p>
                    )}
                    <figcaption>Original, {mb(swap.before)}</figcaption>
                  </figure>
                  <figure>
                    <img src={lightUrls[i]} loading="lazy" alt={`Ligera ${i + 1}`} className="h-64 w-full bg-muted object-contain" />
                    <figcaption>Ligera, {mb(swap.after)}</figcaption>
                  </figure>
                </li>
              ))}
            </ul>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={reviewed} onChange={(e) => setReviewed(e.target.checked)} />
              Revisé las fotos, también en la app, y tengo la copia guardada
            </label>
            <div className="flex flex-wrap gap-2">
              <Button variant="destructive" onClick={onDelete} disabled={!!busy || !reviewed || !backup}>Borrar originales</Button>
              <Button variant="outline" onClick={onUndo} disabled={!!busy}>Deshacer todo</Button>
            </div>
          </CardContent>
        </Card>
      )}
    </main>
  )
}

export default function PhotoMigrationPage() {
  const { user, loading } = useAuth()
  if (loading) return <p className="p-4">Cargando…</p>
  return user ? <Tool key={user.id} userId={user.id} /> : <AuthForm />
}
