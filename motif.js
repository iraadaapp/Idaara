// Motif des absences du jour (pages enseignant et directeur).
(() => {
  const liste = $("liste") || $("suivi");
  const zone = document.createElement("section");
  liste.after(zone);
  let tour = 0;

  async function montrer() {
    const moi = ++tour;
    const r = await db.from("attendance")
      .select("id,justification,talibes(first_name,last_name,status)")
      .eq("day", jour).eq("status", "absent");
    if (moi !== tour) return;
    if (r.error) return dire("Motifs indisponibles : " + r.error.message);
    const absents = r.data.filter(x => x.talibes?.status === "active");
    zone.innerHTML = absents.length ? "<h3>Motif des absences</h3>" : "";
    for (const x of absents) {
      const nom = document.createElement("label");
      nom.textContent = `${x.talibes.first_name} ${x.talibes.last_name}`;
      const choix = document.createElement("select");
      for (const m of ["", "Maladie", "Voyage", "Famille", "Autre"])
        choix.add(new Option(m || "Motif non précisé", m));
      choix.value = x.justification || "";
      choix.onchange = async () => {
        const u = await db.from("attendance").update({justification: choix.value || null})
          .eq("id", x.id).select("id");
        if (u.error || !u.data.length)
          return dire("Non enregistré : " + (u.error?.message || "saisie faite par une autre personne."));
        dire("Motif enregistré.");
      };
      nom.append(choix);
      zone.append(nom);
    }
  }
  new MutationObserver(montrer).observe(liste, {childList: true});
  if (liste.childNodes.length) montrer();
})();
