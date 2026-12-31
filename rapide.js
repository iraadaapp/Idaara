// Saisie rapide : recherche d'un talibe et "tous presents".
(() => {
  const liste = $("liste");
  const cherche = document.createElement("input");
  cherche.type = "search";
  cherche.placeholder = "Chercher un talibé";
  const tous = document.createElement("button");
  tous.textContent = "Marquer présents les non notés";
  tous.className = "on coran";
  liste.before(cherche, tous);

  function filtrer() {
    const mot = cherche.value.trim().toLowerCase();
    for (const bloc of liste.querySelectorAll(".eleve"))
      bloc.hidden = !bloc.firstChild.textContent.toLowerCase().includes(mot);
  }
  cherche.oninput = filtrer;
  new MutationObserver(filtrer).observe(liste, {childList: true});

  tous.onclick = async () => {
    tous.disabled = true;
    const t = await db.from("talibes").select("id,daara_id").eq("status", "active");
    const a = await db.from("attendance").select("talibe_id").eq("day", jour);
    const erreur = t.error || a.error;
    const restants = erreur ? [] : t.data.filter(x => !a.data.some(y => y.talibe_id === x.id));
    if (erreur) dire("Impossible : " + erreur.message);
    else if (!restants.length) dire("Tous les talibés sont déjà notés.");
    else if (confirm(`Marquer ${restants.length} talibé(s) présent(s) ?`)) {
      const r = await db.from("attendance").insert(restants.map(x =>
        ({daara_id: x.daara_id, talibe_id: x.id, day: jour, status: "present"})));
      await afficher();
      dire(r.error ? "Non enregistré : " + r.error.message : "Présences enregistrées.");
    }
    tous.disabled = false;
  };
})();
