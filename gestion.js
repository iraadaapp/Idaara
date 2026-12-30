// Corriger, retirer ou reactiver un talibe, et signaler les doublons.
let eleves = [];
const bloc = document.createElement("form");
bloc.innerHTML = `<h2>Corriger ou retirer un talibé</h2>
<select name="id"></select>
<input name="first_name" placeholder="Prénom" required>
<input name="last_name" placeholder="Nom" required>
<button>Enregistrer la correction</button>
<button type="button" id="bascule"></button>`;
$("app").append(bloc);

const choisi = () => eleves.find(x => x.id === bloc.elements.id.value);

function remplir() {
  const t = choisi();
  if (!t) return;
  bloc.elements.first_name.value = t.first_name;
  bloc.elements.last_name.value = t.last_name;
  $("bascule").textContent = t.status === "active" ? "Retirer ce talibé" : "Réactiver ce talibé";
}

async function charger() {
  if (!daara) return;
  const r = await db.from("talibes").select("id,first_name,last_name,status")
    .eq("daara_id", daara).order("first_name");
  if (r.error) return dire("Liste indisponible : " + r.error.message);
  eleves = r.data;
  const avant = bloc.elements.id.value;
  bloc.elements.id.replaceChildren(...eleves.map((t, i) => new Option(
    `${i + 1}. ${t.first_name} ${t.last_name}${t.status === "active" ? "" : " (retiré)"}`, t.id)));
  if (eleves.some(t => t.id === avant)) bloc.elements.id.value = avant;
  remplir();
}

async function modifier(valeurs) {
  const r = await db.from("talibes").update(valeurs).eq("id", bloc.elements.id.value).select("id");
  if (r.error || !r.data.length) return dire("Non enregistré : " + (r.error?.message || "accès refusé."));
  await afficher();
  dire("Enregistré.");
}

bloc.elements.id.onchange = remplir;
bloc.onsubmit = e => {
  e.preventDefault();
  modifier({first_name: bloc.elements.first_name.value.trim(), last_name: bloc.elements.last_name.value.trim()});
};
$("bascule").onclick = () => {
  const t = choisi();
  if (!t) return;
  const retirer = t.status === "active";
  if (retirer && !confirm(`Retirer ${t.first_name} ${t.last_name} ? L’historique est conservé.`)) return;
  modifier({status: retirer ? "inactive" : "active"});
};

const ajouter = $("fTalibe").onsubmit;
$("fTalibe").onsubmit = e => {
  const nom = (a, b) => `${a.trim()} ${b.trim()}`.toLowerCase();
  const saisi = nom(e.target.elements.first_name.value, e.target.elements.last_name.value);
  if (eleves.some(t => nom(t.first_name, t.last_name) === saisi)
      && !confirm("Un talibé porte déjà ce nom. L’ajouter quand même ?")) return e.preventDefault();
  ajouter(e);
};

const afficherPage = afficher;
afficher = async () => { await afficherPage(); await charger(); };
afficher();
