import { describe, expect, it } from "vitest"
import { reminderMessage } from "./message.ts"

const plan = { id: "p1", title: "Cena", is_task: false, all_day: false, time: "19:30" }

describe("recordatorio", () => {
  it("de un plan: dice la hora", () => {
    expect(reminderMessage(plan, "2026-12-24", "es")).toMatchObject({
      title: "⏰ Cena",
      body: "Recordatorio · 19:30",
      actions: [],
    })
    expect(reminderMessage(plan, "2026-12-24", "en").body).toBe("Reminder · 19:30")
    expect(reminderMessage({ ...plan, all_day: true }, "2026-12-24", "es").body).toBe("Recordatorio")
  })

  it("de una tarea: se puede completar desde el aviso", () => {
    const task = { ...plan, is_task: true }
    expect(reminderMessage(task, "2026-12-24", "es")).toMatchObject({
      body: "Es hora de tu tarea",
      actions: [{ action: "complete", title: "✓ Hecha" }],
      data: { plan_id: "p1", date: "2026-12-24", is_task: true },
    })
    expect(reminderMessage(task, "2026-12-24", "en").actions).toEqual([{ action: "complete", title: "✓ Done" }])
  })

  it("cada día de un plan que se repite avisa por su cuenta", () => {
    expect(reminderMessage(plan, "2026-12-24", "es").tag).not.toBe(reminderMessage(plan, "2026-12-25", "es").tag)
  })
})
