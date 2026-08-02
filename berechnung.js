function onChange() { berechne(); speichern(); }

function summiere(felder) {
  let summe = 0;
  felder.forEach(feld => {
    if (feld.unterpunkte) {
      summe += summeUntergruppe(feld);
    } else {
      const wert = parseFloat(document.getElementById(feld.id).value);
      if (!isNaN(wert)) summe += wert;
    }
  });
  return summe;
}

function summeUntergruppe(feld) {
  let s = 0;
  feld.unterpunkte.forEach(u => {
    const cb = document.getElementById(u.id + "_aktiv");
    if (cb && cb.checked) {
      const wert = parseFloat(document.getElementById(u.id).value);
      if (!isNaN(wert)) s += wert;
    }
  });
  return s;
}

function berechne() {
  const summeEinnahmen = summiere(EINNAHMEN);
  const summeAusgaben  = summiere(AUSGABEN);
  const saldo = summeEinnahmen - summeAusgaben;

  document.getElementById("summe-einnahmen").textContent = formatEuro(summeEinnahmen);
  document.getElementById("summe-ausgaben").textContent  = formatEuro(summeAusgaben);

  [...EINNAHMEN, ...AUSGABEN].forEach(feld => {
    if (feld.unterpunkte) {
      const el = document.getElementById(feld.id + "_summe");
      if (el) el.textContent = formatEuro(summeUntergruppe(feld));
    }
  });

  const saldoEl = document.getElementById("saldo");
  saldoEl.textContent = formatEuro(saldo);
  saldoEl.classList.toggle("negativ", saldo < 0);
  saldoEl.classList.toggle("positiv", saldo >= 0);

  aktualisiereDiagramm();
}

// Daten fürs Diagramm sammeln (nur Werte > 0)
function sammleDaten(felder) {
  const labels = [];
  const werte  = [];
  felder.forEach(feld => {
    const wert = feld.unterpunkte
      ? summeUntergruppe(feld)
      : parseFloat(document.getElementById(feld.id).value) || 0;
    if (wert > 0) { labels.push(feld.label); werte.push(wert); }
  });
  return { labels, werte };
}

function sammleAusgabenDaten()  { return sammleDaten(AUSGABEN); }
function sammleEinnahmenDaten() { return sammleDaten(EINNAHMEN); }