'use strict';
/* Entrée dans l'espace : trois parcours séparés, partagés par « Mon espace » et l'espace des organisations.
   - Se connecter         : e-mail ou numéro, avec le mot de passe. Aucun code.
   - Créer un compte      : coordonnées, code reçu par e-mail une seule fois, puis choix du mot de passe.
   - Mot de passe oublié  : code reçu par e-mail, puis nouveau mot de passe et sa confirmation.
   La page fournit ses outils : SYXConnexion.monter(élément, {t, api, country, langue, ref, org, pays, cats, entrer}). */
window.SYXConnexion = (() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  /* Indicatifs : les 54 pays africains, puis les pays où vit une grande partie de la diaspora */
  const IND = {DZ: 213, AO: 244, BJ: 229, BW: 267, BF: 226, BI: 257, CV: 238, CM: 237, CF: 236, KM: 269, CG: 242, CD: 243, CI: 225, DJ: 253, EG: 20, ER: 291, SZ: 268, ET: 251, GA: 241, GM: 220, GH: 233, GN: 224, GW: 245, GQ: 240, KE: 254, LS: 266, LR: 231, LY: 218, MG: 261, MW: 265, ML: 223, MA: 212, MU: 230, MR: 222, MZ: 258, NA: 264, NE: 227, NG: 234, UG: 256, RW: 250, ST: 239, SN: 221, SC: 248, SL: 232, SO: 252, SD: 249, SS: 211, TZ: 255, TD: 235, TG: 228, TN: 216, ZA: 27, ZM: 260, ZW: 263};
  const AILLEURS = {FR: 33, BE: 32, CH: 41, LU: 352, DE: 49, GB: 44, IT: 39, ES: 34, PT: 351, NL: 31, IE: 353, SE: 46, NO: 47, DK: 45, PL: 48, RO: 40, UA: 380, RU: 7, TR: 90, CA: 1, US: 1, BR: 55, CN: 86, IN: 91, JP: 81, KR: 82, MY: 60, ID: 62, AE: 971, SA: 966, QA: 974, KW: 965, LB: 961, AU: 61};
  const TOUS = {...IND, ...AILLEURS};

  /* Numéro saisi : « 699 12 34 56 », « 0612… », « +237 699… » ou « 00237 699… » sont compris */
  const lire = (iso, brut) => {
    const s = String(brut || '').trim(); let n = s.replace(/\D/g, ''), ind = String(TOUS[iso] || '');
    if (/^(\+|00)/.test(s)) {
      if (!s.startsWith('+')) n = n.slice(2);
      const codes = [...new Set(Object.values(TOUS).map(String))].sort((a, b) => b.length - a.length);
      ind = codes.find(c => n.startsWith(c)) || ''; n = n.slice(ind.length);
    } else if (ind && n.startsWith(ind) && n.length > 10) n = n.slice(ind.length);
    return ind && n.replace(/^0+/, '').length >= 6 ? {indicatif: ind, numero: n} : null;
  };

  let O, EL, S = {ecran: '', etape: 1, par: 'email'};
  const t = (fr, en) => O.t(fr, en);
  const memo = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch (e) { return null; } };
  const ERR = {
    numero: ['Ce numéro ne semble pas valide. Choisissez l\'indicatif du pays, puis tapez le numéro.', 'This number does not look valid. Choose the country code, then type the number.'],
    identifiants: ['E-mail, numéro ou mot de passe incorrect. Vérifiez, ou touchez « Mot de passe oublié ? ».', 'Wrong e-mail, number or password. Check them, or tap "Forgot password?".'],
    'trop-mdp': ['Trop d\'essais. Patientez 15 minutes, ou choisissez un nouveau mot de passe avec « Mot de passe oublié ? ».', 'Too many attempts. Wait 15 minutes, or choose a new password with "Forgot password?".'],
    'trop-code': ['Trop d\'essais avec ce code. Demandez-en un nouveau.', 'Too many attempts with this code. Ask for a new one.'],
    'mdp-court': ['Choisissez un mot de passe d\'au moins 8 caractères.', 'Choose a password of at least 8 characters.'],
    'mdp-long': ['Ce mot de passe est trop long (128 caractères au plus).', 'This password is too long (128 characters at most).'],
    'mdp-faible': ['Ce mot de passe est trop facile à deviner. Choisissez-en un autre.', 'This password is too easy to guess. Choose another one.'],
    actuel: ['Votre mot de passe actuel n\'est pas le bon.', 'Your current password is not correct.'],
    'numero-pris': ['Ce numéro est déjà utilisé par un autre compte.', 'This number is already used by another account.'],
    different: ['Les deux mots de passe ne sont pas identiques.', 'The two passwords do not match.'],
    suspendu: ['Votre compte est suspendu pour une durée limitée.', 'Your account is suspended for a limited time.'],
    prenom: ['Indiquez votre prénom.', 'Please enter your first name.'],
    'sans-base': ['Les comptes ne sont pas encore ouverts. Revenez bientôt.', 'Accounts are not open yet. Please come back soon.'],
    'sans-email': ['L\'envoi des codes n\'est pas encore activé. Revenez bientôt.', 'Sending codes is not enabled yet. Please come back soon.'],
    email: ['Cette adresse e-mail ne semble pas valide.', 'This e-mail address does not look valid.'],
    trop: ['Trop de demandes. Patientez un moment, puis réessayez.', 'Too many requests. Please wait a while, then try again.'],
    envoi: ['L\'e-mail n\'a pas pu partir. Vérifiez l\'adresse et réessayez.', 'The e-mail could not be sent. Check the address and try again.'],
    code: ['Ce code n\'est pas le bon. Vérifiez-le et réessayez.', 'This code is not correct. Check it and try again.'],
    expire: ['Ce code a expiré ou a déjà servi. Demandez-en un nouveau.', 'This code has expired or was already used. Ask for a new one.']
  };
  const texte = k => ERR[k] ? t(...ERR[k]) : t('Une erreur est survenue. Vérifiez votre connexion Internet et réessayez.', 'Something went wrong. Check your Internet connection and try again.');
  // Compte suspendu : la personne lit jusqu'à quand, pourquoi, et à qui écrire
  const refus = j => {
    if (j.erreur !== 'suspendu' || !j.jusqu) return texte(j.erreur);
    const le = new Date(j.jusqu).toLocaleString(O.langue() === 'en' ? 'en-GB' : 'fr-FR', {day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit'});
    return t(`Votre compte est suspendu jusqu'au ${le}. Motif : ${j.motif} Il se rouvrira tout seul à cette date. Pour toute question : contact@syxafrica.com.`, `Your account is suspended until ${le}. Reason: ${j.motif} It will open again by itself on that date. Any question: contact@syxafrica.com.`);
  };
  const appel = async (chemin, corps) => { try { return await O.api('compte/' + chemin, corps); } catch (e) { return {s: 0, j: {}}; } };

  /* ----- Champs ----- */
  const champTel = (id, iso, num, requis = true) => {
    const groupe = (liste, titre) => `<optgroup label="${titre}">${Object.keys(liste).sort((a, b) => O.country(a).localeCompare(O.country(b), O.langue())).map(c => `<option value="${c}" ${c === iso ? 'selected' : ''}>+${liste[c]} ${esc(O.country(c))}</option>`).join('')}</optgroup>`;
    return `<div class="cx-tel"><label class="f">${t('Indicatif du pays', 'Country code')}<select class="i" id="${id}-ind" autocomplete="off"><option value="">+ …</option>${groupe(IND, t('Afrique', 'Africa'))}${groupe(AILLEURS, t('Ailleurs', 'Elsewhere'))}</select></label>
      <label class="f">${t('Numéro de téléphone', 'Phone number')}<input class="i" id="${id}" type="tel" inputmode="tel" autocomplete="tel-national" maxlength="24" value="${esc(num)}" ${requis ? 'required' : ''}></label></div>`;
  };
  const champMdp = (id, libelle, auto, aide = '') => `<label class="f" for="${id}">${libelle}${aide ? `<small>${aide}</small>` : ''}</label><div class="cx-mdp"><input class="i" id="${id}" type="password" autocomplete="${auto}" maxlength="128" required><button type="button" data-voir="${id}" aria-pressed="false">${t('Voir', 'Show')}</button></div>`;
  const brancherVoir = el => el.querySelectorAll('[data-voir]').forEach(b => b.onclick = () => {
    const i = el.querySelector('#' + b.dataset.voir), voir = i.type === 'password';
    i.type = voir ? 'text' : 'password'; b.textContent = voir ? t('Cacher', 'Hide') : t('Voir', 'Show'); b.setAttribute('aria-pressed', voir);
  });
  const aideMdp = () => t('Au moins 8 caractères. Évitez votre nom ou votre numéro.', 'At least 8 characters. Avoid your name or your number.');

  /* ----- Écrans ----- */
  const etapes = (n, noms) => `<ol class="cx-et">${noms.map((x, i) => `<li class="${i + 1 < n ? 'fait' : i + 1 === n ? 'ici' : ''}" ${i + 1 === n ? 'aria-current="step"' : ''}><i>${i + 1}</i>${x}</li>`).join('')}</ol>`;
  const onglets = () => `<div class="cx-on"><button type="button" data-ecran="connexion" aria-pressed="${S.ecran === 'connexion'}">${t('Se connecter', 'Sign in')}</button><button type="button" data-ecran="inscription" aria-pressed="${S.ecran === 'inscription'}">${t('Créer un compte', 'Create an account')}</button></div>`;
  const parQuoi = () => `<div class="cx-par" role="group" aria-label="${t('Avec', 'With')}"><button type="button" data-par="email" aria-pressed="${S.par === 'email'}">${t('Avec mon e-mail', 'With my e-mail')}</button><button type="button" data-par="tel" aria-pressed="${S.par === 'tel'}">${t('Avec mon numéro', 'With my number')}</button></div>
    ${S.par === 'tel' ? champTel('cx-num', S.iso, S.num) : `<label class="f">${t('Votre adresse e-mail', 'Your e-mail address')}<input class="i" id="cx-email" type="email" inputmode="email" autocomplete="username" required value="${esc(S.email)}"></label>`}`;
  const bouton = x => `<button class="btn gold" type="submit" id="cx-ok" style="margin-top:18px;width:100%">${x}</button><div class="msg" id="cx-m" role="status"></div>`;
  const lien = (ecran, x) => `<button type="button" class="cx-lien" data-ecran="${ecran}">${x}</button>`;
  const ecranCode = ou => `<p class="sm">${ou}</p><p class="sm muted">${t('Regardez aussi dans le dossier « Spam ». Le code est valable 15 minutes.', 'Check the "Spam" folder too. The code is valid for 15 minutes.')}</p>
    <label class="f">${t('Code à six chiffres', 'Six-digit code')}<input class="i otp" id="cx-code" inputmode="numeric" maxlength="6" autocomplete="one-time-code" placeholder="••••••" required></label>
    ${bouton(t('Confirmer le code', 'Confirm the code'))}
    <p class="cx-bas"><button type="button" class="cx-lien" id="cx-renvoi">${t('Renvoyer le code', 'Resend the code')}</button><button type="button" class="cx-lien" id="cx-retour">${t('Modifier mes informations', 'Change my details')}</button></p>`;
  // Champ caché : le gestionnaire de mots de passe du téléphone sait ainsi à quel compte associer le nouveau mot de passe
  const ecranNouveau = libelle => `<input type="text" autocomplete="username" value="${esc(S.email || S.num)}" hidden>
    ${champMdp('cx-mdp1', t('Nouveau mot de passe', 'New password'), 'new-password', aideMdp())}${champMdp('cx-mdp2', t('Confirmez le mot de passe', 'Confirm the password'), 'new-password')}${bouton(libelle)}`;

  const VUES = {
    connexion: () => `${onglets()}<h2 class="s">${O.org ? t('Se connecter à votre organisation', 'Sign in to your organisation') : t('Se connecter', 'Sign in')}</h2>${parQuoi()}
      ${champMdp('cx-mdp', t('Mot de passe', 'Password'), 'current-password')}
      <p class="cx-droite">${lien('oubli', t('Mot de passe oublié ?', 'Forgot password?'))}</p>${bouton(t('Se connecter', 'Sign in'))}
      <p class="cx-bas">${t('Pas encore de compte ?', 'No account yet?')} ${lien('inscription', t('Créer un compte', 'Create an account'))}</p>`,
    inscription: () => {
      const tete = onglets() + `<h2 class="s">${O.org ? t('Créer le compte de votre organisation', 'Create your organisation\'s account') : t('Créer un compte', 'Create an account')}</h2>` + etapes(S.etape, [t('Vos coordonnées', 'Your details'), t('Code reçu', 'Code received'), t('Mot de passe', 'Password')]);
      if (S.etape === 2) return tete + ecranCode(`${t('Pour confirmer votre adresse, un code a été envoyé à', 'To confirm your address, a code was sent to')} <b>${esc(S.email)}</b>. ${t('Il n\'est demandé que cette fois.', 'It is only asked for this once.')}`);
      if (S.etape === 3) return tete + `<p class="sm">${t('Adresse confirmée. Choisissez maintenant votre mot de passe : il vous servira à chaque connexion, avec votre e-mail ou votre numéro.', 'Address confirmed. Now choose your password: you will use it each time you sign in, with your e-mail or your number.')}</p>` + ecranNouveau(t('Créer mon compte', 'Create my account'));
      return tete + `<div class="cx-deux"><label class="f">${t('Prénom', 'First name')}<input class="i" id="cx-prenom" maxlength="60" autocomplete="given-name" required value="${esc(S.prenom)}"></label>
        <label class="f">${t('Nom', 'Last name')}<input class="i" id="cx-nom" maxlength="60" autocomplete="family-name" value="${esc(S.nom)}"></label></div>
        ${O.org ? '' : `<label class="f">${t('Sexe (facultatif)', 'Sex (optional)')}<small>${t('Pour vous écrire « Madame » ou « Monsieur » dans nos messages.', 'Used only to address you properly in our French messages.')}</small><select class="i" id="cx-civ">${[['', t('Je préfère ne pas répondre', 'I prefer not to say')], ['homme', t('Masculin', 'Male')], ['femme', t('Féminin', 'Female')]].map(([k, x]) => `<option value="${k}" ${k === (S.civ || '') ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`}
        ${O.org ? '' : `<div class="cx-deux"><label class="f">${t('Pays', 'Country')}<select class="i" id="cx-pays"><option value=""></option>${O.pays().map(p => `<option value="${p}" ${p === S.pays ? 'selected' : ''}>${esc(O.country(p))}</option>`).join('')}</select></label>
        <label class="f">${t('Vous êtes', 'You are')}<select class="i" id="cx-cat">${O.cats().map(([k, x]) => `<option value="${k}" ${k === S.cat ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label></div>`}
        <label class="f">${O.org ? t('Adresse e-mail professionnelle', 'Professional e-mail address') + `<small>${t('De préférence au nom de votre organisation : la vérification est plus rapide.', 'Preferably on your organisation\'s domain: checking is faster.')}</small>` : t('Adresse e-mail', 'E-mail address')}<input class="i" id="cx-email" type="email" inputmode="email" autocomplete="email" required value="${esc(S.email)}"></label>
        ${champTel('cx-num', S.iso, S.num)}${bouton(t('Continuer', 'Continue'))}
        <p class="cx-bas">${t('Déjà un compte ?', 'Already have an account?')} ${lien('connexion', t('Se connecter', 'Sign in'))}</p>
        <p class="sm muted" style="margin-top:14px">${t('En créant un compte, vous acceptez la', 'By creating an account, you accept the')} <a href="../#confidentialite">${t('politique de confidentialité', 'privacy policy')}</a>. ${t('Vous pouvez supprimer votre compte à tout moment.', 'You can delete your account at any time.')}</p>`;
    },
    oubli: () => {
      const tete = `<h2 class="s">${S.premier ? t('Choisir votre mot de passe', 'Choose your password') : t('Mot de passe oublié', 'Forgot password')}</h2>` + etapes(S.etape, [t('Votre compte', 'Your account'), t('Code reçu', 'Code received'), t('Nouveau mot de passe', 'New password')]);
      const retour = `<p class="cx-bas">${lien('connexion', t('Retour à la connexion', 'Back to sign in'))}</p>`;
      if (S.etape === 2) return tete + (S.premier ? `<p class="msg on info">${t('Votre compte existe déjà, mais il n\'a pas encore de mot de passe. Vous en choisissez un maintenant, une seule fois. Vos données ne changent pas.', 'Your account already exists but has no password yet. You choose one now, just once. Your data does not change.')}</p>` : '')
        + ecranCode(S.premier ? t('Un code vient d\'être envoyé à l\'adresse e-mail de votre compte.', 'A code has just been sent to your account\'s e-mail address.') : S.par === 'tel' ? t('Si un compte existe avec ce numéro, un code vient d\'être envoyé à l\'adresse e-mail de ce compte.', 'If an account exists with this number, a code has just been sent to that account\'s e-mail address.') : `${t('Si un compte existe avec cette adresse, un code vient d\'être envoyé à', 'If an account exists with this address, a code has just been sent to')} <b>${esc(S.email)}</b>.`) + retour;
      if (S.etape === 3) return tete + ecranNouveau(t('Enregistrer et entrer', 'Save and sign in')) + retour;
      return tete + `<p class="sm muted">${t('Indiquez votre e-mail ou votre numéro. Nous envoyons un code à l\'adresse e-mail de votre compte, puis vous choisissez un nouveau mot de passe.', 'Enter your e-mail or number. We send a code to your account\'s e-mail address, then you choose a new password.')}</p>${parQuoi()}${bouton(t('Recevoir le code', 'Send me the code'))}${retour}`;
    }
  };

  /* ----- Actions ----- */
  const $ = s => EL.querySelector(s);
  const dire = (cls, x) => { const m = $('#cx-m'); if (m) { m.className = 'msg on ' + cls; m.textContent = x; } };
  // Garde ce qui est tapé (sauf les mots de passe), pour ne rien perdre d'une étape ou d'une langue à l'autre
  const retenir = () => { [['email', '#cx-email'], ['num', '#cx-num'], ['iso', '#cx-num-ind'], ['prenom', '#cx-prenom'], ['nom', '#cx-nom'], ['civ', '#cx-civ'], ['pays', '#cx-pays'], ['cat', '#cx-cat']].forEach(([k, s]) => { const e = $(s); if (e) S[k] = e.value.trim(); }); };
  const aller = (ecran, etape = 1) => { if (S.ecran !== ecran) { S.premier = false; S.sansNumero = false; } S.ecran = ecran; S.etape = etape; if (etape === 1) S.code = ''; dessiner(true); };
  const qui = () => { if (S.par !== 'tel') return {email: S.email}; const n = lire(S.iso, S.num); return n || null; };
  const fini = () => {
    // L'indicatif réellement utilisé est retenu pour la prochaine connexion, même s'il a été tapé avec un « + »
    const n = lire(S.iso, S.num), iso = !n || String(TOUS[S.iso]) === n.indicatif ? S.iso : Object.keys(TOUS).find(k => String(TOUS[k]) === n.indicatif);
    memo('syx-deja', '1'); if (iso) memo('syx-ind', iso);
    S = {ecran: 'connexion', etape: 1, par: S.par, iso}; return O.entrer();
  };
  // Compte d'avant les mots de passe : on envoie le code tout de suite, sans faire retaper l'adresse
  const premierMdp = async () => {
    const r = await appel('code', {usage: 'mdp', ...qui(), langue: O.langue()});
    if (r.s !== 200) return dire('bad', texte(r.j.erreur));
    S.premier = true; S.ecran = 'oubli'; S.etape = 2; dessiner(true);
  };
  const inscrit = () => ({email: S.email, prenom: S.prenom, nom: S.nom, civilite: O.org ? '' : (S.civ || ''), pays: S.pays, categorie: O.org ? 'autre' : S.cat, ref: O.ref(), langue: O.langue(), ...(S.sansNumero ? {sans_numero: true} : lire(S.iso, S.num) || {})});
  const envoyer = async () => {
    const q = S.ecran === 'inscription' ? {email: S.email, ref: O.ref()} : qui();
    if (!q) return dire('bad', texte('numero'));
    const r = await appel('code', {usage: S.ecran === 'inscription' ? 'inscription' : 'mdp', ...q, langue: O.langue()});
    if (r.s === 200) { const renvoi = S.etape === 2; S.etape = 2; dessiner(true); if (renvoi) dire('ok', t('Nouveau code envoyé. Seul le dernier code reçu est valable.', 'New code sent. Only the latest code works.')); return; }
    if (r.j.erreur === 'sans-mdp') { S.par = 'email'; return premierMdp(); }
    if (r.j.erreur === 'compte-existe') { S.par = 'email'; aller('connexion'); return dire('info', t('Vous avez déjà un compte avec cette adresse. Connectez-vous avec votre mot de passe.', 'You already have an account with this address. Sign in with your password.')); }
    dire('bad', texte(r.j.erreur));
  };
  const numeroPris = () => {
    dire('bad', texte('numero-pris') + ' ');
    const m = $('#cx-m');
    m.insertAdjacentHTML('beforeend', `<br><button type="button" class="cx-lien" id="cx-autre">${t('Changer de numéro', 'Change number')}</button> <button type="button" class="cx-lien" id="cx-sans">${t('Continuer sans numéro', 'Continue without a number')}</button>`);
    $('#cx-autre').onclick = () => { S.num = ''; aller('inscription', 1); $('#cx-num').focus(); };
    $('#cx-sans').onclick = () => { S.sansNumero = true; S.etape = 3; dessiner(true); };
  };
  const nouveau = () => {
    const a = $('#cx-mdp1').value;
    if (a.length < 8) { dire('bad', texte('mdp-court')); return null; }
    if (a !== $('#cx-mdp2').value) { dire('bad', texte('different')); return null; }
    return a;
  };

  const valider = async () => {
    retenir();
    if (S.ecran === 'connexion') {
      const q = qui(); if (!q) return dire('bad', texte('numero'));
      const r = await appel('connexion', {...q, mdp: $('#cx-mdp').value});
      if (r.s === 200) return fini();
      return r.j.erreur === 'sans-mdp' ? premierMdp() : dire('bad', refus(r.j));
    }
    const inscription = S.ecran === 'inscription';
    if (S.etape === 1) {
      if (inscription) {
        if (!S.prenom) return dire('bad', texte('prenom'));
        S.sansNumero = false; if (!lire(S.iso, S.num)) return dire('bad', texte('numero'));
      }
      return envoyer();
    }
    if (S.etape === 2) {
      S.code = $('#cx-code').value.replace(/\D/g, '');
      const r = await appel('verifier', {usage: inscription ? 'inscription' : 'mdp', code: S.code, ...(inscription ? inscrit() : qui())});
      if (r.s === 200) { S.etape = 3; return dessiner(true); }
      return r.j.erreur === 'numero-pris' ? numeroPris() : dire('bad', texte(r.j.erreur));
    }
    const mdp = nouveau(); if (!mdp) return;
    const r = await appel(inscription ? 'inscription' : 'mdp', {...(inscription ? inscrit() : qui()), code: S.code, mdp, langue: O.langue()});
    if (r.s === 200) return fini();
    if (['expire', 'code', 'trop-code'].includes(r.j.erreur)) { S.etape = 2; dessiner(true); }
    r.j.erreur === 'numero-pris' ? numeroPris() : dire('bad', refus(r.j));
  };

  function dessiner(focus) {
    EL.innerHTML = `<form id="cx-f" novalidate autocomplete="on">${VUES[S.ecran]()}</form>`;
    brancherVoir(EL);
    EL.querySelectorAll('[data-ecran]').forEach(b => b.onclick = () => { retenir(); aller(b.dataset.ecran); });
    EL.querySelectorAll('[data-par]').forEach(b => b.onclick = () => { retenir(); S.par = b.dataset.par; dessiner(true); });
    // Le pays choisi règle l'indicatif, qu'on peut toujours changer
    if ($('#cx-pays')) $('#cx-pays').onchange = e => { const i = $('#cx-num-ind'); if (TOUS[e.target.value] && !$('#cx-num').value) i.value = e.target.value; };
    const occupe = async f => { const b = $('#cx-ok'); if (b.disabled) return; b.disabled = true; try { await f(); } finally { if (b.isConnected) b.disabled = false; } };
    $('#cx-f').onsubmit = e => { e.preventDefault(); occupe(valider); };
    if ($('#cx-renvoi')) $('#cx-renvoi').onclick = () => occupe(envoyer);
    if ($('#cx-retour')) $('#cx-retour').onclick = () => aller(S.ecran, 1);
    if (focus) { const i = [...EL.querySelectorAll('input:not([hidden])')].find(x => !x.value); if (i) i.focus({preventScroll: S.etape === 1}); }
  }

  const style = () => { if (document.getElementById('cx-style')) return; const s = document.createElement('style'); s.id = 'cx-style'; s.textContent = `
.login .cx{padding:30px;min-width:0}.login .cx form{padding:0}.cx h2.s{margin:0 0 4px}
.cx-on,.cx-par{display:grid;grid-template-columns:1fr 1fr;gap:4px;background:var(--bg);border:1px solid var(--rule);border-radius:14px;padding:4px}
.cx-on{margin-bottom:20px}.cx-par{margin-top:14px}
.cx-on button,.cx-par button{border:0;background:none;border-radius:10px;padding:11px 8px;font:650 14px system-ui,sans-serif;color:var(--soft);cursor:pointer;min-height:44px}
.cx-on [aria-pressed=true]{background:var(--navy);color:#fff}.cx-par [aria-pressed=true]{background:#fff;color:var(--ink);box-shadow:0 1px 3px rgba(16,38,83,.18)}
.cx-tel{display:grid;grid-template-columns:minmax(0,9.5em) minmax(0,1fr);gap:10px;align-items:end}.cx-tel .i{height:44px}.cx-deux{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 10px}
.cx-mdp{position:relative}.cx-mdp input.i{padding-right:78px}.cx-mdp button{position:absolute;right:4px;top:0;bottom:0;border:0;background:none;padding:0 12px;font:650 13px system-ui,sans-serif;color:var(--info);cursor:pointer}
.cx-lien{border:0;background:none;padding:8px 2px;font:600 14px system-ui,sans-serif;color:var(--info);text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.cx-droite{text-align:right;margin:2px 0 0}.cx-bas{text-align:center;margin:14px 0 0;font-size:14px;color:var(--soft);display:flex;flex-wrap:wrap;gap:0 14px;justify-content:center;align-items:center}
.cx-et{list-style:none;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:12px 0 16px;padding:0;font-size:13px;line-height:1.3;color:var(--soft);text-align:center}
.cx-et li{display:flex;flex-direction:column;align-items:center;gap:5px}.cx-et i{font-style:normal;font-weight:700;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:var(--bg);border:1px solid var(--rule);font-size:12px}
.cx-et .ici{color:var(--ink);font-weight:700}.cx-et .ici i{background:var(--navy);border-color:var(--navy);color:#fff}.cx-et .fait i{background:var(--okbg);border-color:var(--okbg);color:var(--ok)}
.cx-on button:focus-visible,.cx-par button:focus-visible,.cx-lien:focus-visible,.cx-mdp button:focus-visible{outline:2px solid var(--gold);outline-offset:1px}
@media (max-width:820px){.login .cx{order:-1;padding:22px 18px}}`; document.head.appendChild(s); };

  /* Page d'entrée. Une personne invitée par un ambassadeur, ou venue du bouton « Créer un compte », arrive sur l'inscription. */
  function monter(el, outils) {
    O = outils; EL = el; style();
    if (!S.ecran) {
      const q = new URLSearchParams(location.search);
      S.ecran = q.has('creer') || (O.ref() && !memo('syx-deja') && !q.has('connexion')) ? 'inscription' : 'connexion';
      S.iso = memo('syx-ind') || '';
    }
    dessiner(false);
  }

  /* Paramètres d'une personne connectée : son numéro et son mot de passe */
  function securite(el, outils, compte, change) {
    O = outils; style();
    const iso = memo('syx-ind') || (TOUS[compte.pays] ? compte.pays : '');
    el.innerHTML = `<h2 class="s">${t('Connexion et mot de passe', 'Sign-in and password')}</h2><p class="muted sm">${t('E-mail', 'E-mail')} : <b>${esc(compte.email)}</b><br>${t('Numéro', 'Number')} : <b>${compte.telephone ? esc(compte.telephone) : t('aucun', 'none')}</b></p>
      <form id="sx-tel" novalidate>${champTel('sx-num', iso, '')}<button class="btn line" style="margin-top:12px">${compte.telephone ? t('Changer de numéro', 'Change number') : t('Ajouter mon numéro', 'Add my number')}</button><div class="msg" role="status"></div></form>
      <form id="sx-mdp" novalidate style="margin-top:18px;border-top:1px solid var(--rule);padding-top:8px"><input type="text" autocomplete="username" value="${esc(compte.email)}" hidden>
        ${compte.mot_de_passe ? champMdp('sx-0', t('Mot de passe actuel', 'Current password'), 'current-password') : ''}${champMdp('sx-1', t('Nouveau mot de passe', 'New password'), 'new-password', aideMdp())}${champMdp('sx-2', t('Confirmez le mot de passe', 'Confirm the password'), 'new-password')}
        <button class="btn gold" style="margin-top:14px">${compte.mot_de_passe ? t('Changer mon mot de passe', 'Change my password') : t('Enregistrer mon mot de passe', 'Save my password')}</button><div class="msg" role="status"></div></form>`;
    brancherVoir(el);
    const q = s => el.querySelector(s);
    const soumettre = (sel, f) => { const form = q(sel), m = form.querySelector('.msg'), b = form.querySelector('.btn'); form.onsubmit = async e => { e.preventDefault(); b.disabled = true; const [cls, x] = await f(); if (!form.isConnected) return; b.disabled = false; m.className = 'msg on ' + cls; m.textContent = x; if (cls === 'ok' && window.SYXVert) SYXVert.bouton(b); }; };
    const apres = (sel, x) => { change(); const m = document.querySelector(sel + ' .msg'); if (m) { m.className = 'msg on ok'; m.textContent = x; if (window.SYXVert) SYXVert.bouton(m.closest('form').querySelector('.btn')); } return ['ok', x]; };
    soumettre('#sx-tel', async () => {
      const i = q('#sx-num-ind').value, n = lire(i, q('#sx-num').value); if (!n) return ['bad', texte('numero')];
      const r = await appel('securite', {action: 'telephone', ...n}); if (r.s !== 200) return ['bad', texte(r.j.erreur)];
      if (i) memo('syx-ind', i); compte.telephone = r.j.telephone;
      return apres('#sx-tel', t('Numéro enregistré. Vous pouvez vous connecter avec lui et votre mot de passe.', 'Number saved. You can sign in with it and your password.'));
    });
    soumettre('#sx-mdp', async () => {
      const a = q('#sx-1').value; if (a.length < 8) return ['bad', texte('mdp-court')]; if (a !== q('#sx-2').value) return ['bad', texte('different')];
      const r = await appel('securite', {action: 'mdp', actuel: q('#sx-0') ? q('#sx-0').value : '', mdp: a, langue: O.langue()}); if (r.s !== 200) return ['bad', texte(r.j.erreur)];
      compte.mot_de_passe = true; memo('syx-deja', '1');
      return apres('#sx-mdp', t('Mot de passe enregistré. Vos autres appareils ont été déconnectés.', 'Password saved. Your other devices have been signed out.'));
    });
  }
  // `retenir` : à appeler avant un changement de langue, pour garder ce qui est déjà tapé
  return {monter, securite, retenir: () => { if (EL && EL.isConnected && $('#cx-f')) retenir(); }};
})();
