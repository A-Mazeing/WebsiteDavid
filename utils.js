const STORAGE_KEY = "haushaltsrechner_werte";
let ausgabenChart = null;
let einnahmenChart = null;
let vergleichChart = null;
function formatEuro(wert) {
  return wert.toLocaleString("de-DE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }) + " €";
}

// Erzeugt für beliebig viele Kategorien unterscheidbare Farben
function erzeugeFarben(anzahl) {
  const farben = [];
  for (let i = 0; i < anzahl; i++) {
    const hue = Math.round((360 / Math.max(anzahl, 1)) * i);
    farben.push(`hsl(${hue}, 70%, 55%)`);
  }
  return farben;
}
