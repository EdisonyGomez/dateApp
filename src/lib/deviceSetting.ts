/** Preferencias que se quedan en este dispositivo y a las que la pantalla se puede suscribir. */

export interface Setting<T> {
  get(): T
  set(value: T): void
  subscribe(onChange: () => void): () => void
}

type Drawer = Pick<Storage, "getItem" | "setItem">

/** @param read decide el valor a partir de lo guardado, que puede faltar o venir mal */
export function deviceSetting<T extends string>(
  key: string,
  read: (saved: string | null) => T,
  storage: () => Drawer = () => localStorage,
): Setting<T> {
  const listeners = new Set<() => void>()
  let value: T | undefined

  const get = () => {
    if (value !== undefined) return value
    let saved: string | null = null
    try {
      saved = storage().getItem(key)
    } catch {
      // hay navegadores que no dejan leer nada en modo privado
    }
    return (value = read(saved))
  }

  return {
    get,
    set(next) {
      if (next === get()) return
      value = next
      try {
        storage().setItem(key, next)
      } catch {
        // sin permiso para guardar, dura lo que la app esté abierta
      }
      listeners.forEach((listener) => listener())
    },
    subscribe(onChange) {
      listeners.add(onChange)
      return () => void listeners.delete(onChange)
    },
  }
}
