function chartBild(typ, labels, werte, farben) {
  const c = document.createElement("canvas");
  c.width = 500; c.height = 500;
  const chart = new Chart(c.getContext("2d"), {
    type: typ,
    data: {
      labels: labels,
      datasets: [{ data: werte, backgroundColor: farben,
                   borderColor: "#fff", borderWidth: 2 }]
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

function platziereDiagramm(doc, y, titel, bild, groesse) {
  if (y + groesse + 14 > 290) { doc.addPage(); y = 20; }
  doc.setFontSize(13);
  doc.setFont(undefined, "normal");
  doc.setTextColor(0);
  doc.text(titel, 14, y);
  y += 6;
  const x = (210 - groesse) / 2;
  doc.addImage(bild, "PNG", x, y, groesse, groesse);
  return y + groesse + 10;
}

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
  doc.setFontSize(13);
  doc.text("Einnahmen", 14, y);
  y += 8;
  y = druckeFelder(doc, EINNAHMEN, y);
  doc.setFont(undefined, "bold");
  doc.text("Summe Einnahmen", 16, y);
  doc.text(formatEuro(summiere(EINNAHMEN)), 190, y, { align: "right" });
  doc.setFont(undefined, "normal");
  y += 14;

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

  const gesEin = summiere(EINNAHMEN);
  const gesAus = summiere(AUSGABEN);
  const saldo  = gesEin - gesAus;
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

  if (ausDaten.werte.length > 0) {
    const bild = chartBild("pie", ausDaten.labels, ausDaten.werte,
                           erzeugeFarben(ausDaten.werte.length));
    y = platziereDiagramm(doc, y, "Ausgaben-Verteilung", bild, 80);
  }
  if (einDaten.werte.length > 0) {
    const bild = chartBild("pie", einDaten.labels, einDaten.werte,
                           erzeugeFarben(einDaten.werte.length));
    y = platziereDiagramm(doc, y, "Einnahmen-Verteilung", bild, 80);
  }
  if (gesEin > 0 || gesAus > 0) {
    const bild = chartBild("bar", ["Einnahmen", "Ausgaben"], [gesEin, gesAus],
                           ["#27ae60", "#e74c3c"]);
    y = platziereDiagramm(doc, y, "Gegenüberstellung Einnahmen / Ausgaben", bild, 80);
  }

  doc.save("Haushaltsrechnung_" + datum.replace(/\./g, "-") + ".pdf");
}