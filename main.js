erstelleFelder(EINNAHMEN, "einnahmen-felder");
erstelleFelder(AUSGABEN, "ausgaben-felder");
laden();
berechne();

document.getElementById("btn-pdf").addEventListener("click", exportierePDF);
document.getElementById("btn-reset").addEventListener("click", zuruecksetzen);