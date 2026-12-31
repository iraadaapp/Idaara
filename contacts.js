// Contact du responsable sur la fiche du talibe (directeur seulement).
(() => {
  const fiche = $("groupes").previousElementSibling.previousElementSibling;
  const choix = fiche.querySelector("select");
  const f = document.createElement("form");
  f.hidden = true;
  f.innerHTML = `<h3>Responsable</h3>
<input name="nom" placeholder="Nom du parent ou responsable" required>
<input name="lien" placeholder="Lien (père, mère, tuteur)" required>
<input name="telephone" type="tel" placeholder="Téléphone" required>
<button>Enregistrer le contact</button><p><a hidden>Appeler</a></p>`;
  choix.after(f);
  const appel = f.querySelector("a");
  let charge = "";

  function lienAppel(numero) {
    appel.hidden = !numero;
    appel.href = "tel:" + (numero || "").replace(/[^0-9+]/g, "");
  }

  choix.addEventListener("change", async () => {
    const id = choix.value;
    charge = "";
    f.hidden = true;
    f.reset();
    lienAppel("");
    if (!id) return;
    const r = await db.from("talibe_contacts").select("nom,lien,telephone").eq("talibe_id", id).maybeSingle();
    if (choix.value !== id) return;
    if (r.error) return dire("Contact indisponible : " + r.error.message);
    for (const cle of ["nom", "lien", "telephone"]) f.elements[cle].value = r.data?.[cle] || "";
    lienAppel(r.data?.telephone);
    charge = id;
    f.hidden = false;
  });

  f.onsubmit = async e => {
    e.preventDefault();
    if (!charge || charge !== choix.value) return;
    const v = Object.fromEntries(new FormData(f));
    const r = await db.from("talibe_contacts").upsert({talibe_id: charge, daara_id: daara, ...v});
    if (r.error) return dire("Non enregistré : " + r.error.message);
    lienAppel(v.telephone);
    dire("Contact enregistré.");
  };
})();
