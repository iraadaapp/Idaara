// Fiche d'un talibe : assiduite et progression du Coran.
(() => {
  const S = "Al-Fatiha,Al-Baqara,Al-Imran,An-Nisa,Al-Maida,Al-Anam,Al-Araf,Al-Anfal,At-Tawba,Yunus,Hud,Yusuf,Ar-Rad,Ibrahim,Al-Hijr,An-Nahl,Al-Isra,Al-Kahf,Maryam,Ta-Ha,Al-Anbiya,Al-Hajj,Al-Muminun,An-Nur,Al-Furqan,Ash-Shuara,An-Naml,Al-Qasas,Al-Ankabut,Ar-Rum,Luqman,As-Sajda,Al-Ahzab,Saba,Fatir,Ya-Sin,As-Saffat,Sad,Az-Zumar,Ghafir,Fussilat,Ash-Shura,Az-Zukhruf,Ad-Dukhan,Al-Jathiya,Al-Ahqaf,Muhammad,Al-Fath,Al-Hujurat,Qaf,Adh-Dhariyat,At-Tur,An-Najm,Al-Qamar,Ar-Rahman,Al-Waqia,Al-Hadid,Al-Mujadila,Al-Hashr,Al-Mumtahana,As-Saff,Al-Jumua,Al-Munafiqun,At-Taghabun,At-Talaq,At-Tahrim,Al-Mulk,Al-Qalam,Al-Haqqa,Al-Maarij,Nuh,Al-Jinn,Al-Muzzammil,Al-Muddaththir,Al-Qiyama,Al-Insan,Al-Mursalat,An-Naba,An-Naziat,Abasa,At-Takwir,Al-Infitar,Al-Mutaffifin,Al-Inshiqaq,Al-Buruj,At-Tariq,Al-Ala,Al-Ghashiya,Al-Fajr,Al-Balad,Ash-Shams,Al-Layl,Ad-Duha,Ash-Sharh,At-Tin,Al-Alaq,Al-Qadr,Al-Bayyina,Az-Zalzala,Al-Adiyat,Al-Qaria,At-Takathur,Al-Asr,Al-Humaza,Al-Fil,Quraysh,Al-Maun,Al-Kawthar,Al-Kafirun,An-Nasr,Al-Masad,Al-Ikhlas,Al-Falaq,An-Nas".split(",");
  const date = d => d.split("-").reverse().join("/");

  const zone = document.createElement("section");
  zone.innerHTML = `<h2>Fiche du talibé</h2><select></select>
<p></p><h3>Coran</h3><ul></ul><h3>Présences</h3><ul></ul>`;
  $("groupes").previousElementSibling.before(zone);
  const choix = zone.querySelector("select");
  const bilan = zone.querySelector("p");
  const [listeCoran, listePresences] = zone.querySelectorAll("ul");

  async function montrer() {
    const id = choix.value;
    bilan.textContent = "";
    puces(listeCoran, []);
    puces(listePresences, []);
    if (!id) return;
    const lire = (table, colonnes) => db.from(table).select(colonnes).eq("talibe_id", id)
      .order("day", {ascending: false});
    const [p, c] = await Promise.all([
      lire("attendance", "day,status").limit(1000),
      lire("quran_records", "day,kind,surah,verse_from,verse_to,grade,observation")
        .order("created_at", {ascending: false}).limit(30)
    ]);
    if (choix.value !== id) return;
    if (p.error || c.error) return dire("Fiche indisponible.");
    const total = etat => p.data.filter(x => x.status === etat).length;
    bilan.textContent = `Présent : ${total("present")} · Absent : ${total("absent")} · En retard : ${total("late")}`;
    puces(listeCoran, c.data.map(x =>
      `${date(x.day)} · ${x.kind === "revision" ? "Muraja’a" : "Nouvelle leçon"} · ${S[x.surah - 1]} ${x.verse_from}-${x.verse_to} ${NOTES[x.grade] || ""} ${x.observation || ""}`));
    puces(listePresences, p.data.slice(0, 10).map(x => `${date(x.day)} : ${ETATS[x.status]}`));
  }
  choix.onchange = montrer;

  async function remplir() {
    if (!daara) return;
    const r = await db.from("talibes").select("id,first_name,last_name")
      .eq("daara_id", daara).eq("status", "active").order("first_name");
    if (r.error) return;
    const avant = choix.value;
    choix.replaceChildren(new Option("Choisir un talibé", ""),
      ...r.data.map(t => new Option(`${t.first_name} ${t.last_name}`, t.id)));
    if (r.data.some(t => t.id === avant)) choix.value = avant;
    await montrer();
  }

  const precedent = afficher;
  afficher = async () => { await precedent(); await remplir(); };
  afficher();
})();
