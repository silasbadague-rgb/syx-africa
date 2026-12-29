// Guides des postes, côté fondateur (voir ../equipe/_guides.js). Réservé : clé ADMIN_KEY.
//   GET                                                       tous les guides, et avec qui chacun est partagé
//   POST {quoi: 'partager', guide, postes, comptes, prevenir}  prevenir : e-mail aux personnes qui le reçoivent pour la première fois
//   POST {quoi: 'texte', guide, texte}                         texte vide : revenir au texte d'origine

import {json, ensure, adminCheck, readBody, cleanLong, logJ, POSTES, sendMail, canMail, siteUrl, salut, nomComplet} from '../_base.js';
import {lettre} from '../_mail.js';
import {GUIDES, estGuide, lirePartages, lireGuides, recoit} from '../equipe/_guides.js';

const MAX_MAILS = 40;
const garder = (DB, cle, valeur) => DB.prepare('INSERT INTO reglages (cle, valeur) VALUES (?, ?) ON CONFLICT(cle) DO UPDATE SET valeur = excluded.valeur').bind(cle, valeur).run();

export async function onRequestGet({request, env}) {
  const deny = adminCheck(request, env); if (deny) return deny;
  await ensure(env.DB);
  const P = await lirePartages(env.DB), L = await lireGuides(env.DB, Object.keys(GUIDES));
  return json({etat: 'ok', email: canMail(env), guides: L.map(g => ({...g, pour: GUIDES[g.cle].pour, ...P[g.cle]}))});
}

export async function onRequestPost({request, env}) {
  const deny = adminCheck(request, env); if (deny) return deny;
  const [b, err] = await readBody(request, 1e5); if (err) return err;
  const DB = env.DB; await ensure(DB);
  if (!estGuide(b.guide)) return json({erreur: 'guide'}, 404);
  const titre = GUIDES[b.guide].titre;

  if (b.quoi === 'texte') {
    const texte = cleanLong(b.texte, 30000);
    if (texte && texte !== GUIDES[b.guide].texte) await garder(DB, 'guide_texte_' + b.guide, texte);
    else await DB.prepare('DELETE FROM reglages WHERE cle = ?').bind('guide_texte_' + b.guide).run();
    await logJ(env, 'Fondateur', texte ? 'Guide modifié' : 'Guide remis à l\'origine', titre);
    return json({ok: true});
  }

  if (b.quoi === 'partager') {
    const P = await lirePartages(DB), avant = P[b.guide];
    const E = (await DB.prepare('SELECT e.*, c.prenom, c.nom, c.email, c.langue, c.civilite FROM equipe e JOIN comptes c ON c.id = e.compte_id').all()).results;
    const apres = {postes: Object.keys(POSTES).filter(k => (Array.isArray(b.postes) ? b.postes : []).includes(k)), comptes: E.map(e => e.compte_id).filter(id => (Array.isArray(b.comptes) ? b.comptes : []).includes(id))};
    await garder(DB, 'guides_partages', JSON.stringify({...P, [b.guide]: apres}));
    const ont = E.filter(e => recoit(apres, e));
    await logJ(env, 'Fondateur', 'Guide partagé', `${titre} · ${ont.length} personne(s)`);
    let envois = 0;
    if (b.prevenir === true && canMail(env)) {
      const lien = `${siteUrl(env)}/espace/#guides`, neufs = ont.filter(e => !recoit(avant, e)).slice(0, MAX_MAILS);
      envois = (await Promise.all(neufs.map(c => {
        const en = c.langue === 'en', sujet = en ? `A guide for you: ${titre}` : `Un guide pour vous : ${titre}`;
        const m = lettre(env, {en, sujet, titre: en ? 'A guide for you' : 'Un guide pour vous', salut: salut(nomComplet(c), en, c.civilite), blocs: en
          ? [`The founder is sharing the guide “${titre}” with you (in French). It is short, and you can come back to it whenever you like.`, {bouton: ['Read the guide', lien]}]
          : [`Le fondateur partage avec vous le guide « ${titre} ». Il est court, et vous pouvez y revenir quand vous voulez.`, {bouton: ['Lire le guide', lien]}]});
        return sendMail(env, c.email, sujet, m.text, m.html).catch(() => false);
      }))).filter(Boolean).length;
    }
    return json({ok: true, personnes: ont.length, envois});
  }
  return json({erreur: 'action'}, 400);
}
