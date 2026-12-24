import { deviceSetting } from "@/lib/deviceSetting"

/** Pausar lo que se mueve solo, aunque el teléfono no lo pida. */
export const motionSetting = deviceSetting<"on" | "off">("motion", (saved) => (saved === "off" ? "off" : "on"))
