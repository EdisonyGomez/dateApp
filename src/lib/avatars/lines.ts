/** Lo que dicen los avatares por su cuenta. */

import { defineTexts } from "@/lib/i18n"

export const avatarLines = defineTexts({
  es: {
    me: ["¡Hola, tú!", "¿Me cambias el peinado?", "¡Cosquillas no!"],
    partner: ["¡Hola!", "¿Vamos por un café?", "¡Jajaja!"],
    howWasYourDay: "¿Cómo te fue hoy?",
    hushWriting: "Shhh, estoy escribiendo",
    isItForMe: "¿Es para mí?",
    greet: (name: string) => `Saludar a ${name}`,
  },
  en: {
    me: ["Hey, you!", "Want to change my hair?", "No tickling!"],
    partner: ["Hi there!", "Shall we get coffee?", "Hahaha!"],
    howWasYourDay: "How was your day?",
    hushWriting: "Shhh, I’m writing",
    isItForMe: "Is it for me?",
    greet: (name: string) => `Say hi to ${name}`,
  },
})
