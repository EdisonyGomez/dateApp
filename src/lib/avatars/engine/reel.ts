/** Rueda una escena a la vez: empezar una corta la que estuviera en curso. */

import type { Take } from "./scenes"

class Cut extends Error {}

export class Reel {
  #current = 0

  /** Se cumple con `true` si la escena llegó al final, o `false` si otra la cortó. */
  async play(scene: (take: Take) => Promise<void>): Promise<boolean> {
    const mine = ++this.#current
    const until = async <T>(event: Promise<T>): Promise<T> => {
      const result = await event
      if (mine !== this.#current) throw new Cut()
      return result
    }
    const take: Take = {
      until,
      pause: (seconds) => until(new Promise((resolve) => setTimeout(resolve, seconds * 1000))),
      later: (seconds, action) => void setTimeout(() => mine === this.#current && action(), seconds * 1000),
    }
    try {
      await scene(take)
      return mine === this.#current
    } catch (error) {
      if (error instanceof Cut) return false
      throw error
    }
  }

  cut() {
    this.#current++
  }
}
