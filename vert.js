/* SYX Africa : le vert après une validation réussie. Chargé par le site, Mon espace, Organisations et l'espace fondateur.
   SYXVert.bouton(b, fr, en) : le bouton passe au vert (« ✓ Envoyé »), jusqu'à ce que la personne écrive de nouveau dans le formulaire.
   SYXVert.info(texte)       : un message vert en bas de l'écran, pour les actions qui ferment une fenêtre ou redessinent la page.
   SYXVert.fait()            : le même message, dont le mot est tiré du dernier bouton touché. Rien pour une suppression ou un refus.
   À appeler seulement quand le serveur a répondu que tout est enregistré, jamais en cas d'erreur. */
(() => {
  const css = document.createElement('style');
  css.textContent = `button.vert,button.vert:hover,button.vert:disabled{background:#1e7a46!important;border-color:#1e7a46!important;color:#fff!important;opacity:1!important;box-shadow:0 6px 16px -6px rgba(30,122,70,.6)!important}
.vert-info{position:fixed;inset:auto auto calc(24px + env(safe-area-inset-bottom)) 50%;transform:translateX(-50%);z-index:9999;margin:0;border:0;box-sizing:border-box;width:max-content;max-width:calc(100% - 28px);background:#1e7a46;color:#fff;font:650 15px/1.4 system-ui,sans-serif;padding:12px 18px;border-radius:12px;box-shadow:0 12px 30px -8px rgba(0,0,0,.45)}`;
  document.head.append(css);
  // Le mot affiché vient du bouton lui-même : « Envoyer mon avis » devient « Envoyé »
  const MOTS = [
    [/^(envoyer|proposer|répondre|send|reply|submit)/i, 'Envoyé', 'Sent'],
    [/^(enregistrer|changer|ajouter mon num|save|change|add my num)/i, 'Enregistré', 'Saved'],
    [/^(publier|publish|post\b)/i, 'Publié', 'Published'],
    [/^(ajouter|\+|add)/i, 'Ajouté', 'Added'],
    [/^(valider|accepter|approve|accept)/i, 'Validé', 'Approved']
  ];
  const NON = /^(supprimer|retirer|refuser|effacer|suspendre|annuler|classer|delete|remove|refuse|decline|erase|cancel|×)/i;
  const lire = b => { const f = b.querySelector('.fr'); return (f || b).textContent.trim(); };
  const mots = l => { const m = MOTS.find(x => x[0].test(l)); return m ? [m[1], m[2]] : ['C’est fait', 'Done']; };
  const anglais = () => document.documentElement.lang === 'en';

  const avant = new WeakMap();
  const rendre = f => f.querySelectorAll('button.vert').forEach(b => { b.classList.remove('vert'); if (avant.has(b)) { b.innerHTML = avant.get(b); avant.delete(b); } });
  const bouton = (b, fr, en) => {
    if (!b) return;
    const m = fr ? [fr, en || fr] : mots(lire(b));
    if (!avant.has(b)) avant.set(b, b.innerHTML);
    if (b.querySelector('.fr')) b.innerHTML = `<span class="fr">✓ ${m[0]}</span><span class="en">✓ ${m[1]}</span>`; else b.textContent = '✓ ' + m[anglais() ? 1 : 0];
    b.classList.add('vert');
  };
  document.addEventListener('input', e => { const f = e.target.closest && e.target.closest('form'); if (f) rendre(f); });

  let dernier = '';
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (b) dernier = lire(b); }, true);
  document.addEventListener('submit', e => { rendre(e.target); const b = e.submitter || e.target.querySelector('button:not([type=button])'); if (b) dernier = lire(b); }, true);

  let boite, minuterie;
  const info = texte => {
    if (boite) boite.remove(); clearTimeout(minuterie);
    boite = document.createElement('div'); boite.className = 'vert-info'; boite.setAttribute('role', 'status'); boite.textContent = '✓ ' + texte;
    document.body.append(boite);
    // Au-dessus d'une fenêtre ouverte, quand le navigateur le permet
    if (boite.showPopover) { boite.popover = 'manual'; try { boite.showPopover(); } catch (e) {} }
    minuterie = setTimeout(() => boite.remove(), 4500);
  };
  const fait = () => { if (!NON.test(dernier)) info(mots(dernier)[anglais() ? 1 : 0]); };
  window.SYXVert = {bouton, info, fait};
})();
