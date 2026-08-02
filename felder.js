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

// Feld mit anwählbaren Unterpunkten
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
    input.disabled = true;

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

function setzeAktiv(input, aktiv) {
  input.disabled = !aktiv;
  input.classList.toggle("versteckt", !aktiv);
}

function erstelleFelder(felder, containerId) {
  const container = document.getElementById(containerId);
  felder.forEach(feld => {
    if (feld.unterpunkte) {
      container.appendChild(erstelleGruppe(feld));
      feld.unterpunkte.forEach(u =>
        setzeAktiv(document.getElementById(u.id), false)
      );
    } else {
      container.appendChild(erstelleZeile(feld));
    }
  });
}