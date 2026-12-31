// Bilan mensuel par talibe (directeur).
(() => {
  const zone = document.createElement("section");
  zone.innerHTML = `<h2>Bilan du mois</h2><input type="month">
<button type="button">Afficher le bilan</button><ul></ul>
<button type="button" hidden>Partager</button>`;
  $("app").append(zone);
  const mois = zone.querySelector("input");
  const [voir, partager] = zone.querySelectorAll("button");
  const liste = zone.querySelector("ul");
  mois.value = jour.slice(0, 7);
  let texte = "";

  async function toutLire(table, colonnes, debut, fin) {
    const lignes = [];
    for (let i = 0; ; i += 1000) {
      const r = await db.from(table).select(colonnes).eq("daara_id", daara)
        .gte("day", debut).lt("day", fin).order("id").range(i, i + 999);
      if (r.error) throw r.error;
      lignes.push(...r.data);
      if (r.data.length < 1000) return lignes;
    }
  }

  voir.onclick = async () => {
    if (!mois.value) return;
    const [an, m] = mois.value.split("-").map(Number);
    const debut = `${mois.value}-01`;
    const fin = new Date(Date.UTC(an, m, 1)).toISOString().slice(0, 10);
    liste.textContent = "";
    partager.hidden = true;
    try {
      const t = await db.from("talibes").select("id,first_name,last_name")
        .eq("daara_id", daara).eq("status", "active").order("first_name");
      if (t.error) throw t.error;
      const p = await toutLire("attendance", "talibe_id,status", debut, fin);
      const c = await toutLire("quran_records", "talibe_id", debut, fin);
      const lignes = t.data.map(x => {
        const n = etat => p.filter(y => y.talibe_id === x.id && y.status === etat).length;
        return `${x.first_name} ${x.last_name} : ${n("present")} présent, ${n("absent")} absent, ${n("late")} retard, ${c.filter(y => y.talibe_id === x.id).length} saisie(s) Coran`;
      });
      puces(liste, lignes);
      texte = `IDAARA, bilan ${String(m).padStart(2, "0")}/${an}\n` + lignes.join("\n");
      partager.hidden = false;
    } catch (e) {
      dire("Bilan indisponible : " + e.message);
    }
  };

  partager.onclick = async () => {
    try {
      if (navigator.share) await navigator.share({text: texte});
      else { await navigator.clipboard.writeText(texte); dire("Bilan copié."); }
    } catch (e) {
      if (e.name !== "AbortError") dire("Partage impossible.");
    }
  };
})();
