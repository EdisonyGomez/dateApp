/** Cómo se llaman las cosas del calendario: categorías, clima, festivos y repeticiones. */

import { defineTexts } from "@/lib/i18n"
import type { CategoryId } from "./eventCategory"
import type { HolidayId } from "./holidays"
import type { RecurrenceUnit } from "./recurrence"
import type { WeatherKey } from "./weather"

export const categoryNames = defineTexts<Record<CategoryId, string>>({
  es: {
    couple: "Pareja",
    personal: "Personal",
    work: "Trabajo",
    important: "Importante",
    birthday: "Cumpleaños",
    trip: "Viaje",
    anniversary: "Aniversario",
    study: "Estudio",
    health: "Salud",
    sports: "Deporte",
    break: "Descanso",
    volunteer: "Voluntariado",
  },
  en: {
    couple: "Couple",
    personal: "Personal",
    work: "Work",
    important: "Important",
    birthday: "Birthday",
    trip: "Trip",
    anniversary: "Anniversary",
    study: "Study",
    health: "Health",
    sports: "Sports",
    break: "Break",
    volunteer: "Volunteer",
  },
})

export const weatherNames = defineTexts<Record<WeatherKey, string>>({
  es: {
    clear: "Soleado",
    hot: "¡Calor!",
    rain: "Lluvia",
    storm: "Tormenta",
    clouds: "Nublado",
    snow: "Nieve",
    night: "Despejado",
    fog: "Niebla",
  },
  en: {
    clear: "Sunny",
    hot: "Hot!",
    rain: "Rain",
    storm: "Storm",
    clouds: "Cloudy",
    snow: "Snow",
    night: "Clear",
    fog: "Fog",
  },
})

interface RecurrenceWords {
  never: string
  daily: string
  monthly: string
  yearly: string
  weekdays: string
  /** `day` es el nombre completo del día de la semana */
  weekly(day: string): string
  every(count: number, unit: RecurrenceUnit): string
  on(days: string[]): string
  until(day: string): string
  times(count: number): string
}

const plural = (count: number, one: string, many = `${one}s`) => (count === 1 ? one : `${count} ${many}`)

const UNITS_ES: Record<RecurrenceUnit, [string, string]> = {
  day: ["día", "días"],
  week: ["semana", "semanas"],
  month: ["mes", "meses"],
  year: ["año", "años"],
}

export const recurrenceWords = defineTexts<RecurrenceWords>({
  es: {
    never: "No se repite",
    daily: "Todos los días",
    monthly: "Todos los meses",
    yearly: "Todos los años",
    weekdays: "De lunes a viernes",
    // lunes, martes… no cambian en plural; sábado y domingo sí
    weekly: (day) => `Todos los ${day.endsWith("s") ? day : `${day}s`}`,
    every: (count, unit) => `Cada ${plural(count, ...UNITS_ES[unit])}`,
    on: (days) => ` (${days.join(", ")})`,
    until: (day) => `, hasta el ${day}`,
    times: (count) => (count === 1 ? ", 1 vez" : `, ${count} veces`),
  },
  en: {
    never: "Doesn’t repeat",
    daily: "Every day",
    monthly: "Every month",
    yearly: "Every year",
    weekdays: "Every weekday (Mon–Fri)",
    weekly: (day) => `Every ${day}`,
    every: (count, unit) => `Every ${plural(count, unit)}`,
    on: (days) => ` (${days.join(", ")})`,
    until: (day) => `, until ${day}`,
    times: (count) => (count === 1 ? ", once" : `, ${count} times`),
  },
})

/** [nombre, qué se celebra] */
export const holidayTexts = defineTexts<Record<HolidayId, [string, string]>>({
  es: {
    newYear: ["Año Nuevo", "El primer día del año."],
    mlk: ["Día de Martin Luther King Jr.", "Honra al líder de los derechos civiles Martin Luther King Jr."],
    presidents: [
      "Día de los Presidentes",
      "Celebra a los presidentes de EE. UU.; empezó por el cumpleaños de George Washington.",
    ],
    memorial: ["Día de los Caídos", "Honra a los militares estadounidenses que murieron en servicio."],
    juneteenth: ["Juneteenth", "Conmemora el fin de la esclavitud en Estados Unidos en 1865."],
    usIndependence: ["Día de la Independencia", "Celebra la Declaración de Independencia de 1776."],
    usLabor: ["Día del Trabajo", "Honra al movimiento obrero estadounidense y a sus trabajadores."],
    columbus: ["Día de Colón", "Recuerda la llegada de Colón a América en 1492."],
    veterans: ["Día de los Veteranos", "Honra a quienes han servido en las fuerzas armadas de EE. UU."],
    thanksgiving: ["Día de Acción de Gracias", "Un día de gratitud y de reunión familiar, desde 1621."],
    christmas: ["Navidad", "La celebración cristiana del nacimiento de Jesús."],
    epiphany: ["Día de los Reyes Magos", "La visita de los tres Reyes Magos al niño Jesús."],
    saintJoseph: ["Día de San José", "Fiesta de San José, esposo de María."],
    maundyThursday: ["Jueves Santo", "Conmemora la Última Cena de Jesús."],
    goodFriday: ["Viernes Santo", "Recuerda la crucifixión de Jesús."],
    labor: ["Día del Trabajo", "Día internacional de los trabajadores."],
    ascension: ["Ascensión del Señor", "Celebra la ascensión de Jesús al cielo."],
    corpusChristi: ["Corpus Christi", "Honra el cuerpo de Cristo en la Eucaristía."],
    sacredHeart: ["Sagrado Corazón", "Devoción al Sagrado Corazón de Jesús."],
    peterAndPaul: ["San Pedro y San Pablo", "Fiesta de los apóstoles Pedro y Pablo."],
    coIndependence: ["Día de la Independencia", "Celebra el grito de independencia de Colombia en 1810."],
    boyaca: ["Batalla de Boyacá", "La batalla decisiva de 1819 que selló la independencia."],
    assumption: ["Asunción de la Virgen", "Celebra la asunción de la Virgen María al cielo."],
    diversity: ["Día de la Diversidad Étnica y Cultural", "Celebra la diversidad cultural; antes se llamaba Día de la Raza."],
    allSaints: ["Todos los Santos", "Honra a todos los santos de la Iglesia."],
    cartagena: ["Independencia de Cartagena", "Celebra la independencia de Cartagena en 1811."],
    immaculate: ["Inmaculada Concepción", "Celebra la concepción de María sin pecado original."],
  },
  en: {
    newYear: ["New Year’s Day", "The first day of the year."],
    mlk: ["Martin Luther King Jr. Day", "Honors the civil rights leader Dr. Martin Luther King Jr."],
    presidents: ["Presidents’ Day", "Celebrates U.S. presidents, originally George Washington’s birthday."],
    memorial: ["Memorial Day", "Honors the military personnel who died while serving."],
    juneteenth: ["Juneteenth", "Commemorates the end of slavery in the United States in 1865."],
    usIndependence: ["Independence Day", "Celebrates the Declaration of Independence in 1776."],
    usLabor: ["Labor Day", "Honors the American labor movement and its workers."],
    columbus: ["Columbus Day", "Marks Columbus’s arrival in the Americas in 1492."],
    veterans: ["Veterans Day", "Honors everyone who has served in the U.S. armed forces."],
    thanksgiving: ["Thanksgiving Day", "A day of gratitude and family gatherings, dating back to 1621."],
    christmas: ["Christmas Day", "Christian holiday celebrating the birth of Jesus."],
    epiphany: ["Epiphany", "The visit of the Three Kings to the baby Jesus."],
    saintJoseph: ["Saint Joseph’s Day", "Feast of Saint Joseph, the husband of Mary."],
    maundyThursday: ["Maundy Thursday", "Commemorates the Last Supper of Jesus."],
    goodFriday: ["Good Friday", "Marks the crucifixion of Jesus."],
    labor: ["Labor Day", "International Workers’ Day."],
    ascension: ["Ascension Day", "Celebrates the ascension of Jesus into heaven."],
    corpusChristi: ["Corpus Christi", "Honors the body of Christ in the Eucharist."],
    sacredHeart: ["Sacred Heart", "Devotion to the Sacred Heart of Jesus."],
    peterAndPaul: ["Saint Peter and Saint Paul", "Feast of the apostles Peter and Paul."],
    coIndependence: ["Independence Day", "Celebrates Colombia’s declaration of independence in 1810."],
    boyaca: ["Battle of Boyacá", "Marks the decisive 1819 battle that sealed independence."],
    assumption: ["Assumption of Mary", "Celebrates the Virgin Mary’s assumption into heaven."],
    diversity: ["Ethnic and Cultural Diversity Day", "Celebrates cultural diversity; it used to be Columbus Day."],
    allSaints: ["All Saints’ Day", "Honors all the saints of the church."],
    cartagena: ["Independence of Cartagena", "Celebrates Cartagena’s independence in 1811."],
    immaculate: ["Immaculate Conception", "Celebrates Mary’s conception free from original sin."],
  },
})
