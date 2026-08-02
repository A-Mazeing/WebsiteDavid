// -------- EINNAHMEN --------
const EINNAHMEN = [
  { id: "lohn_mann", label: "Lohn Mann" },
  { id: "lohn_frau", label: "Lohn Frau" },
  { id: "sonstige_einnahmen", label: "Sonstige" }
  // Neues Feld -> Hier Zeile ergänzen, z.B.:
];

// -------- AUSGABEN --------
const AUSGABEN = [
  { id: "strom", label: "Strom" },
  { id: "gas", label: "Gas" },

  // ---- Versicherungen mit anwählbaren Unterpunkten ----
  { id: "versicherungen", label: "Versicherungen", unterpunkte: [
      { id: "vers_haftpflicht", label: "Haftpflicht" },
      { id: "vers_hausrat",     label: "Hausratversicherung" },
      { id: "vers_kfz",         label: "KFZ-Versicherung" },
      { id: "vers_leben",       label: "Lebensversicherung" },
      { id: "vers_kranken",     label: "Krankenversicherung" },
      { id: "vers_rechts",      label: "Rechtsschutz" }
  ]},

  { id: "miete", label: "Miete" },
  { id: "kredite", label: "Kredite" },
  { id: "lebensmittel", label: "Lebensmittel" },
  { id: "hausrat", label: "Hausrat" },
  { id: "kfz", label: "KFZ" },
  { id: "sonstige_ausgaben", label: "Sonstige" }
];
