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
          if (daten[u.id + "_aktiv"]) { cb.checked = true; setzeAktiv(input, true); }
          if (daten[u.id] !== undefined) input.value = daten[u.id];
        });
      } else if (daten[feld.id] !== undefined) {
        document.getElementById(feld.id).value = daten[feld.id];
      }
    });
  } catch (e) {
    console.warn("Gespeicherte Daten konnten nicht gelesen werden.", e);
  }
}

function zuruecksetzen() {
  if (!confirm("Wirklich alle Eingaben löschen?")) return;
  [...EINNAHMEN, ...AUSGABEN].forEach(feld => {
    if (feld.unterpunkte) {
      feld.unterpunkte.forEach(u => {
        const cb = document.getElementById(u.id + "_aktiv");
        const input = document.getElementById(u.id);
        cb.checked = false; input.value = ""; setzeAktiv(input, false);
      });
    } else {
      document.getElementById(feld.id).value = "";
    }
  });
  localStorage.removeItem(STORAGE_KEY);
  berechne();
}