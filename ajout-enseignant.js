// Le directeur cree le compte d'un enseignant.
(() => {
  const f = document.createElement("form");
  f.innerHTML = `<h2>Ajouter un enseignant</h2>
<input name="nom" placeholder="Prénom et nom" required>
<input name="email" type="email" placeholder="E-mail" autocomplete="off" required>
<input name="motdepasse" type="password" placeholder="Mot de passe provisoire (10 caractères)" autocomplete="new-password" minlength="10" required>
<button>Créer le compte</button>`;
  $("app").append(f);
  f.onsubmit = async e => {
    e.preventDefault();
    const bouton = f.querySelector("button");
    bouton.disabled = true;
    dire("Création du compte…");
    const r = await db.functions.invoke("ajouter-enseignant",
      {body: {daara_id: daara, ...Object.fromEntries(new FormData(f))}});
    bouton.disabled = false;
    const erreur = r.error?.message || r.data?.erreur;
    if (erreur) return dire("Compte non créé : " + erreur);
    f.reset();
    await afficher();
    dire("Enseignant ajouté. Affectez-lui maintenant un groupe.");
  };
})();
