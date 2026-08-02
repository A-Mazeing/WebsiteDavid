
function pieTooltip(context) {
  const wert = context.parsed;
  const gesamt = context.dataset.data.reduce((a, b) => a + b, 0);
  const prozent = gesamt ? ((wert / gesamt) * 100).toFixed(1) : 0;
  return context.label + ": " + formatEuro(wert) + " (" + prozent + "%)";
}

function zeichnePie(chart, canvasId, labels, werte) {
  const farben = erzeugeFarben(werte.length);
  if (chart) {
    chart.data.labels = labels;
    chart.data.datasets[0].data = werte;
    chart.data.datasets[0].backgroundColor = farben;
    chart.update();
    return chart;
  }
  const ctx = document.getElementById(canvasId).getContext("2d");
  return new Chart(ctx, {
    type: "pie",
    data: {
      labels: labels,
      datasets: [{ data: werte, backgroundColor: farben,
                   borderColor: "#fff", borderWidth: 2 }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: "bottom" },
        tooltip: { callbacks: { label: pieTooltip } }
      }
    }
  });
}

function toggleLeer(canvasId, leerId, hatDaten) {
  const wrapper = document.getElementById(canvasId).parentElement;
  document.getElementById(leerId).style.display = hatDaten ? "none" : "block";
  wrapper.style.display = hatDaten ? "block" : "none";
}

function aktualisiereDiagramm() {
  // ---- Ausgaben ----
  const aus = sammleAusgabenDaten();
  if (aus.werte.length === 0) {
    toggleLeer("ausgaben-chart", "ausgaben-leer", false);
    if (ausgabenChart) { ausgabenChart.destroy(); ausgabenChart = null; }
  } else {
    toggleLeer("ausgaben-chart", "ausgaben-leer", true);
    ausgabenChart = zeichnePie(ausgabenChart, "ausgaben-chart", aus.labels, aus.werte);
  }

  // ---- Einnahmen ----
  const ein = sammleEinnahmenDaten();
  if (ein.werte.length === 0) {
    toggleLeer("einnahmen-chart", "einnahmen-leer", false);
    if (einnahmenChart) { einnahmenChart.destroy(); einnahmenChart = null; }
  } else {
    toggleLeer("einnahmen-chart", "einnahmen-leer", true);
    einnahmenChart = zeichnePie(einnahmenChart, "einnahmen-chart", ein.labels, ein.werte);
  }

  // ---- Gegenüberstellung (Balken) ----
  const gesEin = summiere(EINNAHMEN);
  const gesAus = summiere(AUSGABEN);
  if (gesEin === 0 && gesAus === 0) {
    toggleLeer("vergleich-chart", "vergleich-leer", false);
    if (vergleichChart) { vergleichChart.destroy(); vergleichChart = null; }
  } else {
    toggleLeer("vergleich-chart", "vergleich-leer", true);
    if (vergleichChart) {
      vergleichChart.data.datasets[0].data = [gesEin, gesAus];
      vergleichChart.update();
    } else {
      const ctx = document.getElementById("vergleich-chart").getContext("2d");
      vergleichChart = new Chart(ctx, {
        type: "bar",
        data: {
          labels: ["Einnahmen", "Ausgaben"],
          datasets: [{ data: [gesEin, gesAus],
                       backgroundColor: ["#27ae60", "#e74c3c"] }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: { callbacks: { label: (c) => c.label + ": " + formatEuro(c.parsed.y) } }
          },
          scales: { y: { beginAtZero: true } }
        }
      });
    }
  }
}
