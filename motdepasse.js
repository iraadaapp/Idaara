// Changement de mot de passe (pages enseignant et directeur).
(() => {
  const zone = document.createElement("details");
  zone.innerHTML = `<summary style="padding:12px 0">Changer mon mot de passe</summary>
<form>
<input name="actuel" type="password" autocomplete="current-password" placeholder="Mot de passe actuel" required>
<input name="nouveau" type="password" autocomplete="new-password" placeholder="Nouveau (10 caractères minimum)" minlength="10" required>
<input name="copie" type="password" autocomplete="new-password" placeholder="Répétez le nouveau" required>
<button>Enregistrer le mot de passe</button>
</form>`;
  document.getElementById("app").append(zone);
  const f = zone.querySelector("form");
  f.onsubmit = async e => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(f));
    if (v.nouveau !== v.copie) return dire("Les deux nouveaux mots de passe sont différents.");
    const bouton = f.querySelector("button");
    bouton.disabled = true;
    const {data: {session}} = await db.auth.getSession();
    let r = session
      ? await db.auth.signInWithPassword({email: session.user.email, password: v.actuel})
      : {error: {message: "reconnectez-vous."}};
    if (!r.error) r = await db.auth.updateUser({password: v.nouveau, current_password: v.actuel});
    bouton.disabled = false;
    if (r.error) return dire("Mot de passe non changé : " + r.error.message);
    f.reset();
    zone.open = false;
    dire("Mot de passe changé.");
  };
})();
