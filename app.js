// ==========================================================
//  Haushaltsrechner – gesamte Logik
//  Benötigt: config.js (EINNAHMEN, AUSGABEN),
//            jsPDF und Chart.js (per CDN in index.html)
// ==========================================================
const STORAGE_KEY = "haushaltsrechner_werte";
let ausgabenChart = null;   // hält das Chart-Objekt

function erzeugeFarben(anzahl) {
  const farben = [];
  for (let i = 0; i < anzahl; i++) {
    const hue = Math.round((360 / anzahl) * i);   // gleichmäßig über den Farbkreis
    farben.push(`hsl(${hue}, 70%, 55%)`);
  }
  return farben;
}

// ---------- Hilfsfunktion ----------
function formatEuro(wert) {
  return wert.toLocaleString("de-DE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }) + " €";
}

function onChange() { berechne(); speichern(); }

// ---------- normales Feld ----------
function erstelleZeile(feld) {
  const zeile = document.createElement("div");
  zeile.className = "feld-zeile";

  const label = document.createElement("label");
  label.setAttribute("for", feld.id);
  label.textContent = feld.label;

  const input = document.createElement("input");
  input.type = "number";
  input.id = feld.id;
  input.step = "0.01";
  input.min = "0";
  input.placeholder = "0,00";
  input.addEventListener("input", onChange);

  zeile.appendChild(label);
  zeile.appendChild(input);
  return zeile;
}

// ---------- Feld mit anwählbaren Unterpunkten ----------
function erstelleGruppe(feld) {
  const gruppe = document.createElement("div");
  gruppe.className = "feld-gruppe";

  const titel = document.createElement("div");
  titel.className = "gruppe-titel";
  const titelText = document.createElement("span");
  titelText.textContent = feld.label;
  const gruppeSumme = document.createElement("strong");
  gruppeSumme.id = feld.id + "_summe";
  gruppeSumme.textContent = "0,00 €";
  titel.appendChild(titelText);
  titel.appendChild(gruppeSumme);
  gruppe.appendChild(titel);

  feld.unterpunkte.forEach(u => {
    const zeile = document.createElement("div");
    zeile.className = "unter-zeile";

    const links = document.createElement("label");
    links.className = "unter-check";
    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.id = u.id + "_aktiv";
    const cbText = document.createElement("span");
    cbText.textContent = u.label;
    links.appendChild(cb);
    links.appendChild(cbText);

    const input = document.createElement("input");
    input.type = "number";
    input.id = u.id;
    input.step = "0.01";
    input.min = "0";
    input.placeholder = "0,00";
    input.className = "unter-input";
    input.disabled = true;      // erst nach Anwahl aktiv

    cb.addEventListener("change", () => {
      setzeAktiv(input, cb.checked);
      if (!cb.checked) input.value = "";
      onChange();
    });
    input.addEventListener("input", onChange);

    zeile.appendChild(links);
    zeile.appendChild(input);
    gruppe.appendChild(zeile);
  });

  return gruppe;
}

// Eingabefeld sichtbar/unsichtbar schalten
function setzeAktiv(input, aktiv) {
  input.disabled = !aktiv;
  input.classList.toggle("versteckt", !aktiv);
}

function erstelleFelder(felder, containerId) {
  const container = document.getElementById(containerId);
  felder.forEach(feld => {
    if (feld.unterpunkte) {
      container.appendChild(erstelleGruppe(feld));
    } else {
      container.appendChild(erstelleZeile(feld));
    }
    // Anfangszustand: Unterfelder ausblenden
    if (feld.unterpunkte) {
      feld.unterpunkte.forEach(u =>
        setzeAktiv(document.getElementById(u.id), false)
      );
    }
  });
}

// ---------- Summen ----------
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
  const summeAusgaben = summiere(AUSGABEN);
  const saldo = summeEinnahmen - summeAusgaben;

  document.getElementById("summe-einnahmen").textContent = formatEuro(summeEinnahmen);
  document.getElementById("summe-ausgaben").textContent = formatEuro(summeAusgaben);

  // Zwischensummen der Untergruppen aktualisieren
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

// ---------- KREISDIAGRAMM der Ausgaben ----------
function sammleAusgabenDaten() {
  const labels = [];
  const werte = [];
  AUSGABEN.forEach(feld => {
    let wert;
    if (feld.unterpunkte) {
      wert = summeUntergruppe(feld);   // Versicherungen zusammengefasst
    } else {
      wert = parseFloat(document.getElementById(feld.id).value) || 0;
    }
    if (wert > 0) {
      labels.push(feld.label);
      werte.push(wert);
    }
  });
  return { labels, werte };
}

function aktualisiereDiagramm() {
  const { labels, werte } = sammleAusgabenDaten();
  const leer = document.getElementById("diagramm-leer");
  const wrapper = document.querySelector(".diagramm-wrapper");

    const farben = erzeugeFarben(werte.length);


  // Wenn keine Ausgaben: Hinweis zeigen, Diagramm ausblenden
  if (werte.length === 0) {
    leer.style.display = "block";
    wrapper.style.display = "none";
    if (ausgabenChart) { ausgabenChart.destroy(); ausgabenChart = null; }
    return;
  }
  leer.style.display = "none";
  wrapper.style.display = "block";

  if (ausgabenChart) {
    ausgabenChart.data.labels = labels;
    ausgabenChart.data.datasets[0].data = werte;
    ausgabenChart.data.datasets[0].backgroundColor = farben;  // <-- diese Zeile ergänzen
    ausgabenChart.update();
  } else {
    const ctx = document.getElementById("ausgaben-chart").getContext("2d");
    ausgabenChart = new Chart(ctx, {
      type: "pie",
      data: {
        labels: labels,
        datasets: [{
          data: werte,
          backgroundColor: farben,
          borderColor: "#fff",
          borderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: "bottom" },
          tooltip: {
            callbacks: {
              label: function(context) {
                const wert = context.parsed;
                const gesamt = context.dataset.data.reduce((a, b) => a + b, 0);
                const prozent = gesamt ? ((wert / gesamt) * 100).toFixed(1) : 0;
                return context.label + ": " + formatEuro(wert) + " (" + prozent + "%)";
              }
            }
          }
        }
      }
    });
  }
}

// ---------- SPEICHERN ----------
function speichern() {
  const daten = {};
  [...EINNAHMEN, ...AUSGABEN].forEach(feld => {
    if (feld.unterpunkte) {
      feld.unterpunkte.forEach(u => {
        daten[u.id] = document.getElementById(u.id).value;
        daten[u.id + "_aktiv"] = document.getElementById(u.id + "_aktiv").checked;
      });
    } else {
      daten[feld.id] = document.getElementById(feld.id).value;
    }
  });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(daten));

  const hinweis = document.getElementById("speicher-hinweis");
  hinweis.textContent = "✓ Automatisch gespeichert";
  clearTimeout(window._hinweisTimer);
  window._hinweisTimer = setTimeout(() => hinweis.textContent = "", 2000);
}

// ---------- LADEN ----------
function laden() {
  const gespeichert = localStorage.getItem(STORAGE_KEY);
  if (!gespeichert) return;
  try {
    const daten = JSON.parse(gespeichert);
    [...EINNAHMEN, ...AUSGABEN].forEach(feld => {
      if (feld.unterpunkte) {
        feld.unterpunkte.forEach(u => {
          const cb = document.getElementById(u.id + "_aktiv");
          const input = document.getElementById(u.id);
          if (daten[u.id + "_aktiv"]) {
            cb.checked = true;
            setzeAktiv(input, true);
          }
          if (daten[u.id] !== undefined) input.value = daten[u.id];
        });
      } else {
        if (daten[feld.id] !== undefined) {
          document.getElementById(feld.id).value = daten[feld.id];
        }
      }
    });
  } catch (e) {
    console.warn("Gespeicherte Daten konnten nicht gelesen werden.", e);
  }
}

// ---------- ZURÜCKSETZEN ----------
function zuruecksetzen() {
  if (!confirm("Wirklich alle Eingaben löschen?")) return;
  [...EINNAHMEN, ...AUSGABEN].forEach(feld => {
    if (feld.unterpunkte) {
      feld.unterpunkte.forEach(u => {
        const cb = document.getElementById(u.id + "_aktiv");
        const input = document.getElementById(u.id);
        cb.checked = false;
        input.value = "";
        setzeAktiv(input, false);
      });
    } else {
      document.getElementById(feld.id).value = "";
    }
  });
  localStorage.removeItem(STORAGE_KEY);
  berechne();
}

// ---------- PDF-EXPORT ----------
function druckeFelder(doc, felder, y) {
  doc.setFontSize(11);
  felder.forEach(feld => {
    if (y > 270) { doc.addPage(); y = 20; }
    if (feld.unterpunkte) {
      doc.setFont(undefined, "bold");
      doc.text(feld.label, 16, y);
      doc.text(formatEuro(summeUntergruppe(feld)), 190, y, { align: "right" });
      doc.setFont(undefined, "normal");
      y += 7;
      feld.unterpunkte.forEach(u => {
        const cb = document.getElementById(u.id + "_aktiv");
        if (cb && cb.checked) {
          if (y > 270) { doc.addPage(); y = 20; }
          const wert = parseFloat(document.getElementById(u.id).value) || 0;
          doc.setTextColor(90);
          doc.text("- " + u.label, 22, y);
          doc.text(formatEuro(wert), 190, y, { align: "right" });
          doc.setTextColor(0);
          y += 7;
        }
      });
    } else {
      const wert = parseFloat(document.getElementById(feld.id).value) || 0;
      doc.text(feld.label, 16, y);
      doc.text(formatEuro(wert), 190, y, { align: "right" });
      y += 7;
    }
  });
  return y;
}

// ---------- Einnahmen-Daten fürs Diagramm ----------
function sammleEinnahmenDaten() {
  const labels = [];
  const werte = [];
  EINNAHMEN.forEach(feld => {
    let wert;
    if (feld.unterpunkte) {
      wert = summeUntergruppe(feld);
    } else {
      wert = parseFloat(document.getElementById(feld.id).value) || 0;
    }
    if (wert > 0) {
      labels.push(feld.label);
      werte.push(wert);
    }
  });
  return { labels, werte };
}

// ---------- Diagramm -> Bild (temporäres, quadratisches Canvas) ----------
function chartBild(typ, labels, werte, farben) {
  const c = document.createElement("canvas");
  c.width = 500;
  c.height = 500;
  const chart = new Chart(c.getContext("2d"), {
    type: typ,
    data: {
      labels: labels,
      datasets: [{
        data: werte,
        backgroundColor: farben,
        borderColor: "#fff",
        borderWidth: 2
      }]
    },
    options: {
      responsive: false,
      animation: false,
      plugins: { legend: { display: typ !== "bar", position: "bottom" } },
      scales: typ === "bar" ? { y: { beginAtZero: true } } : undefined
    }
  });
  const bild = c.toDataURL("image/png");
  chart.destroy();
  return bild;
}

// ---------- Diagramm in die PDF platzieren (mit Seitenumbruch bei Bedarf) ----------
function platziereDiagramm(doc, y, titel, bild, groesse) {
  if (y + groesse + 14 > 290) { doc.addPage(); y = 20; }
  doc.setFontSize(13);
  doc.setFont(undefined, "normal");
  doc.setTextColor(0);
  doc.text(titel, 14, y);
  y += 6;
  const x = (210 - groesse) / 2;   // zentriert (A4 = 210 mm)
  doc.addImage(bild, "PNG", x, y, groesse, groesse);
  return y + groesse + 10;
}

// ---------- Felder auflisten ----------
function druckeFelder(doc, felder, y) {
  doc.setFontSize(11);
  felder.forEach(feld => {
    if (y > 270) { doc.addPage(); y = 20; }
    if (feld.unterpunkte) {
      doc.setFont(undefined, "bold");
      doc.text(feld.label, 16, y);
      doc.text(formatEuro(summeUntergruppe(feld)), 190, y, { align: "right" });
      doc.setFont(undefined, "normal");
      y += 7;
      feld.unterpunkte.forEach(u => {
        const cb = document.getElementById(u.id + "_aktiv");
        if (cb && cb.checked) {
          if (y > 270) { doc.addPage(); y = 20; }
          const wert = parseFloat(document.getElementById(u.id).value) || 0;
          doc.setTextColor(90);
          doc.text("- " + u.label, 22, y);
          doc.text(formatEuro(wert), 190, y, { align: "right" });
          doc.setTextColor(0);
          y += 7;
        }
      });
    } else {
      const wert = parseFloat(document.getElementById(feld.id).value) || 0;
      doc.text(feld.label, 16, y);
      doc.text(formatEuro(wert), 190, y, { align: "right" });
      y += 7;
    }
  });
  return y;
}

function exportierePDF() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  const datum = new Date().toLocaleDateString("de-DE", {
    day: "2-digit", month: "2-digit", year: "numeric"
  });

  let y = 20;
  doc.setFontSize(18);
  doc.text("Haushaltsrechnung", 14, y);
  doc.setFontSize(10);
  doc.setTextColor(120);
  doc.text("Erstellt am: " + datum, 14, y + 7);
  doc.setTextColor(0);
  y += 20;

  // ===== 1) RECHNUNGEN =====
  // Einnahmen
  doc.setFontSize(13);
  doc.text("Einnahmen", 14, y);
  y += 8;
  y = druckeFelder(doc, EINNAHMEN, y);
  doc.setFont(undefined, "bold");
  doc.text("Summe Einnahmen", 16, y);
  doc.text(formatEuro(summiere(EINNAHMEN)), 190, y, { align: "right" });
  doc.setFont(undefined, "normal");
  y += 14;

  // Ausgaben
  if (y > 260) { doc.addPage(); y = 20; }
  doc.setFontSize(13);
  doc.text("Ausgaben", 14, y);
  y += 8;
  y = druckeFelder(doc, AUSGABEN, y);
  doc.setFont(undefined, "bold");
  doc.text("Summe Ausgaben", 16, y);
  doc.text(formatEuro(summiere(AUSGABEN)), 190, y, { align: "right" });
  doc.setFont(undefined, "normal");
  y += 16;

  // Ergebnis
  const gesEin = summiere(EINNAHMEN);
  const gesAus = summiere(AUSGABEN);
  const saldo = gesEin - gesAus;
  if (y > 270) { doc.addPage(); y = 20; }
  doc.setDrawColor(180);
  doc.line(14, y - 8, 196, y - 8);
  doc.setFontSize(14);
  doc.setFont(undefined, "bold");
  if (saldo < 0) doc.setTextColor(220, 50, 50);
  else doc.setTextColor(30, 160, 80);
  doc.text("Verbleibender Betrag", 16, y);
  doc.text(formatEuro(saldo), 190, y, { align: "right" });
  doc.setTextColor(0);
  doc.setFont(undefined, "normal");
  y += 16;

  // ===== 2) DIAGRAMME =====
  const ausDaten = sammleAusgabenDaten();
  const einDaten = sammleEinnahmenDaten();

  // Ausgaben-Diagramm
  if (ausDaten.werte.length > 0) {
    const bild = chartBild("pie", ausDaten.labels, ausDaten.werte,
                           erzeugeFarben(ausDaten.werte.length));
    y = platziereDiagramm(doc, y, "Ausgaben-Verteilung", bild, 80);
  }

  // Einnahmen-Diagramm
  if (einDaten.werte.length > 0) {
    const bild = chartBild("pie", einDaten.labels, einDaten.werte,
                           erzeugeFarben(einDaten.werte.length));
    y = platziereDiagramm(doc, y, "Einnahmen-Verteilung", bild, 80);
  }

  // Gegenüberstellung Einnahmen vs. Ausgaben (Balken)
  if (gesEin > 0 || gesAus > 0) {
    const bild = chartBild("bar", ["Einnahmen", "Ausgaben"], [gesEin, gesAus],
                           ["#27ae60", "#e74c3c"]);
    y = platziereDiagramm(doc, y, "Gegenüberstellung Einnahmen / Ausgaben", bild, 80);
  }

  doc.save("Haushaltsrechnung_" + datum.replace(/\./g, "-") + ".pdf");
}



function exportierePDF() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();
  const datum = new Date().toLocaleDateString("de-DE", {
    day: "2-digit", month: "2-digit", year: "numeric"
  });

  let y = 20;
  doc.setFontSize(18);
  doc.text("Haushaltsrechnung", 14, y);
  doc.setFontSize(10);
  doc.setTextColor(120);
  doc.text("Erstellt am: " + datum, 14, y + 7);
  doc.setTextColor(0);
  y += 20;

  // Einnahmen
  doc.setFontSize(13);
  doc.text("Einnahmen", 14, y);
  y += 8;
  y = druckeFelder(doc, EINNAHMEN, y);
  doc.setFont(undefined, "bold");
  doc.text("Summe Einnahmen", 16, y);
  doc.text(formatEuro(summiere(EINNAHMEN)), 190, y, { align: "right" });
  doc.setFont(undefined, "normal");
  y += 14;

  // Ausgaben
  if (y > 260) { doc.addPage(); y = 20; }
  doc.setFontSize(13);
  doc.text("Ausgaben", 14, y);
  y += 8;
  y = druckeFelder(doc, AUSGABEN, y);
  doc.setFont(undefined, "bold");
  doc.text("Summe Ausgaben", 16, y);
  doc.text(formatEuro(summiere(AUSGABEN)), 190, y, { align: "right" });
  doc.setFont(undefined, "normal");
  y += 16;

 const diaDaten = sammleAusgabenDaten();
  if (diaDaten.werte.length > 0) {
    doc.setFontSize(13);
    doc.setFont(undefined, "normal");
    doc.setTextColor(0);
    doc.text("Ausgaben-Verteilung", 14, y);
    y += 6;

    // temporäres, quadratisches Canvas (nicht im DOM sichtbar)
    const tempCanvas = document.createElement("canvas");
    tempCanvas.width = 500;
    tempCanvas.height = 500;

    const tempChart = new Chart(tempCanvas.getContext("2d"), {
      type: "pie",
      data: {
        labels: diaDaten.labels,
        datasets: [{
          data: diaDaten.werte,
          backgroundColor: FARBEN,
          borderColor: "#fff",
          borderWidth: 2
        }]
      },
      options: {
        responsive: false,
        animation: false,                 // sofort fertig gerendert
        plugins: { legend: { position: "bottom" } }
      }
    });

    const bild    = tempCanvas.toDataURL("image/png");
    const groesse = 80;                   // quadratisch in mm -> echter Kreis
    const x       = (210 - groesse) / 2;  // zentriert (A4 = 210 mm)
    doc.addImage(bild, "PNG", x, y, groesse, groesse);
    y += groesse + 8;

    tempChart.destroy();                  // temporäres Chart wieder entfernen
  }

  // Ergebnis
  const saldo = summiere(EINNAHMEN) - summiere(AUSGABEN);
  if (y > 270) { doc.addPage(); y = 20; }
  doc.setDrawColor(180);
  doc.line(14, y - 8, 196, y - 8);
  doc.setFontSize(14);
  doc.setFont(undefined, "bold");
  if (saldo < 0) doc.setTextColor(220, 50, 50);
  else doc.setTextColor(30, 160, 80);
  doc.text("Verbleibender Betrag", 16, y);
  doc.text(formatEuro(saldo), 190, y, { align: "right" });

  doc.save("Haushaltsrechnung_" + datum.replace(/\./g, "-") + ".pdf");
}

// ---------- INITIALISIERUNG ----------
erstelleFelder(EINNAHMEN, "einnahmen-felder");
erstelleFelder(AUSGABEN, "ausgaben-felder");
laden();
berechne();

document.getElementById("btn-pdf").addEventListener("click", exportierePDF);
document.getElementById("btn-reset").addEventListener("click", zuruecksetzen);
