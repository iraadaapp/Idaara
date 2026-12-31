// Suivi du Coran sans Internet, envoye au retour du reseau.
(() => {
  const lire = (cle, vide) => { try { return JSON.parse(localStorage.getItem(cle)) || vide; } catch { return vide; } };
  const attente = () => lire("idaara-coran", []);
  const ecrire = v => localStorage.setItem("idaara-coran", JSON.stringify(v));

  const f = document.createElement("form");
  f.hidden = true;
  f.innerHTML = `<h2>Coran hors connexion</h2><p></p>
<select name="talibe" required></select>
<select name="kind">${options(TYPES)}</select>
<select name="surah">${SOURATES.map((n, i) => `<option value="${i + 1}">${i + 1}. ${n}</option>`).join("")}</select>
<input name="verse_from" type="number" min="1" max="286" placeholder="Du verset" required>
<input name="verse_to" type="number" min="1" max="286" placeholder="Au verset" required>
<select name="grade">${options(NOTES)}</select>
<textarea name="observation" placeholder="Observation (facultatif)"></textarea>
<button class="on coran">Garder sur le téléphone</button>`;
  $("connexion").before(f);
  const compte = f.querySelector("p");
  const compter = () => compte.textContent = `${attente().length} leçon(s) à envoyer`;
  let envoi = false;

  function basculer() {
    const copie = lire("idaara-liste", null);
    f.hidden = navigator.onLine || !copie;
    if (f.hidden) return envoyer();
    f.elements.talibe.replaceChildren(new Option("Choisir un talibé", ""),
      ...copie.eleves.map(t => new Option(`${t.first_name} ${t.last_name}`, t.id)));
    compter();
  }

  f.onsubmit = e => {
    e.preventDefault();
    const copie = lire("idaara-liste", null);
    const {talibe, ...v} = Object.fromEntries(new FormData(f));
    const t = copie?.eleves.find(x => x.id === talibe);
    if (!t) return dire("Choisissez un talibé.");
    if (+v.verse_to < +v.verse_from) return dire("Le verset de fin doit suivre le verset de début.");
    const day = new Date().toLocaleDateString("en-CA", {timeZone: "Africa/Dakar"});
    ecrire([...attente(), {user: copie.user, nom: `${t.first_name} ${t.last_name}`,
      donnees: {...v, id: crypto.randomUUID(), talibe_id: t.id, daara_id: t.daara_id, day}}]);
    f.reset();
    compter();
    dire("Leçon gardée sur le téléphone.");
  };

  async function envoyer() {
    if (envoi || !db || !navigator.onLine || !attente().length) return;
    envoi = true;
    const {data: {session}} = await db.auth.getSession();
    let envoyes = 0;
    const refus = [];
    for (const x of session ? attente().filter(y => y.user === session.user.id && !y.refus) : []) {
      const r = await db.from("quran_records").insert(x.donnees);
      if (r.error && (!r.status || r.status === 401 || r.status >= 500)) break;
      const fait = !r.error || r.error.code === "23505";
      if (fait) envoyes++; else refus.push(x.nom);
      ecrire(attente().flatMap(y => y.donnees.id !== x.donnees.id ? [y] : fait ? [] : [{...y, refus: true}]));
    }
    envoi = false;
    if (refus.length) alert("Leçon(s) non enregistrée(s), à vérifier : " + refus.join(", "));
    if (envoyes) dire(`${envoyes} leçon(s) du Coran envoyée(s).`);
  }

  addEventListener("online", basculer);
  addEventListener("offline", basculer);
  const avant = afficher;
  afficher = async () => { await avant(); await envoyer(); };
  basculer();
})();
