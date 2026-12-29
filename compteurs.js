/* Les chiffres de SYX Africa, comptés à un seul endroit.
   L'espace fondateur (/admin), le rapport du mois et l'adresse data/compte.json (functions/data/compte.json.js, lue par l'accueil)
   passent tous par ce fichier. Il compte ce qu'un visiteur voit vraiment : mêmes règles que applyData() et needEcoles() dans index.html.
   Aucun nombre n'est écrit à la main : ajouter ou retirer une fiche dans data/ suffit, tous les chiffres suivent. */
globalThis.SYX_COMPTE = (() => {
  const FICHIERS = ['ecoles', 'ecoles-liste', 'ecoles-fiches', 'bourses', 'concours', 'formations', 'offres', 'agriculture', 'emplois', 'employeurs', 'actualites', 'masques'];
  const L = (D, f) => { const j = D && D[f]; return Array.isArray(j) ? j : j && Array.isArray(j.liste) ? j.liste : []; };
  const jour = x => String(x || '').slice(0, 10);

  /* Fiches et liens mis de côté (data/masques.json) : cachés du site, donc pas comptés */
  const montre = D => { const M = L(D, 'masques').filter(m => m && m.lien); return x => !x.lien || !M.some(m => m.prefixe ? x.lien.startsWith(m.lien) : x.lien === m.lien); };

  /* Toutes les écoles de l'annuaire : fiches détaillées, listes officielles des ministères, puis écoles ajoutées à leur demande */
  const ecoles = D => {
    const E = L(D, 'ecoles').map(x => ({pays: x.pays, nom_fr: x.nom_fr || '', nom_en: x.nom_en || ''}));
    for (const [pays, P] of Object.entries((D && D['ecoles-liste']) || {})) for (const [nom, sigle] of (P && P.liste) || []) {
      const n = nom + (sigle && sigle !== nom ? ' (' + sigle + ')' : ''); E.push({pays, nom_fr: n, nom_en: n, courte: true});
    }
    const cle = (p, n) => p + '|' + String(n).trim().toLowerCase(), nouvelles = L(D, 'ecoles-fiches').filter(f => f.nouvelle);
    if (nouvelles.length) { const la = new Set(E.map(e => cle(e.pays, e.nom_fr)));
      for (const f of nouvelles) { const k = cle(f.pays, f.ecole); if (!la.has(k)) { la.add(k); E.push({pays: f.pays, nom_fr: f.ecole, nom_en: f.ecole, courte: true}); } } }
    return E;
  };
  const paysDe = E => new Set(E.map(x => x.pays).filter(p => p && p !== 'XX'));

  /* Les listes telles que le site les montre, à la date donnée (AAAA-MM-JJ) */
  const listes = (D, t) => {
    const ok = montre(D), vu = f => L(D, f).filter(ok);
    const ouverte = x => !x.date_limite || jour(x.date_limite) >= t;
    const bourses = vu('bourses').filter(x => !x.doublon_de), offres = vu('offres').filter(x => x.nom_fr && x.lien), agriculture = vu('agriculture').filter(x => x.nom_fr && x.lien);
    return {
      ecoles: ecoles(D), bourses, offres, agriculture,
      suivies: bourses.filter(x => !x.cloturee && ouverte(x)), // « bourses suivies » de l'accueil
      offresOuvertes: offres.filter(ouverte), agricultureOuverte: agriculture.filter(ouverte),
      concours: vu('concours'), formations: vu('formations'), emplois: vu('emplois'),
      employeurs: L(D, 'employeurs').filter(x => x.nom_fr && x.lien), actualites: L(D, 'actualites')
    };
  };
  const nombres = (D, t) => { const V = listes(D, t); return {...Object.fromEntries(Object.entries(V).map(([k, v]) => [k, v.length])), pays: paysDe(V.ecoles).size}; };
  return {FICHIERS, listes, nombres, paysDe};
})();
