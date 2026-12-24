import { describe, expect, it, vi } from "vitest"
import { deviceSetting } from "./deviceSetting"

const drawer = (saved: Record<string, string> = {}) => ({
  saved,
  getItem: (key: string) => saved[key] ?? null,
  setItem: (key: string, value: string) => void (saved[key] = value),
})
const size = (saved: string | null) => (saved === "grande" ? "grande" : "normal")

describe("deviceSetting: preferencias que se quedan en el teléfono", () => {
  it("arranca con lo guardado, o con lo que decida quien la lee", () => {
    expect(deviceSetting("letra", size, () => drawer({ letra: "grande" })).get()).toBe("grande")
    expect(deviceSetting("letra", size, () => drawer()).get()).toBe("normal")
  })

  it("al cambiarla se guarda y avisa a quien la esté usando", () => {
    const storage = drawer()
    const setting = deviceSetting("letra", size, () => storage)
    const listener = vi.fn()
    const stop = setting.subscribe(listener)
    setting.set("grande")
    expect(setting.get()).toBe("grande")
    expect(storage.saved).toEqual({ letra: "grande" })
    setting.set("grande")
    expect(listener).toHaveBeenCalledTimes(1)
    stop()
    setting.set("normal")
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it("si el navegador no deja guardar, igual funciona mientras la app esté abierta", () => {
    const setting = deviceSetting("letra", size, () => {
      throw new Error("bloqueado")
    })
    expect(setting.get()).toBe("normal")
    setting.set("grande")
    expect(setting.get()).toBe("grande")
  })
})
