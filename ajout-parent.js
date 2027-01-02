// Le directeur cree et associe le compte d'un parent.
(() => {
  const f = document.createElement("form");
  f.innerHTML = `<h2>Ajouter un parent</h2>
<select name="talibe_id" required></select>
<input name="nom" placeholder="Nom du parent" required>
<input name="email" type="email" placeholder="E-mail du parent" autocomplete="off" required>
<input name="motdepasse" type="password" placeholder="Mot de passe provisoire (10 caractères)" autocomplete="new-password" minlength="10">
<button>Associer le parent</button>`;
  $("app").append(f);

  async function remplir() {
    if (!daara) return;
    const r = await db.from("talibes").select("id,first_name,last_name")
      .eq("daara_id", daara).eq("status", "active").order("first_name");
    if (r.error) return;
    f.elements.talibe_id.replaceChildren(new Option("Choisir l’enfant", ""),
      ...r.data.map(t => new Option(`${t.first_name} ${t.last_name}`, t.id)));
  }

  f.onsubmit = async e => {
    e.preventDefault();
    const enfant = f.elements.talibe_id.selectedOptions[0].text;
    if (!confirm(`Avez-vous vérifié que cette personne est bien responsable de ${enfant} ?`)) return;
    const bouton = f.querySelector("button");
    bouton.disabled = true;
        const r = await db.functions.invoke("smart-endpoint", {body: Object.fromEntries(new FormData(f))});
    bouton.disabled = false;
    const erreur = r.error?.message || r.data?.erreur;
    if (erreur) return dire("Non associé : " + erreur);
    f.reset();
    dire(r.data.nouveau ? "Compte parent créé et associé." : "Enfant ajouté au compte existant (mot de passe inchangé).");
  };

  const precedent = afficher;
  afficher = async () => { await precedent(); await remplir(); };
  afficher();
})();
