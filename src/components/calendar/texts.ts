/** Los textos del calendario compartido, sus avisos y la conexión con Google. */

import { defineTexts } from "@/lib/i18n"

interface CalendarWords {
  title: string
  loading: string
  views: Record<"month" | "week" | "day" | "agenda", string>
  today: string
  tomorrow: string
  thisWeek: string
  previous: string
  next: string
  add: string
  /** en la barra, donde hay menos espacio */
  addShort: string
  addThisDay: string
  boardHint: string
  /** cuánto falta para ese día; negativo = ya pasó */
  countdown(days: number): string
  newInBoard: string
  you: string
  someone: string
  holidayOf: Record<"CO" | "US", string>
  events(count: number): string

  upcoming: string
  nothingUpcoming: string
  nothingAhead: string
  nothingThatDay: string
  allDay: string
  noTime: string
  repeats: string
  /** null = sin recordatorio */
  reminder(minutes: number | null): string
  onlyFor(name: string): string
  forBoth: string
  completeTask: string
  details: string
  markDone: string
  undo: string
  edit: string
  remove: string

  close: string
  confirmDelete(title: string): string
  confirmDeleteHint: string
  keep: string
  deleteSeries: string
  deleteSeriesHint(title: string): string
  /** [opción, qué hace] */
  deleteModes: Record<"this" | "future" | "all", [string, string]>

  newPlan: string
  newTask: string
  editPlan: string
  editTask: string
  cancel: string
  event: string
  task: string
  titleLabel: string
  planTitle: string
  taskTitle: string
  start: string
  time: string
  end: string
  endTime: string
  reminderLabel: string
  category: string
  location: string
  locationExample: string
  description: string
  descriptionHint: string
  who: string
  justMe: string
  together: string
  saving: string
  saveChanges: string
  savePlan: string
  saveTask: string
  missing: string
  endBeforeStart: string

  repeat: string
  repeatWeekly: string
  repeatCustom: string
  repeatEvery: string
  units: Record<"day" | "week" | "month" | "year", string>
  repeatOn: string
  ends: string
  endsNever: string
  endsOn: string
  endsAfter: string
  endsTimes: string

  signInFirst: string
  createFailed: string
  planCreated: string
  taskCreated: string
  saveFailed: string
  saved: string
  deleteFailed: string
  deleted: string
  futureDeleted: string
  taskFailed: string
  partnerAdded(name: string | undefined, isTask: boolean): string
  taskReminder: string
  eventReminder: string

  notifications: string
  notificationsOn: string
  enableNotifications: string
  pushUnsupported: string
  pushNotReady: string
  pushDenied: string
  pushEnabled: string
  pushDisabled: string

  google: {
    connect: string
    reconnect: string
    expired: string
    sync(email: string | null | undefined): string
    synced(sent: number, received: number): string
    upToDate: string
    expiredHint: string
    syncFailed: string
    connected: string
    sent(count: number): string
    connectFailed: string
    notReady: string
  }
}

export const calendarTexts = defineTexts<CalendarWords>({
  es: {
    title: "Nuestro calendario",
    loading: "Cargando el calendario…",
    views: { month: "Mes", week: "Semana", day: "Día", agenda: "Agenda" },
    today: "Hoy",
    tomorrow: "Mañana",
    thisWeek: "Esta semana",
    previous: "Anterior",
    next: "Siguiente",
    add: "Agregar plan o tarea",
    addShort: "Agregar plan",
    addThisDay: "Agregar en este día",
    boardHint: "Con las flechas cambias de día; con AvPág y RePág, de mes.",
    countdown: (days) => {
      if (days === 0) return "¡Es hoy!"
      if (days === 1) return "¡Es mañana!"
      if (days === -1) return "Fue ayer"
      return days > 0 ? `Faltan ${days} días` : `Hace ${-days} días`
    },
    newInBoard: "¡Ya está en el calendario!",
    you: "Tú",
    someone: "Alguien",
    holidayOf: { CO: "Festivo en Colombia", US: "Festivo en EE. UU." },
    events: (count) => (count === 1 ? "1 evento" : `${count} eventos`),

    upcoming: "Próximos planes y tareas",
    nothingUpcoming: "No hay nada próximo. ¡Agrega un plan o una tarea!",
    nothingAhead: "No hay nada programado. ¡Agrega un plan o una tarea!",
    nothingThatDay: "Nada este día. ¡Agrega un plan o una tarea!",
    allDay: "Todo el día",
    noTime: "Sin hora",
    repeats: "Se repite",
    reminder: (minutes) => {
      if (minutes === null) return "Sin recordatorio"
      if (minutes === 0) return "A la hora del evento"
      if (minutes === 60) return "1 hora antes"
      if (minutes === 1440) return "1 día antes"
      return `${minutes} min antes`
    },
    onlyFor: (name) => `${name} (individual)`,
    forBoth: "Para los dos",
    completeTask: "Completar la tarea",
    details: "Detalles del plan",
    markDone: "Marcar como hecha",
    undo: "Deshacer",
    edit: "Editar",
    remove: "Eliminar",

    close: "Cerrar",
    confirmDelete: (title) => `¿Eliminar “${title}”?`,
    confirmDeleteHint: "Se borra del calendario de los dos y no se puede recuperar.",
    keep: "Conservar",
    deleteSeries: "Eliminar evento que se repite",
    deleteSeriesHint: (title) => `“${title}” se repite. ¿Qué quieres eliminar?`,
    deleteModes: {
      this: ["Solo este", "Elimina únicamente el de este día"],
      future: ["Este y los siguientes", "Elimina este y todos los que vienen después"],
      all: ["Todos", "Elimina la serie completa"],
    },

    newPlan: "Nuevo plan",
    newTask: "Nueva tarea",
    editPlan: "Editar plan",
    editTask: "Editar tarea",
    cancel: "Cancelar",
    event: "Evento",
    task: "Tarea",
    titleLabel: "Título",
    planTitle: "Cena, cine, viaje…",
    taskTitle: "¿Qué hay que hacer?",
    start: "Inicio *",
    time: "Hora",
    end: "Fin (opcional)",
    endTime: "Hora de fin",
    reminderLabel: "Recordatorio",
    category: "Categoría",
    location: "Lugar",
    locationExample: "Restaurante, casa, parque…",
    description: "Descripción",
    descriptionHint: "Detalles…",
    who: "¿Para quién es?",
    justMe: "Solo yo",
    together: "Juntos",
    saving: "Guardando…",
    saveChanges: "Guardar cambios",
    savePlan: "Guardar plan",
    saveTask: "Guardar tarea",
    missing: "Agrega al menos un título y una fecha",
    endBeforeStart: "La fecha de fin no puede ser anterior al inicio",

    repeat: "Repetir",
    repeatWeekly: "Todas las semanas",
    repeatCustom: "Personalizado…",
    repeatEvery: "Repetir cada",
    units: { day: "días", week: "semanas", month: "meses", year: "años" },
    repeatOn: "Qué días",
    ends: "Termina",
    endsNever: "Nunca",
    endsOn: "El",
    endsAfter: "Después de",
    endsTimes: "veces",

    signInFirst: "Primero inicia sesión",
    createFailed: "No se pudo crear. Revisa tu conexión e inténtalo de nuevo.",
    planCreated: "¡Plan creado!",
    taskCreated: "¡Tarea creada!",
    saveFailed: "No se pudieron guardar los cambios. Inténtalo de nuevo.",
    saved: "¡Cambios guardados!",
    deleteFailed: "No se pudo eliminar. Inténtalo de nuevo.",
    deleted: "Eliminado",
    futureDeleted: "Se eliminaron este y los siguientes",
    taskFailed: "No se pudo actualizar la tarea",
    partnerAdded: (name, isTask) => `${name || "Tu pareja"} agregó ${isTask ? "una tarea" : "un plan"} 💕`,
    taskReminder: "Recordatorio de tarea",
    eventReminder: "Recordatorio de evento",

    notifications: "Notificaciones",
    notificationsOn: "Notificaciones activadas",
    enableNotifications: "Activar notificaciones",
    pushUnsupported: "Este dispositivo no admite notificaciones",
    pushNotReady: "Las notificaciones todavía no están configuradas",
    pushDenied: "No diste permiso para las notificaciones",
    pushEnabled: "Notificaciones activadas 🎉",
    pushDisabled: "Notificaciones desactivadas",

    google: {
      connect: "Conectar Google Calendar",
      reconnect: "Reconectar Google Calendar",
      expired: "La conexión venció: reconectar Google Calendar",
      sync: (email) => `Sincronizar con Google Calendar${email ? ` (${email})` : ""}`,
      synced: (sent, received) => `Sincronizado: ${sent} enviados, ${received} recibidos`,
      upToDate: "Todo al día con Google Calendar",
      expiredHint: "La conexión con Google Calendar venció. Toca el ícono de Google para reconectar.",
      syncFailed: "Falló la sincronización con Google",
      connected: "Google Calendar conectado 💕",
      sent: (count) => `${count === 1 ? "1 evento enviado" : `${count} eventos enviados`} a Google Calendar`,
      connectFailed: "No se pudo conectar Google Calendar",
      notReady: "La conexión con Google todavía no está configurada",
    },
  },
  en: {
    title: "Our calendar",
    loading: "Loading the calendar…",
    views: { month: "Month", week: "Week", day: "Day", agenda: "Agenda" },
    today: "Today",
    tomorrow: "Tomorrow",
    thisWeek: "This week",
    previous: "Previous",
    next: "Next",
    add: "Add plan or task",
    addShort: "Add plan",
    addThisDay: "Add on this day",
    boardHint: "Arrow keys change the day; Page Up and Page Down change the month.",
    countdown: (days) => {
      if (days === 0) return "It’s today!"
      if (days === 1) return "It’s tomorrow!"
      if (days === -1) return "It was yesterday"
      return days > 0 ? `${days} days to go` : `${-days} days ago`
    },
    newInBoard: "It’s on the calendar!",
    you: "You",
    someone: "Someone",
    holidayOf: { CO: "Holiday in Colombia", US: "Holiday in the US" },
    events: (count) => (count === 1 ? "1 event" : `${count} events`),

    upcoming: "Upcoming plans and tasks",
    nothingUpcoming: "Nothing coming up. Add a plan or a task!",
    nothingAhead: "Nothing scheduled ahead. Add a plan or a task!",
    nothingThatDay: "Nothing this day. Add a plan or a task!",
    allDay: "All day",
    noTime: "No time",
    repeats: "Repeats",
    reminder: (minutes) => {
      if (minutes === null) return "No reminder"
      if (minutes === 0) return "At the time of the event"
      if (minutes === 60) return "1 hour before"
      if (minutes === 1440) return "1 day before"
      return `${minutes} min before`
    },
    onlyFor: (name) => `${name} (individual)`,
    forBoth: "For both of you",
    completeTask: "Complete the task",
    details: "Plan details",
    markDone: "Mark as done",
    undo: "Undo",
    edit: "Edit",
    remove: "Delete",

    close: "Close",
    confirmDelete: (title) => `Delete “${title}”?`,
    confirmDeleteHint: "It’s removed from both of your calendars and can’t be recovered.",
    keep: "Keep it",
    deleteSeries: "Delete repeating event",
    deleteSeriesHint: (title) => `“${title}” repeats. What would you like to delete?`,
    deleteModes: {
      this: ["Only this one", "Deletes just the one on this day"],
      future: ["This and the following ones", "Deletes this one and every one after it"],
      all: ["All of them", "Deletes the whole series"],
    },

    newPlan: "New plan",
    newTask: "New task",
    editPlan: "Edit plan",
    editTask: "Edit task",
    cancel: "Cancel",
    event: "Event",
    task: "Task",
    titleLabel: "Title",
    planTitle: "Dinner, movies, a trip…",
    taskTitle: "What needs to be done?",
    start: "Start *",
    time: "Time",
    end: "End (optional)",
    endTime: "End time",
    reminderLabel: "Reminder",
    category: "Category",
    location: "Location",
    locationExample: "Restaurant, home, park…",
    description: "Description",
    descriptionHint: "Details…",
    who: "Who’s it for?",
    justMe: "Just me",
    together: "Together",
    saving: "Saving…",
    saveChanges: "Save changes",
    savePlan: "Save plan",
    saveTask: "Save task",
    missing: "Add at least a title and a date",
    endBeforeStart: "The end date can’t be before the start",

    repeat: "Repeat",
    repeatWeekly: "Every week",
    repeatCustom: "Custom…",
    repeatEvery: "Repeat every",
    units: { day: "days", week: "weeks", month: "months", year: "years" },
    repeatOn: "On which days",
    ends: "Ends",
    endsNever: "Never",
    endsOn: "On",
    endsAfter: "After",
    endsTimes: "times",

    signInFirst: "Sign in first",
    createFailed: "It couldn’t be created. Check your connection and try again.",
    planCreated: "Plan created!",
    taskCreated: "Task created!",
    saveFailed: "The changes couldn’t be saved. Try again.",
    saved: "Changes saved!",
    deleteFailed: "It couldn’t be deleted. Try again.",
    deleted: "Deleted",
    futureDeleted: "This one and the following ones were deleted",
    taskFailed: "The task couldn’t be updated",
    partnerAdded: (name, isTask) => `${name || "Your partner"} added a ${isTask ? "task" : "plan"} 💕`,
    taskReminder: "Task reminder",
    eventReminder: "Event reminder",

    notifications: "Notifications",
    notificationsOn: "Notifications on",
    enableNotifications: "Turn on notifications",
    pushUnsupported: "This device doesn’t support notifications",
    pushNotReady: "Notifications aren’t set up yet",
    pushDenied: "You didn’t allow notifications",
    pushEnabled: "Notifications on 🎉",
    pushDisabled: "Notifications off",

    google: {
      connect: "Connect Google Calendar",
      reconnect: "Reconnect Google Calendar",
      expired: "The connection expired: reconnect Google Calendar",
      sync: (email) => `Sync with Google Calendar${email ? ` (${email})` : ""}`,
      synced: (sent, received) => `Synced: ${sent} sent, ${received} received`,
      upToDate: "Google Calendar is up to date",
      expiredHint: "Your Google Calendar connection expired. Tap the Google icon to reconnect.",
      syncFailed: "Syncing with Google failed",
      connected: "Google Calendar connected 💕",
      sent: (count) => `${count === 1 ? "1 event" : `${count} events`} sent to Google Calendar`,
      connectFailed: "Google Calendar couldn’t be connected",
      notReady: "The Google connection isn’t set up yet",
    },
  },
})
