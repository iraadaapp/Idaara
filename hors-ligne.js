// Presences sans Internet, envoyees au retour du reseau.
(() => {
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
  const lire = (cle, vide) => { try { return JSON.parse(localStorage.getItem(cle)) || vide; } catch { return vide; } };
  const ecrire = (cle, v) => localStorage.setItem(cle, JSON.stringify(v));
  const aujourdhui = () => new Date().toLocaleDateString("en-CA", {timeZone: "Africa/Dakar"});
  const attente = () => lire("idaara-attente", []);

  const zone = document.createElement("section");
  zone.hidden = true;
  $("connexion").before(zone);
  let envoi = false;

  async function sauver() {
    if (!db || !navigator.onLine) return;
    const {data: {session}} = await db.auth.getSession();
    if (!session) return;
    const r = await db.from("talibes").select("id,daara_id,first_name,last_name")
      .eq("status", "active").order("first_name");
    if (!r.error) ecrire("idaara-liste", {user: session.user.id, eleves: r.data});
  }

  function dessiner() {
    const copie = lire("idaara-liste", null);
    zone.innerHTML = "<h2>Hors connexion</h2>";
    if (!copie) return zone.append("Connectez-vous une première fois avec Internet.");
    const jourJ = aujourdhui();
    zone.append(`${jourJ.split("-").reverse().join("/")} · ${attente().length} présence(s) à envoyer`);
    for (const t of copie.eleves) {
      const bloc = document.createElement("div");
      bloc.className = "eleve";
      bloc.textContent = `${t.first_name} ${t.last_name}`;
      const choix = document.createElement("div");
      choix.className = "choix";
      const note = attente().find(x => x.talibe_id === t.id && x.day === jourJ && x.user === copie.user);
      for (const [status, nom] of [["present","Présent"],["absent","Absent"],["late","En retard"]]) {
        const b = document.createElement("button");
        b.textContent = nom;
        if (note?.status === status) b.className = "on";
        b.onclick = () => {
          const reste = attente().filter(x => !(x.talibe_id === t.id && x.day === jourJ));
          reste.push({user: copie.user, talibe_id: t.id, daara_id: t.daara_id, day: jourJ,
            status, nom: bloc.firstChild.textContent});
          ecrire("idaara-attente", reste);
          dessiner();
        };
        choix.append(b);
      }
      bloc.append(choix);
      zone.append(bloc);
    }
  }

  async function envoyer() {
    if (envoi || !db || !navigator.onLine || !attente().length) return;
    envoi = true;
    const {data: {session}} = await db.auth.getSession();
    const refus = [];
    let envoyes = 0;
    for (const x of session ? attente().filter(y => y.user === session.user.id) : []) {
      const e = await db.from("attendance").select("id").eq("talibe_id", x.talibe_id).eq("day", x.day).maybeSingle();
      if (e.error) break;
      const r = e.data
        ? await db.from("attendance").update({status: x.status}).eq("id", e.data.id).select("id")
        : await db.from("attendance").insert({daara_id: x.daara_id, talibe_id: x.talibe_id, day: x.day, status: x.status}).select("id");
      if (r.error && r.status !== 403 && r.status !== 409) break;
      if (r.error || !r.data.length) refus.push(x.nom); else envoyes++;
      ecrire("idaara-attente", attente().filter(y => JSON.stringify(y) !== JSON.stringify(x)));
    }
    envoi = false;
    if (refus.length) alert("Non enregistré, à vérifier : " + refus.join(", "));
    if (envoyes) { await afficher(); dire(`${envoyes} présence(s) envoyée(s).`); }
  }

  async function basculer() {
    const coupe = !navigator.onLine;
    zone.hidden = !coupe;
    if (coupe) {
      $("connexion").hidden = $("app").hidden = true;
      return dessiner();
    }
    const {data: {session}} = db ? await db.auth.getSession() : {data: {}};
    if (!session) { $("connexion").hidden = false; return; }
    await envoyer();
    await afficher();
    sauver();
  }

  const avant = afficher;
  afficher = async () => { await avant(); await sauver(); };
  const sortir = $("sortir").onclick;
  $("sortir").onclick = async () => {
    if (attente().length && !confirm("Des présences ne sont pas encore envoyées. Se déconnecter ?")) return;
    localStorage.removeItem("idaara-liste");
    await sortir();
  };
  addEventListener("online", basculer);
  addEventListener("offline", basculer);
  if (navigator.onLine) sauver().then(envoyer); else basculer();
})();
