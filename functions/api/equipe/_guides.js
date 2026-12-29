// Les guides des postes : un texte court par poste, plus des modèles de réponse. Le fondateur les lit, les corrige et choisit
// à qui il les partage dans /admin (« Vie de l'équipe », « Guides des postes ») ; chaque membre lit les siens dans /espace.
//   reglages 'guides_partages'   {guide: {postes: ['contenus', …], comptes: [12, …]}}
//   reglages 'guide_texte_<clé>' le texte corrigé par le fondateur (sinon celui de ce fichier)
// Les textes restent ici, côté serveur : un guide n'est envoyé qu'aux personnes à qui il est partagé.
// Ce fichier n'exporte aucun gestionnaire de requête : il ne crée donc aucune adresse.
//
// Écriture d'un guide : « ## » commence un titre, « - » une puce, [mot](https://…) un lien, et un texte à copier va
// entre une ligne « >>> Son nom » et une ligne « <<< ».

import {tachesDe, POSTES} from '../_base.js';

const L = {
  ecrits: '[Rédigez des écrits professionnels](https://openclassrooms.com/fr/courses/4929676-redigez-des-ecrits-professionnels) : un cours gratuit d\'OpenClassrooms, environ 4 heures.',
  verifier: '[Conseils pour vérifier les faits](https://africacheck.org/fr/impliquez-vous/conseils-pour-verifier-les-faits), par Africa Check.',
  faux: '[Détecter le faux et les canulars en ligne](https://africacheck.org/fr/fact-checks/guides/guide-comment-detecter-le-faux-et-les-canulars-en-ligne), par Africa Check.',
  offres: '[Reconnaître une fausse offre d\'emploi](https://www.francetravail.fr/candidat/soyez-vigilants/fausses-offres-d-emploi.html), par France Travail. Les signes d\'alerte sont les mêmes partout.',
  cnil: '[Associations et données personnelles](https://cnil.fr/fr/mon-quotidien/associations), par la CNIL. C\'est la règle française, mais les bons réflexes valent partout.',
  admins: '[Être un bon administrateur](https://www.whatsapp.com/communities/learning/beingagoodadmin?lang=fr), par WhatsApp.',
  chaines: '[Règles des chaînes WhatsApp](https://www.whatsapp.com/legal/channels-guidelines?lang=fr_FR) : ce qui peut faire suspendre une chaîne.'
};

export const GUIDES = {
  bienvenue: {titre: 'Bienvenue dans l\'équipe', pour: 'À partager avec tout le monde, le premier jour.', texte: `SYX Africa aide les jeunes d'Afrique à trouver des bourses, des écoles, des stages, des emplois et des concours. Beaucoup n'ont personne pour les guider. Ce que nous publions peut changer leur parcours, et une erreur peut leur coûter une année.

## Nos cinq règles
- Une information se vérifie sur sa source officielle avant d'être proposée ou partagée.
- Nous ne demandons jamais d'argent à un jeune, et nous ne promettons ni bourse, ni visa, ni emploi.
- Les noms, numéros et adresses que vous voyez restent dans l'équipe.
- Quand vous ne savez pas, dites-le et demandez. Personne ne vous le reprochera.
- Vous préparez et vous conseillez. Le fondateur garde les décisions qui engagent SYX Africa.

## Vos premiers jours
- Lisez votre engagement et acceptez-le, dans « Annuaire et documents ».
- Complétez votre fiche dans l'annuaire, pour que l'équipe vous connaisse.
- Ouvrez « Mon poste » et faites le tour des écrans.
- Présentez-vous en deux phrases dans « Discussions ».

## Chaque semaine
- Regardez vos « Tâches » et mettez-les à jour.
- Envoyez un court rapport : ce qui est fait, ce qui bloque, ce que vous ferez ensuite. Cinq lignes suffisent.

## Prévenez le fondateur tout de suite
- Une personne semble en danger, ou parle de se faire du mal.
- Quelqu'un demande de l'argent au nom de SYX Africa.
- Des informations personnelles ont été vues ou envoyées par erreur.
- Vous pensez que quelqu'un d'autre utilise votre compte.

## Pour aller plus loin
- ${L.verifier}
- ${L.cnil}`},

  messages: {titre: 'Répondre aux messages', pour: 'Pour la personne qui répond à la page Contact, par exemple une secrétaire.', texte: `Vous êtes la première voix de SYX Africa. Vous répondez à tout le monde : élèves, parents, écoles et sponsors.

## La règle à retenir
Vous répondez, vous informez et vous fixez des rendez-vous. Avant de promettre un prix, un partenariat, un paiement ou une publication, demandez l'accord du fondateur.

## Chaque jour
- Lisez tous les nouveaux messages avant de commencer à répondre. Traitez d'abord ce qui est urgent : un danger, une arnaque, une date limite proche.
- Essayez de répondre sous deux jours ouvrés. Si la réponse demande du temps, dites-le à la personne.
- Partez d'un modèle de réponse, puis adaptez-le. Une réponse copiée sans être relue se voit tout de suite.

## Une bonne réponse
- Elle répond à la question posée, dès la première phrase.
- Elle donne un lien précis, pas seulement l'adresse du site.
- Elle dit une seule chose à faire ensuite.
- Elle reste polie, même si le message ne l'est pas.
- Elle est dans la langue de la personne.

## Demandez d'abord au fondateur
- Un prix, une remise, un contrat ou un remboursement.
- Un partenariat ou la présence d'un logo sur le site.
- Une demande de journaliste ou d'une autorité.
- Une plainte ou une menace.

## Si une personne semble en danger
Prévenez le fondateur tout de suite, par téléphone ou WhatsApp, sans attendre le rapport. Répondez avec douceur, conseillez-lui de parler à un adulte de confiance et d'appeler les secours de son pays. Vous n'êtes pas seul à porter cela, et vous n'avez pas à jouer le rôle d'un médecin.

## À ne jamais faire
- Demander un mot de passe, un code reçu par e-mail ou une copie de pièce d'identité.
- Donner le numéro ou l'adresse d'une autre personne.
- Remplir une candidature à la place d'un jeune.

## Pour aller plus loin
- ${L.ecrits}
- ${L.offres}
- ${L.cnil}`},

  modeles: {titre: 'Modèles de réponse', pour: 'À partager avec la personne qui répond aux messages. Utile aussi pour les partenariats.', texte: `Copiez un modèle, remplacez ce qui est entre crochets, puis relisez. N'écrivez ni « Bonjour » ni signature si vous répondez depuis votre espace : ils s'ajoutent tout seuls. Si vous répondez depuis une messagerie, ajoutez-les.

## Une question sur une bourse
>>> Français
Merci pour votre message. Pour [votre niveau et votre pays], je vous conseille de regarder d'abord cette bourse : [lien de la fiche].

Lisez bien les conditions et la date limite sur le site officiel, dont le lien est sur la fiche. La candidature se fait directement là-bas. SYX Africa ne reçoit pas les dossiers et ne demande jamais d'argent.

Vous pouvez aussi voir toutes les bourses ici : https://syxafrica.com/#bourses
<<<
>>> English
Thank you for your message. For [your level and country], I suggest you start with this scholarship: [link to the entry].

Please read the conditions and the deadline on the official website, linked from the entry. You apply directly there. SYX Africa does not receive applications and never asks for money.

You can also see all scholarships here: https://syxafrica.com/#bourses
<<<

## Une question sur une école
>>> Français
Merci pour votre message. Voici la fiche de l'école : [lien de la fiche].

Pour les frais, les dates d'inscription et la reconnaissance du diplôme, demandez une confirmation directement à l'école avant de payer quoi que ce soit. Ces informations changent souvent d'une année à l'autre.

Pour comparer avec d'autres écoles : https://syxafrica.com/#ecoles
<<<
>>> English
Thank you for your message. Here is the school's entry: [link to the entry].

For fees, registration dates and recognition of the degree, please confirm directly with the school before paying anything. This information often changes from one year to the next.

To compare with other schools: https://syxafrica.com/#ecoles
<<<

## Une école veut corriger sa fiche
>>> Français
Merci de nous aider à garder des informations justes. Vous pouvez envoyer la correction avec ce formulaire : https://syxafrica.com/#fiche-ecole

Nous vérifions que la demande vient bien de l'école, puis nous mettons la fiche à jour.
<<<
>>> English
Thank you for helping us keep our information accurate. You can send the correction with this form: https://syxafrica.com/#fiche-ecole

We check that the request really comes from the school, then we update the entry.
<<<

## Un sponsor ou un partenaire
>>> Français
Merci de votre intérêt pour SYX Africa. Vous trouverez une présentation ici : https://syxafrica.com/#devenir-sponsor

Pour préparer un échange utile, pouvez-vous me dire en quelques mots ce que vous souhaitez soutenir et dans quels pays ? Je transmets votre demande au fondateur et je vous propose un rendez-vous le [jour] à [heure], ou à un autre moment qui vous convient.
<<<
>>> English
Thank you for your interest in SYX Africa. You will find a presentation here: https://syxafrica.com/#devenir-sponsor

To prepare a useful conversation, could you tell me briefly what you would like to support, and in which countries? I am passing your request on to the founder, and I suggest a meeting on [day] at [time], or at another time that suits you.
<<<

## Un problème de compte
>>> Français
Merci de nous avoir prévenus. Essayez d'abord ceci :
- Ouvrez https://syxafrica.com/espace/ et choisissez « Mot de passe oublié ? ».
- Attendez l'e-mail avec le code, et regardez aussi dans les courriers indésirables.
- Vérifiez que l'adresse est bien celle de votre inscription.

Si cela ne marche toujours pas, répondez-moi en précisant ce que vous voyez à l'écran. Ne m'envoyez ni votre mot de passe ni votre code : nous ne les demandons jamais.
<<<
>>> English
Thank you for letting us know. Please try this first:
- Open https://syxafrica.com/espace/ and choose “Forgot password?”.
- Wait for the e-mail with the code, and check your spam folder too.
- Make sure the address is the one you signed up with.

If it still does not work, reply and describe what you see on the screen. Do not send me your password or your code: we never ask for them.
<<<

## Une arnaque ou une offre douteuse
>>> Français
Merci de nous avoir alertés, vous protégez d'autres jeunes. N'envoyez pas d'argent et ne donnez aucun document à ces personnes.

Pouvez-vous me donner le lien ou le nom exact de l'offre ? Vous pouvez aussi la signaler ici : https://syxafrica.com/#signaler

Si vous avez déjà payé, contactez vite votre banque ou votre opérateur mobile, gardez les messages comme preuves et portez plainte.
<<<
>>> English
Thank you for alerting us. You are protecting other young people. Do not send money and do not give these people any document.

Could you give me the link or the exact name of the offer? You can also report it here: https://syxafrica.com/#signaler

If you have already paid, contact your bank or mobile operator quickly, keep the messages as evidence and report it to the police.
<<<

## Un remerciement ou un encouragement
>>> Français
Merci beaucoup pour vos mots, ils font plaisir à toute l'équipe. Si SYX Africa vous a aidé, parlez-en à un ami qui cherche une bourse ou une école.

Vous pouvez aussi raconter votre expérience ici : https://syxafrica.com/#participer
<<<
>>> English
Thank you very much for your kind words, they mean a lot to the whole team. If SYX Africa has helped you, tell a friend who is looking for a scholarship or a school.

You can also share your experience here: https://syxafrica.com/#participer
<<<

## Quand vous n'avez pas encore la réponse
>>> Français
Merci pour votre message. Je n'ai pas encore la réponse et je préfère vérifier plutôt que de vous donner une information fausse. Je reviens vers vous avant le [jour].
<<<
>>> English
Thank you for your message. I do not have the answer yet, and I would rather check than give you wrong information. I will get back to you before [day].
<<<`},

  contenus: {titre: 'Responsable contenus', pour: 'Pour la personne qui garde le site juste et à jour.', texte: `Vous êtes le gardien de l'exactitude du site. Une date fausse peut faire manquer une bourse à un jeune.

## Chaque semaine
- Ouvrez « À corriger » et commencez par les dates dépassées.
- Regardez « Ferment bientôt » et vérifiez que chaque date limite est toujours la bonne.
- Relisez les « Propositions reçues » et donnez votre avis, avec une courte raison.

## Vérifier une fiche
- Ouvrez le site officiel de l'organisme, pas un blog qui en parle.
- Contrôlez quatre choses : la date limite, le public visé, les frais et le lien pour postuler.
- Si l'année n'est pas écrite, ne la devinez pas. Attendez le nouveau communiqué.
- Aucune source officielle ? Donnez l'avis « À revoir ».

## Bien écrire
- Des phrases courtes et des mots simples.
- Les conditions importantes d'abord : pays, niveau, âge.
- Jamais de copier-coller d'un autre site.

## Demandez d'abord au fondateur
- Retirer une fiche qui n'est ni fausse ni expirée.
- Ajouter une opportunité payante à la candidature.

## Pour aller plus loin
- ${L.verifier}
- ${L.faux}
- ${L.ecrits}`},

  communication: {titre: 'Chargé de communication', pour: 'Pour la personne qui publie sur la chaîne WhatsApp et la page Facebook.', texte: `Vous faites connaître les bonnes opportunités au bon moment, sur la chaîne WhatsApp et la page Facebook.

## Chaque jour
- Ouvrez « À publier aujourd'hui » et choisissez une ou deux idées, pas plus.
- Ouvrez la fiche avant de partager : la date et le lien doivent être justes.
- Publiez le texte avec son image, puis vérifiez le résultat sur un téléphone.

## Une bonne publication
- La première ligne dit pour qui c'est et ce qu'on y gagne.
- La date limite est toujours écrite.
- Un seul lien, celui de la fiche.
- Des mots simples et peu de majuscules.

## Le rythme
Mieux vaut une publication utile par jour que dix en une heure. Trop de messages font partir les abonnés.

## À ne jamais faire
- Annoncer une bourse comme « garantie » ou « facile ».
- Utiliser la photo d'une personne sans son accord.
- Se disputer dans les commentaires. Répondez une fois, poliment, puis arrêtez.

## Demandez d'abord au fondateur
- Toute publicité payante, et tout partage pour un sponsor.
- Une réponse à une critique publique ou à un journaliste.

## Pour aller plus loin
- ${L.chaines}
- ${L.faux}
- L'onglet « Bien publier » de votre poste.`},

  community: {titre: 'Community manager', pour: 'Pour la personne qui anime la communauté.', texte: `Vous faites vivre la communauté : vous partagez, vous écoutez et vous faites remonter ce que disent les jeunes.

## Chaque semaine
- Partagez deux ou trois opportunités avec les textes de « À partager ».
- Lisez les « Signalements des visiteurs » et donnez votre avis.
- Notez les questions qui reviennent souvent et mettez-les dans votre rapport. Elles montrent ce qui manque au site.
- Proposez un témoignage ou une citation, avec l'accord de la personne.

## Animer un groupe
- Accueillez les nouveaux et rappelez les règles avec le sourire.
- Répondez à une question par un lien précis du site.
- Un message d'arnaque ? Retirez-le, expliquez pourquoi au groupe et signalez-le.
- Un échange privé qui met mal à l'aise ? Arrêtez-le et prévenez le fondateur.

## Protéger les plus jeunes
Des mineurs nous lisent. Ne demandez pas leur photo, leur adresse ou leur numéro, et n'organisez aucune rencontre.

## Demandez d'abord au fondateur
- Créer un nouveau groupe ou une nouvelle page au nom de SYX Africa.
- Un concours ou un cadeau.

## Pour aller plus loin
- ${L.admins}
- ${L.offres}`},

  partenariats: {titre: 'Responsable partenariats', pour: 'Pour la personne qui suit les écoles, les entreprises et les sponsors.', texte: `Vous construisez des relations de confiance avec les écoles, les entreprises, les fondations et les sponsors.

## Chaque semaine
- Commencez par les « Relances du jour ».
- Après chaque échange, notez ce qui a été dit et la prochaine action, avec une date.
- Examinez les « Organisations » qui s'inscrivent et donnez votre avis.

## Avant de contacter une organisation
- Vérifiez qu'elle existe : site officiel, adresse, numéro trouvé par vous-même.
- Cherchez ce qu'elle fait déjà pour les jeunes.
- Préparez une phrase : ce que nous lui proposons, et pourquoi elle.

## Relancer
Relancez une semaine après le premier message, puis une dernière fois deux semaines plus tard. Sans réponse, notez-le et passez à une autre.

## La règle à retenir
Vous pouvez présenter, écouter et fixer un rendez-vous. Le fondateur décide seul des prix, des contreparties et des signatures. Un partenaire qui paie n'obtient jamais un meilleur avis sur la qualité de ses offres.

## Pour aller plus loin
- [Construire un dossier de sponsoring](https://www.jeveuxaider.gouv.fr/engagement/dossier-sponsoring-association/), par JeVeuxAider.gouv.fr.
- [Dix questions sur les partenariats](https://www.associatheque.fr/fr/fichiers/bao/fiche-memo-association-partenariat.pdf), par Associathèque. Les règles fiscales citées sont françaises.
- ${L.ecrits}`},

  ambassadeurs: {titre: 'Coordinateur des ambassadeurs', pour: 'Pour la personne qui anime le programme Ambassadeurs.', texte: `Vous accompagnez les ambassadeurs, qui font connaître SYX Africa autour d'eux. Ils sont bénévoles : votre attention est leur premier encouragement.

## Chaque semaine
- Lisez les « Candidatures » et donnez votre avis, avec une raison.
- Vérifiez les « Actions déclarées » : un lien ou une preuve simple suffit.
- Écrivez à un ou deux ambassadeurs devenus silencieux. Demandez des nouvelles avant de parler de points.

## Lire une candidature
- La personne explique-t-elle clairement ce qu'elle veut faire ?
- A-t-elle une vraie communauté : lycée, campus, quartier, association ?
- A-t-elle compris qu'on ne demande jamais d'argent ?

## Bien accueillir
- Envoyez un mot personnel dans les premiers jours.
- Proposez une première action facile, par exemple partager une bourse dans sa classe.
- Remerciez en public et corrigez en privé.

## Signes d'alerte
- Beaucoup de filleuls en très peu de temps.
- Plusieurs comptes qui se ressemblent.
- Un ambassadeur qui demande de l'argent ou promet une bourse. Prévenez le fondateur le jour même.

## Demandez d'abord au fondateur
- Suspendre un ambassadeur, changer des points ou promettre une récompense.

## Pour aller plus loin
- [Recruter et fidéliser des bénévoles](https://www.jeveuxaider.gouv.fr/engagement/comment-recruter-et-fideliser-des-benevoles), par JeVeuxAider.gouv.fr.
- ${L.admins}`},

  moderation: {titre: 'Modérateur des offres', pour: 'Pour la personne qui vérifie les offres et les signalements.', texte: `Vous protégez les jeunes contre les fausses offres. En cas de doute, le doute profite au jeune, pas à l'annonce.

## Chaque jour si possible
- Lisez d'abord les « Signalements », surtout ceux qui parlent d'argent.
- Vérifiez les « Envois des organisations ».
- Une fois par semaine, passez en revue le « Contrôle des offres en ligne ».

## Vérifier une offre
- Cherchez vous-même le site officiel de l'organisation. N'utilisez pas seulement le lien fourni.
- L'offre y figure-t-elle aussi ? Sinon, demandez une confirmation par un contact trouvé sur ce site.
- L'adresse e-mail correspond-elle au nom de l'organisation ?

## Signes d'alerte
- On demande de l'argent, des coordonnées bancaires ou l'achat de matériel.
- Le salaire est très élevé pour un travail vague.
- Tout se passe sur WhatsApp, sans entretien.
- On pousse à répondre tout de suite.
- Beaucoup de fautes, ou un logo copié.

## Donner son avis
- « Favorable » : vous avez trouvé une preuve.
- « À revoir » : il manque une information. Dites laquelle.
- « Arnaque probable » : écrivez les signes que vous avez vus. Des faits, pas d'insultes.

## À ne jamais faire
- Accuser publiquement une entreprise.
- Envoyer vos propres documents pour « tester » une offre.

## Pour aller plus loin
- ${L.offres}
- ${L.faux}`},

  consultant: {titre: 'Consultant', pour: 'Pour les consultants qui vous conseillent.', texte: `Vous apportez un regard extérieur. Vous conseillez, le fondateur décide et publie.

## Commencer une mission
- Reformulez la question en une phrase et faites-la confirmer.
- Convenez de ce que vous remettrez, et à quelle date.
- Listez les informations qui vous manquent et demandez-les tôt.

## Une bonne recommandation
- Un constat, avec les faits et leur source.
- Une proposition concrète, avec les étapes dans l'ordre.
- L'effet attendu et l'effort nécessaire. L'équipe est petite et le budget limité : une idée simple et gratuite vaut souvent mieux.
- Ce qui pourrait mal se passer.

Trois recommandations bien choisies valent mieux que vingt.

## Pendant la mission
- Notez votre temps au fur et à mesure.
- Un retard ou une difficulté ? Dites-le dès que vous le voyez.
- Remettez un résumé d'une page avant le détail.

## Confidentialité
- Ce que vous voyez ici reste entre le fondateur et vous.
- Signalez tout lien personnel avec une organisation dont vous parlez.

## Pour aller plus loin
- [Mener un projet de consulting](https://em-lyon.com/fr/executive/guides/projet-de-consulting), par emlyon business school.
- [Initiez-vous à la gestion de projet](https://openclassrooms.com/fr/courses/8744811-initiez-vous-a-la-gestion-de-projet) : un cours gratuit d'OpenClassrooms.`}
};
const CLES = Object.keys(GUIDES);
export const estGuide = k => typeof k === 'string' && CLES.includes(k);

/* Qui reçoit quoi */
export const lirePartages = async DB => {
  const r = await DB.prepare("SELECT valeur FROM reglages WHERE cle = 'guides_partages'").first();
  let v = {}; try { v = JSON.parse(r.valeur) || {}; } catch (e) {}
  return Object.fromEntries(CLES.map(k => [k, {postes: ((v[k] || {}).postes || []).filter(p => POSTES[p]), comptes: ((v[k] || {}).comptes || []).filter(Number.isInteger)}]));
};
/* Un poste couvre aussi la tâche du même nom, comme dans « Équipe et accès » */
export const recoit = (P, eq) => !!eq && (P.comptes.includes(eq.compte_id) || P.postes.some(p => eq.poste === p || tachesDe(eq).includes(p)));
export const guidesPour = async (DB, id) => {
  const eq = await DB.prepare('SELECT * FROM equipe WHERE compte_id = ?').bind(id).first(); if (!eq) return [];
  const P = await lirePartages(DB); return CLES.filter(k => recoit(P[k], eq));
};
export const lireGuides = async (DB, cles) => {
  const T = Object.fromEntries((await DB.prepare("SELECT cle, valeur FROM reglages WHERE cle LIKE 'guide\\_texte\\_%' ESCAPE '\\'").all()).results.map(x => [x.cle.slice(12), x.valeur]));
  return cles.map(k => ({cle: k, titre: GUIDES[k].titre, texte: T[k] || GUIDES[k].texte, change: !!T[k]}));
};
