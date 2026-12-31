// Noms des sourates, groupe de chaque talibe et retrait d'une affectation.
(() => {
  const S = "Al-Fatiha,Al-Baqara,Al-Imran,An-Nisa,Al-Maida,Al-Anam,Al-Araf,Al-Anfal,At-Tawba,Yunus,Hud,Yusuf,Ar-Rad,Ibrahim,Al-Hijr,An-Nahl,Al-Isra,Al-Kahf,Maryam,Ta-Ha,Al-Anbiya,Al-Hajj,Al-Muminun,An-Nur,Al-Furqan,Ash-Shuara,An-Naml,Al-Qasas,Al-Ankabut,Ar-Rum,Luqman,As-Sajda,Al-Ahzab,Saba,Fatir,Ya-Sin,As-Saffat,Sad,Az-Zumar,Ghafir,Fussilat,Ash-Shura,Az-Zukhruf,Ad-Dukhan,Al-Jathiya,Al-Ahqaf,Muhammad,Al-Fath,Al-Hujurat,Qaf,Adh-Dhariyat,At-Tur,An-Najm,Al-Qamar,Ar-Rahman,Al-Waqia,Al-Hadid,Al-Mujadila,Al-Hashr,Al-Mumtahana,As-Saff,Al-Jumua,Al-Munafiqun,At-Taghabun,At-Talaq,At-Tahrim,Al-Mulk,Al-Qalam,Al-Haqqa,Al-Maarij,Nuh,Al-Jinn,Al-Muzzammil,Al-Muddaththir,Al-Qiyama,Al-Insan,Al-Mursalat,An-Naba,An-Naziat,Abasa,At-Takwir,Al-Infitar,Al-Mutaffifin,Al-Inshiqaq,Al-Buruj,At-Tariq,Al-Ala,Al-Ghashiya,Al-Fajr,Al-Balad,Ash-Shams,Al-Layl,Ad-Duha,Ash-Sharh,At-Tin,Al-Alaq,Al-Qadr,Al-Bayyina,Az-Zalzala,Al-Adiyat,Al-Qaria,At-Takathur,Al-Asr,Al-Humaza,Al-Fil,Quraysh,Al-Maun,Al-Kawthar,Al-Kafirun,An-Nasr,Al-Masad,Al-Ikhlas,Al-Falaq,An-Nas".split(",");

  const f = document.createElement("form");
  f.innerHTML = `<h2>Retirer un enseignant d’un groupe</h2>
<select name="lien" required></select><button>Retirer du groupe</button>`;
  $("app").append(f);

  async function enrichir() {
    if (!daara) return;
    const lire = (table, colonnes) => db.from(table).select(colonnes).eq("daara_id", daara);
    const r = await Promise.all([
      lire("talibes", "id,first_name,last_name").eq("status", "active").order("first_name"),
      lire("study_groups", "id,name"),
      lire("talibe_group_memberships", "talibe_id,group_id").is("end_date", null),
      lire("attendance", "talibe_id,status").eq("day", jour),
      lire("quran_records", "talibe_id,surah,verse_from,verse_to,grade").order("created_at", {ascending: false}).limit(300),
      lire("teacher_group_assignments", "group_id,teacher_user_id").is("end_date", null),
      db.from("profiles").select("id,email,full_name")
    ]);
    if (r.some(x => x.error)) return dire("Affichage détaillé indisponible.");
    const [talibes, groupes, liens, presences, coran, aff, profils] = r.map(x => x.data);
    const groupe = id => groupes.find(g => g.id === id)?.name || "sans groupe";
    const nom = id => { const p = profils.find(x => x.id === id); return p ? p.full_name || p.email : "?"; };
    puces($("suivi"), talibes.map(t => {
      const g = liens.filter(x => x.talibe_id === t.id).map(x => groupe(x.group_id)).join(", ") || "sans groupe";
      const p = presences.find(x => x.talibe_id === t.id);
      const c = coran.find(x => x.talibe_id === t.id);
      return `${t.first_name} ${t.last_name} (${g}) : ${p ? ETATS[p.status] : "présence non notée"}` +
        (c ? ` · ${S[c.surah - 1]}, v. ${c.verse_from}-${c.verse_to} ${NOTES[c.grade] || ""}` : "");
    }));
    f.elements.lien.replaceChildren(...aff.map(a =>
      new Option(`${groupe(a.group_id)} — ${nom(a.teacher_user_id)}`, `${a.group_id}|${a.teacher_user_id}`)));
  }

  f.onsubmit = async e => {
    e.preventDefault();
    const [groupe, prof] = f.elements.lien.value.split("|");
    if (!confirm(`Retirer : ${f.elements.lien.selectedOptions[0].text} ?`)) return;
    const r = await db.from("teacher_group_assignments").update({end_date: jour})
      .eq("daara_id", daara).eq("group_id", groupe).eq("teacher_user_id", prof)
      .is("end_date", null).select("group_id");
    if (r.error || !r.data.length) return dire("Non retiré : " + (r.error?.message || "accès refusé."));
    await afficher();
    dire("Enseignant retiré du groupe.");
  };

  const avant = afficher;
  afficher = async () => { await avant(); await enrichir(); };
  afficher();
})();
