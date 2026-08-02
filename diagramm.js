function aktualisiereDiagramm() {
  const { labels, werte } = sammleAusgabenDaten();
  const leer    = document.getElementById("diagramm-leer");
  const wrapper = document.querySelector(".diagramm-wrapper");
  const farben  = erzeugeFarben(werte.length);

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
    ausgabenChart.data.datasets[0].backgroundColor = farben;
    ausgabenChart.update();
  } else {
    const ctx = document.getElementById("ausgaben-chart").getContext("2d");
    ausgabenChart = new Chart(ctx, {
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