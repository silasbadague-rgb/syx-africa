/* SYX Africa : les pages lues par Google (/bourses, /bourses/chevening, /concours, /en/bourses…).
   Chaque page est fabriquée à la demande à partir des fichiers data/ : quand la mise à jour du matin change
   une bourse ou un concours, la page et le plan du site (/sitemap.xml) suivent tout seuls.
   Ce fichier n'exporte aucun gestionnaire de requête : il ne crée donc aucune adresse. */

import {SECURITE} from './_securite.js';

export const SITE = 'https://syxafrica.com';

/* L'ordre est celui du menu. `f` : fichiers de data/ ; `fiches` : une page par élément de la liste. */
const RUB = {
  bourses: {f: ['bourses'], fiches: true, img: 'partage-bourse',
    nom: ['Bourses', 'Scholarships'], h1: ['Bourses d’études pour les jeunes d’Afrique', 'Scholarships for young Africans'],
    dek: ['Programmes de licence, de master, de doctorat et de leadership ouverts aux jeunes de toute l’Afrique, avec la date limite, les conditions et le lien officiel.', 'Bachelor’s, master’s, PhD and leadership programmes open to young people across Africa, with deadlines, conditions and the official link.']},
  concours: {f: ['concours'], fiches: true, img: 'partage',
    nom: ['Concours', 'Competitions'], h1: ['Concours et prix en Afrique', 'Entrance exams and prizes in Africa'],
    dek: ['Concours des grandes écoles, de la santé, de l’administration et des forces de défense, prix pour entrepreneurs, concours d’écriture et olympiades : dates, conditions et lien officiel.', 'Entrance exams for major schools, health, public administration and the armed forces, prizes for entrepreneurs, writing contests and olympiads: dates, conditions and the official link.']},
  emplois: {f: ['offres', 'emplois'], img: 'partage-emploi',
    nom: ['Stages et emplois', 'Internships and jobs'], h1: ['Stages et emplois en Afrique', 'Internships and jobs in Africa'],
    dek: ['Offres de stage et d’emploi avec leur date limite, leurs conditions et le lien pour postuler.', 'Internship and job offers with their deadline, conditions and the link to apply.']},
  formations: {f: ['formations'], img: 'partage-formation',
    nom: ['Formations gratuites', 'Free courses'], h1: ['Formations gratuites en ligne', 'Free online courses'],
    dek: ['Des cours et des certificats gratuits, à suivre avec un simple téléphone.', 'Free courses and certificates you can follow with just a phone.']},
  ecoles: {f: ['ecoles', 'ecoles-liste'], img: 'partage',
    nom: ['Écoles et universités', 'Schools and universities'], h1: ['Écoles et universités d’Afrique', 'Schools and universities in Africa'],
    dek: ['Un annuaire des universités, grandes écoles et instituts de toute l’Afrique, pays par pays, avec le lien officiel.', 'A directory of universities, specialised schools and institutes across Africa, country by country, with the official link.']},
  filieres: {f: ['filieres', 'filieres-en'], img: 'partage',
    nom: ['Choisir sa filière', 'Choose your field'], h1: ['Choisir sa filière après le bac', 'Choose your field of study'],
    dek: ['Avant de vous inscrire, regardez à qui chaque filière convient, quel bac il faut et quels parcours elle ouvre.', 'Before you enrol, see who each field suits, what you need to enter and which paths it opens.']},
  agriculture: {f: ['agriculture'], img: 'partage',
    nom: ['Agriculture', 'Agriculture'], h1: ['Agriculture : financements, formations et concours', 'Agriculture: funding, training and prizes'],
    dek: ['Subventions, prêts, formations, stages et incubateurs pour les jeunes qui se lancent dans l’agriculture en Afrique.', 'Grants, loans, courses, internships and incubators for young people going into farming in Africa.']},
  agenda: {f: ['evenements'], img: 'partage',
    nom: ['Agenda', 'Events'], h1: ['Agenda : salons, portes ouvertes et grandes journées', 'Events: fairs, open days and key dates'],
    dek: ['Salons étudiants, portes ouvertes, journées nationales et internationales à venir.', 'Upcoming student fairs, open days, national and international days.']},
  actualites: {f: ['actualites'], img: 'partage',
    nom: ['Actualités', 'News'], h1: ['Actualités pour les jeunes d’Afrique', 'News for young Africans'],
    dek: ['Concours, bourses, résultats et économie africaine, expliqués simplement, avec la source de chaque article.', 'Exams, scholarships, results and the African economy, explained simply, with the source of every article.']}
};
const PLAN = 'plan-du-site', APROPOS = 'a-propos';

const PAYS = {ZA: ['Afrique du Sud', 'South Africa'], DZ: ['Algérie', 'Algeria'], AO: ['Angola', 'Angola'], BJ: ['Bénin', 'Benin'], BW: ['Botswana', 'Botswana'], BF: ['Burkina Faso', 'Burkina Faso'], BI: ['Burundi', 'Burundi'], CM: ['Cameroun', 'Cameroon'], CV: ['Cap-Vert', 'Cabo Verde'], CF: ['Centrafrique', 'Central African Republic'], KM: ['Comores', 'Comoros'], CG: ['Congo', 'Congo'], CI: ['Côte d’Ivoire', 'Côte d’Ivoire'], DJ: ['Djibouti', 'Djibouti'], EG: ['Égypte', 'Egypt'], ER: ['Érythrée', 'Eritrea'], SZ: ['Eswatini', 'Eswatini'], ET: ['Éthiopie', 'Ethiopia'], GA: ['Gabon', 'Gabon'], GM: ['Gambie', 'The Gambia'], GH: ['Ghana', 'Ghana'], GN: ['Guinée', 'Guinea'], GQ: ['Guinée équatoriale', 'Equatorial Guinea'], GW: ['Guinée-Bissau', 'Guinea-Bissau'], KE: ['Kenya', 'Kenya'], LS: ['Lesotho', 'Lesotho'], LR: ['Liberia', 'Liberia'], LY: ['Libye', 'Libya'], MG: ['Madagascar', 'Madagascar'], MW: ['Malawi', 'Malawi'], ML: ['Mali', 'Mali'], MA: ['Maroc', 'Morocco'], MU: ['Maurice', 'Mauritius'], MR: ['Mauritanie', 'Mauritania'], MZ: ['Mozambique', 'Mozambique'], NA: ['Namibie', 'Namibia'], NE: ['Niger', 'Niger'], NG: ['Nigeria', 'Nigeria'], UG: ['Ouganda', 'Uganda'], CD: ['RD Congo', 'DR Congo'], RW: ['Rwanda', 'Rwanda'], ST: ['Sao Tomé-et-Principe', 'São Tomé and Príncipe'], SN: ['Sénégal', 'Senegal'], SC: ['Seychelles', 'Seychelles'], SL: ['Sierra Leone', 'Sierra Leone'], SO: ['Somalie', 'Somalia'], SD: ['Soudan', 'Sudan'], SS: ['Soudan du Sud', 'South Sudan'], TZ: ['Tanzanie', 'Tanzania'], TD: ['Tchad', 'Chad'], TG: ['Togo', 'Togo'], TN: ['Tunisie', 'Tunisia'], ZM: ['Zambie', 'Zambia'], ZW: ['Zimbabwe', 'Zimbabwe'], XX: ['Autres pays d’Afrique', 'Other African countries']};
const NIVEAUX = {Licence: ['Licence', 'Bachelor’s'], Master: ['Master', 'Master’s'], Doctorat: ['Doctorat', 'PhD'], Leadership: ['Leadership', 'Leadership'], 'Lycée': ['Lycée', 'Secondary school']};
const DOMAINES = {'*': ['Tous les domaines', 'All fields'], sci: ['Sciences et ingénierie', 'Science and engineering'], eco: ['Économie, finance, gestion', 'Economics, finance, business'], sante: ['Santé', 'Health'], agri: ['Agriculture et environnement', 'Agriculture and environment'], dev: ['Développement, droit, politiques', 'Development, law, policy']};
const FINANCEMENT = {c: ['Entièrement financée', 'Fully funded'], p: ['Financement partiel', 'Partial funding'], v: ['Selon le programme', 'Depends on the programme']};
const TYPES_CONCOURS = {ecole: ['Grandes écoles et universités', 'Schools and universities'], sante: ['Santé et social', 'Health and social work'], enseignement: ['Enseignement', 'Teaching'], admin: ['Administration et justice', 'Administration and justice'], defense: ['Armée, police, gendarmerie', 'Armed forces and police'], prix: ['Prix et entrepreneuriat', 'Prizes and business'], savoir: ['Écriture, sciences, olympiades', 'Writing, science, olympiads']};
const TYPES_OFFRES = {stage: ['Stage', 'Internship'], jeunes: ['Jeunes diplômés', 'Young graduates'], emploi: ['Emploi', 'Job']};
const TYPES_AGRI = {finance: ['Financement', 'Funding'], subvention: ['Subvention', 'Grant'], pret: ['Prêt', 'Loan'], concours: ['Concours et prix', 'Prize'], incubateur: ['Incubateur', 'Incubator'], formation: ['Formation', 'Course'], bourse: ['Bourse', 'Scholarship'], stage: ['Stage', 'Internship']};

/* Filtres de la page Écoles : mêmes libellés que ETYPES, EDOMS et EADM dans index.html. */
const TYPES_ECOLES = {pub: ['Université publique', 'Public university'], ge: ['Grande école ou institut', 'Grande école or institute'], apres: ['École après la licence', 'After a bachelor’s degree'], prive: ['Établissement privé', 'Private institution'], nat: ['Concours national', 'National exam'], reg: ['École régionale (CEMAC)', 'Regional school (CEMAC)'], intl: ['École régionale ou internationale', 'Regional or international school']};
const DOMAINES_ECOLES = {inge: ['Ingénierie', 'Engineering'], sante: ['Santé et social', 'Health and social work'], eco: ['Économie et gestion', 'Economics and business'], ens: ['Enseignement', 'Teaching'], agri: ['Agriculture et environnement', 'Agriculture and environment'], droit: ['Droit et administration', 'Law and administration'], num: ['Numérique', 'Digital'], lettres: ['Lettres, langues et arts', 'Humanities, languages and arts']};
const ADMISSIONS = {concours: ['Concours', 'Competitive exam'], dossier: ['Sur dossier', 'On application']};

/* ---------- petits outils ---------- */
export const slugOf = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const cut = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; };
/* Sites de presse qui relaient un avis : on ne les présente pas comme une page officielle (même liste que index.html). */
const PRESSE = /^https?:\/\/([^/]+\.)?(moussonews\.com|beninwebtv\.bj|ami\.mr|acp\.cd|idaraty\.tn|afri-carrieres\.com|emploitogo\.info|24heureinfo\.com|gnatepe\.com|edunews\.tg|yutina\.com|togoenlive\.tg|lavoixdelanation\.tg|letemoin\.tg|republiquetogolaise\.tg|kamerpower\.com|infospratiques\.cm|minajobs\.net|guindima\.sn|guineenews\.org|lesdepechesdutchad\.com|alwihdainfo\.com|tchadinfos\.com|projobivoire\.net|allafrica\.com|algerie360\.com|rifxalima\.com|lapresse\.tn|lanouvelletribune\.info|sidwaya\.info|gabonreview\.com|actualite\.cd)(\/|$)/i;
const lien = u => /^https?:\/\//i.test(u || '') ? u : '';
const iso = s => /^\d{4}-\d{2}-\d{2}/.test(s || '') ? s.slice(0, 10) : '';
const fmt = (d, en) => new Date(d + 'T12:00:00Z').toLocaleDateString(en ? 'en-GB' : 'fr-FR', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'}).replace(/^1 (?=\D)/, en ? '1 ' : '1er ');
/* Le jour change à minuit, heure de Douala et de N'Djamena (UTC+1, sans heure d'été). */
const auj = () => new Date(Date.now() + 3600e3).toISOString().slice(0, 10);
const jours = d => Math.round((Date.parse(d) - Date.parse(auj())) / 864e5);
const champ = (x, k, en) => (en && x[k + '_en']) || x[k + '_fr'] || x[k] || '';
const pays = (l, en) => (l || []).map(c => PAYS[c] && PAYS[c][+en]).filter(Boolean).sort((a, b) => a.localeCompare(b, en ? 'en' : 'fr'));
const chemin = (en, ...p) => (en ? '/en' : '') + '/' + p.join('/');
const app = (en, h) => '/' + (en ? '?lang=en' : '') + '#' + h;
const parDate = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

async function lire(env, origin, f) {
  const r = await env.ASSETS.fetch(new Request(origin + '/data/' + f + '.json'));
  if (!r.ok) throw new Error('data/' + f + '.json : ' + r.status);
  return r.json();
}
const liste = j => Array.isArray(j) ? j : (j.liste || []);

/* Les éléments qui ont leur page : mêmes règles que le site (doublons écartés), une adresse par nom. */
export function fiches(rub, j) {
  const vus = new Set();
  return liste(j).filter(x => x && !x.doublon_de && slugOf(x.nom)).map(x => ({x, slug: slugOf(x.nom)})).filter(o => !vus.has(o.slug) && vus.add(o.slug));
}

/* ---------- état d'une bourse ou d'un concours, calculé à partir des dates ---------- */
const reste = (d, en) => { const n = jours(d); return n === 0 ? [en ? 'Last day' : 'Dernier jour', 'hot'] : [en ? `${n} day${n > 1 ? 's' : ''} left` : `Plus que ${n}\u00a0jour${n > 1 ? 's' : ''}`, n <= 14 ? 'hot' : 'open']; };
function etat(rub, x, en) {
  const t = auj(), dl = iso(x.date_limite), ouvre = iso(x.date_ouverture || x.ouverture), ep = iso(x.date_epreuves);
  if (rub === 'bourses') {
    if (x.cloturee || (dl && dl < t)) return {k: 'clos', l: en ? 'Call closed, prepare for the next one' : 'Appel clos, prochain appel à préparer', c: 'off'};
    if (!dl && x.appel_ouvert) return {k: 'ouvert', l: en ? 'Call open, no deadline announced' : 'Appel ouvert, sans date limite annoncée', c: 'open'};
    if (!dl) return {k: 'periode', l: en ? 'Next call to prepare for' : 'Prochain appel à préparer', c: 'off'};
  } else {
    if (!dl && !ep) return {k: 'periode', l: '', c: ''};
    if ((dl || ep) < t) return ep && ep >= t ? {k: 'clos', l: en ? 'Registration closed, exams to come' : 'Inscriptions closes, épreuves à venir', c: 'off'}
      : {k: 'passe', l: en ? `Date passed (${(dl || ep).slice(0, 4)} session)` : `Date passée (session ${(dl || ep).slice(0, 4)})`, c: 'off'};
  }
  if (ouvre && ouvre > t) return {k: 'avenir', l: (en ? 'Opens on ' : 'Ouvre le ') + fmt(ouvre, en), c: 'open'};
  const [l, c] = reste(dl || ep, en);
  return {k: 'ouvert', l, c};
}

/* ---------- mise en page ---------- */
/* Style « blocs de couleurs » choisi par silas : fond blanc, titres bleu nuit, chaque élément dans un bloc rose, jaune, vert, violet ou sable.
   Les éléments dont la date est passée restent tous en sable (.off). */
const CSS = `:root{--n:#102653;--i:#141210;--s:#4b4842;--r:#e6e8ed;--c1:#ffd3bf;--c2:#fde9ac;--c3:#d3ecd9;--c4:#e9dff7;--c5:#f3ebe0;--d:"Archivo","Arial Narrow",system-ui,sans-serif}
*{box-sizing:border-box}body{margin:0;background:#fff;color:var(--i);font:17px/1.6 system-ui,-apple-system,"Segoe UI",Roboto,Ubuntu,"Noto Sans",sans-serif;overflow-wrap:break-word}
a{color:var(--n);text-underline-offset:3px}:focus-visible{outline:3px solid var(--n);outline-offset:2px}
.w{max-width:1180px;margin:0 auto;padding:0 max(4vw,16px)}
h1,h2,h3{font-family:var(--d);font-stretch:85%;font-weight:800;line-height:1.12;letter-spacing:-.01em;margin:0;color:var(--n)}
h1{font-size:clamp(34px,5.4vw,60px);line-height:1.04;text-wrap:balance}h2{font-size:27px;margin:48px 0 16px}h3{font-size:22px;line-height:1.2}
header .w{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:64px}
.brand{display:flex;align-items:center;gap:10px;color:var(--n);text-decoration:none;font:800 24px var(--d);font-stretch:90%}
.lg{color:var(--n);border:1px solid #d5dae4;border-radius:10px;padding:8px 12px;font-weight:700;font-size:15px;text-decoration:none}
nav.m{border-top:1px solid var(--r);border-bottom:1px solid var(--r)}nav.m .w{display:flex;overflow-x:auto;scrollbar-width:none}
nav.m a{flex:none;color:#33405c;text-decoration:none;font-weight:600;font-size:15px;padding:11px 10px 9px;border-bottom:3px solid transparent}nav.m a[aria-current]{color:#8a5a00;border-color:#dda52b}
.fil{font-size:14.5px;color:var(--s);padding:24px 0 14px;margin:0}.dek{font-size:19px;line-height:1.55;color:var(--s);max-width:60ch;margin:16px 0 0}main.w{padding-bottom:64px}
.tt{text-align:center;padding-top:10px}.tt+.pa{margin-top:36px}.tt h1{max-width:20ch;margin:0 auto}.tt .dek{margin-left:auto;margin-right:auto}.tt .ac{justify-content:center}
ul.li{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}ul.li.lg2{grid-template-columns:repeat(2,minmax(0,1fr))}
.li>li{border-radius:26px;padding:24px;display:flex;flex-direction:column;background:var(--c5)}.li>li:nth-child(5n+1){background:var(--c1)}.li>li:nth-child(5n+2){background:var(--c2)}.li>li:nth-child(5n+3){background:var(--c3)}.li>li:nth-child(5n+4){background:var(--c4)}.li.off>li{background:var(--c5)}
.li>li:target{outline:3px solid var(--n);scroll-margin-top:20px}.li h3 a{text-decoration:none}.li h3 a:hover{text-decoration:underline}.li h3 a[target]::after{content:" ↗"}.li p{margin:8px 0 0}.mu{color:var(--s);font-size:15.5px}
.lo{flex:none;width:58px;height:58px;border-radius:16px;background:#fff;padding:6px;object-fit:contain;margin-bottom:18px;color:var(--n)}span.lo{display:grid;place-items:center}span.lo svg{width:34px;height:34px}
.li .da{margin-top:auto;padding-top:18px}.da b{display:block;font:800 28px/1.12 var(--d);font-stretch:85%;color:var(--n)}.da span{display:block;font-size:15.5px;margin-top:3px}.hot,.open{font-weight:700}.hot{color:#9c2f0b}.open{color:#14562c}.off span{color:var(--s)}
.ht{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.pa,#ecoles section{border-radius:26px;padding:clamp(22px,3vw,36px);margin-top:16px;background:var(--c5)}.pa:nth-of-type(5n+1),#ecoles section:nth-of-type(5n+1){background:var(--c1)}.pa:nth-of-type(5n+2),#ecoles section:nth-of-type(5n+2){background:var(--c2)}.pa:nth-of-type(5n+3),#ecoles section:nth-of-type(5n+3){background:var(--c3)}.pa:nth-of-type(5n+4),#ecoles section:nth-of-type(5n+4){background:var(--c4)}.pa h2,#ecoles h2{margin:0 0 14px}.pa p{margin:0 0 14px;max-width:75ch}.pa>:last-child{margin-bottom:0}#ecoles h3{margin:22px 0 4px}#ecoles .mu{margin:0 0 12px}#ecoles li .mu{margin:0}#ecoles{margin-top:28px}
dl{display:grid;grid-template-columns:minmax(120px,210px) 1fr;margin:0}dt,dd{padding:12px 0;margin:0;border-top:1px solid rgba(16,38,83,.14)}dt{font-weight:700;color:var(--n);padding-right:18px}dl>dt:first-child,dl>dt:first-child+dd{border:0}.pa p+dl>dt:first-child,.pa p+dl>dt:first-child+dd{border-top:1px solid rgba(16,38,83,.14)}.pa dl+p{margin-top:14px}
.bt{display:inline-block;background:var(--n);color:#fff;border:2px solid var(--n);border-radius:14px;padding:11px 20px;font-weight:700;text-decoration:none}.bt.g{background:#fdeec6;color:var(--n);border-color:#fdeec6}
.ac{display:flex;flex-wrap:wrap;gap:10px;margin:26px 0 0}.note{color:var(--s);margin:20px 0 0}.note p{margin:0}
.fi{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:16px;align-items:start}.fi .bl{border-radius:26px;padding:clamp(22px,3vw,34px)}.fi .tx{background:var(--c1);align-self:stretch}.fi .tx h1{font-size:clamp(32px,4.6vw,50px)}.fi .tx p{margin:18px 0 0;font-size:20px;line-height:1.55;max-width:52ch}.fi .tx .lo{width:80px;height:80px;border-radius:20px;padding:9px;margin-bottom:22px}.cote{background:var(--c2)}.cote p{margin:0}.cote .j{font:800 31px/1.12 var(--d);font-stretch:85%;color:var(--n);margin:4px 0 6px}.cote .bt{display:block;text-align:center;margin:20px 0 4px}.cote .l{margin-top:12px}
.tu{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px;margin:16px 0 0}.tu div{border-radius:26px;padding:22px 24px;background:var(--c3)}.tu div:nth-child(2){background:var(--c4)}.tu div:nth-child(3){background:var(--c5)}.tu span{display:block;font-size:15.5px;color:var(--s)}.tu b{display:block;font:800 22px/1.2 var(--d);font-stretch:85%;color:var(--n);margin-top:4px}
.fa{border:1px solid var(--r);border-radius:26px;padding:12px clamp(20px,3vw,34px)}
.ar{max-width:860px;margin:0 auto}.ar h1{font-size:clamp(32px,4.8vw,52px)}.tg{display:flex;flex-wrap:wrap;gap:2px 18px;margin:0 0 14px;font-size:15.5px;color:var(--s)}.ar .dek{color:var(--i);margin-bottom:28px}
.cp{columns:2 300px;column-gap:32px;margin:0;padding:0;list-style:none}.cp li{break-inside:avoid;margin:0 0 8px}
footer{background:var(--n);color:#dfe7f3;padding:30px 0;font-size:15px}footer a{color:#fff}footer p{margin:0 0 10px}
[hidden]{display:none!important}.fz{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin:30px 0 0;background:var(--c5);border-radius:26px;padding:clamp(18px,3vw,30px);text-align:left}.fz label{font-size:14.5px;font-weight:700;color:var(--n);min-width:0}.fz .q{grid-column:1/-1}
.fz input,.fz select{display:block;width:100%;min-height:48px;margin-top:4px;padding:9px 12px;font:400 16px/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--i);background:#fff;border:1px solid #8b8579;border-radius:12px}
.fz .r{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px}.fz .r p{margin:0;font-weight:700}.fz .r .mu{font-weight:400;flex-basis:100%}.fz button{font:700 15px/1.3 system-ui,sans-serif;color:var(--n);background:none;border:0;padding:10px 0;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
@media(max-width:960px){ul.li{grid-template-columns:repeat(2,minmax(0,1fr))}.fi{grid-template-columns:minmax(0,1fr)}}
@media(max-width:700px){.fz{grid-template-columns:repeat(2,minmax(0,1fr))}ul.li,ul.li.lg2{grid-template-columns:minmax(0,1fr);gap:12px}.li>li{padding:20px;border-radius:22px}.lo{margin-bottom:14px}.fi .tx p{font-size:18px}.fi .tx .lo{width:64px;height:64px;border-radius:18px;margin-bottom:16px}h2{margin-top:40px}}
@media(max-width:560px){dl{grid-template-columns:1fr}dt{padding-bottom:0}dd{border:0!important;padding-top:2px}.ac .bt{width:100%;text-align:center}}`;
const LOGO = '<svg width="34" height="34" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="#102653"/><g transform="translate(24 24) scale(.52)"><path d="M6 94 78 22M6 6l88 88" stroke="#fff" stroke-width="17"/><path d="M58 6h36v36z" fill="#f0b430"/></g></svg>';

/* Icône du bloc quand l'organisme n'a pas de logo */
const TRAITS = {
  toque: '<path d="M2 9l10-4.5L22 9l-10 4.5zM6.5 11v4.2c0 1.5 2.5 2.6 5.5 2.6s5.5-1.1 5.5-2.6V11M22 9v5.4"/>',
  coeur: '<path d="M12 20S3.5 15 3.5 9A4.6 4.6 0 0 1 12 6.6 4.6 4.6 0 0 1 20.500 9C20.500 15 12 20 12 20z"/>',
  livre: '<path d="M12 6.500C10 5 7 4.500 3.500 4.500v13.500c3.500 0 6.500.5 8.500 2 2-1.500 5-2 8.500-2V4.500C17 4.500 14 5 12 6.500zM12 6.500V20"/>',
  palais: '<path d="M3.500 9.500 12 4.500l8.500 5zM5.500 9.500v8M10 9.500v8M14 9.500v8M18.500 9.500v8M3.500 19.500h17"/>',
  bouclier: '<path d="M12 3.500l7.500 2.700v5.300c0 4.300-3 7.300-7.500 9-4.500-1.700-7.500-4.700-7.500-9V6.200z"/>',
  coupe: '<path d="M7.500 4.500h9v5a4.500 4.500 0 0 1-9 0zM7.500 6H4.500c0 3 1 4.500 3.300 4.800M16.500 6h3c0 3-1 4.500-3.300 4.800M12 14v3.500M8.500 19.500h7"/>',
  plume: '<path d="M4.500 19.500l1-4.200L16 4.800l3.200 3.200L8.700 18.500zM13.800 7l3.200 3.200"/>',
  sac: '<path d="M3.500 8.500h17v10.500h-17zM8.500 8.500V6a1.500 1.500 0 0 1 1.500-1.500h4A1.500 1.500 0 0 1 15.500 6v2.500M3.500 13h17"/>',
  feuille: '<path d="M5 19c0-9 5-14 15-14 0 10-5 14.500-12 13.500M5 19c1.500-4 4-7 8-9"/>'
};
const icone = k => `<span class="lo" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${TRAITS[k]}</svg></span>`;
const ICONE_CONCOURS = {ecole: 'toque', sante: 'coeur', enseignement: 'livre', admin: 'palais', defense: 'bouclier', prix: 'coupe', savoir: 'plume'};

/* Compte la visite dans l'audience de l'espace fondateur, avec les mêmes règles que index.html (voir syxLog) :
   code du jour tiré au hasard, premier vrai geste, et rien du tout si le visiteur ou le fondateur l'a refusé.
   Une bourse ou un concours compte pour sa rubrique. */
const compteur = (p, en) => `<script>(function(){try{
if((location.protocol!=='https:'&&location.hostname!=='localhost')||navigator.doNotTrack==='1'||localStorage.getItem('syx-no-stats')==='1')return;
var j=new Date().toISOString().slice(0,10),c=(localStorage.getItem('syx-code-jour')||'').split(' '),v=c[0]===j&&c[1],g=['pointerdown','pointermove','touchstart','wheel','keydown','click'];
if(!v){v=[].map.call(crypto.getRandomValues(new Uint8Array(16)),function(x){return x.toString(16).padStart(2,'0')}).join('');localStorage.setItem('syx-code-jour',j+' '+v)}
var envoi=function(o){o.l='${en ? 'en' : 'fr'}';o.v=v;o.w=navigator.webdriver?1:0;fetch('/api/stats',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(o),keepalive:true}).catch(function(){})};
var geste=function(e){if(!e.isTrusted)return;g.forEach(function(t){removeEventListener(t,geste,true)});envoi({t:'humain',h:1})};
g.forEach(function(t){addEventListener(t,geste,{capture:true,passive:true})});
envoi({t:'vue',p:'${p}',h:0})}catch(e){}})()</script>`;

async function image(env, origin, cle) {
  try { // image de partage remplacée depuis l'espace fondateur
    const hit = liste(await lire(env, origin, 'images')).find(x => x && x.cle === cle);
    if (hit && /^img\/uploads\/[\w.-]+$/.test(hit.grand)) return SITE + '/' + hit.grand;
  } catch (e) {}
  return SITE + '/img/' + cle + '.jpg';
}

function page({en, parts, rub, titre, desc, fil, corps, tete, img, donnees = [], absente, reseaux = []}) {
  const ici = chemin(en, ...parts), fr = SITE + chemin(false, ...parts), ang = SITE + chemin(true, ...parts), T = a => a[+en];
  const pistes = [[en ? 'Home' : 'Accueil', '/' + (en ? '?lang=en' : '')], ...fil];
  const ld = absente ? [] : [{'@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: pistes.map(([n, u], i) => ({'@type': 'ListItem', position: i + 1, name: n, item: SITE + u}))}, ...donnees];
  const ariane = `<p class="fil">${pistes.map(([n, u], i) => i === pistes.length - 1 ? esc(n) : `<a href="${esc(u)}">${esc(n)}</a> › `).join('')}</p>`;
  return `<!DOCTYPE html>
<html lang="${en ? 'en' : 'fr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titre)}</title><meta name="description" content="${esc(desc)}">${absente ? '' : `
<link rel="canonical" href="${esc(SITE + ici)}"><link rel="alternate" hreflang="fr" href="${esc(fr)}"><link rel="alternate" hreflang="en" href="${esc(ang)}"><link rel="alternate" hreflang="x-default" href="${esc(fr)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="SYX Africa"><meta property="og:title" content="${esc(titre)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(SITE + ici)}"><meta property="og:image" content="${esc(img)}"><meta property="og:locale" content="${en ? 'en_GB' : 'fr_FR'}"><meta name="twitter:card" content="summary_large_image">`}
<meta name="theme-color" content="#ffffff"><link rel="icon" href="/logo-syx-africa.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@85..90,700..800&display=swap" media="print" onload="this.media='all'">
<style>${CSS}</style>${ld.map(o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('')}</head><body>
<header><div class="w"><a class="brand" href="/${en ? '?lang=en' : ''}">${LOGO}<span>SYX Africa</span></a><a class="lg" href="${esc(chemin(!en, ...parts))}" hreflang="${en ? 'fr' : 'en'}" lang="${en ? 'fr' : 'en'}">${en ? 'Français' : 'English'}</a></div></header>
<nav class="m" aria-label="${en ? 'Sections' : 'Rubriques'}"><div class="w">${Object.keys(RUB).map(k => `<a href="${chemin(en, k)}"${k === rub ? ' aria-current="page"' : ''}>${esc(T(RUB[k].nom))}</a>`).join('')}</div></nav>
<main class="w">${tete ? `<div class="tt"><div>${ariane}${tete}</div></div>` : ariane}
${corps}</main>
<footer><div class="w"><p>${en ? 'SYX Africa lists scholarships, schools, jobs and courses for young Africans. All the information is free, with the link to its source.' : 'SYX Africa réunit bourses, écoles, emplois et formations pour les jeunes d’Afrique. Toutes les informations sont gratuites, avec le lien vers leur source.'}</p><p><a href="${app(en, 'alertes')}">${en ? 'Get alerts' : 'Recevoir les alertes'}</a> · <a href="${chemin(en, APROPOS)}">${en ? 'About' : 'À propos'}</a> · <a href="${chemin(en, PLAN)}">${en ? 'Site map' : 'Plan du site'}</a> · <a href="${app(en, 'contact')}">Contact</a></p>${reseaux.length ? `<p>${en ? 'Follow us:' : 'Suivez-nous :'} ${reseaux.map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${n}</a>`).join(' · ')}</p>` : ''}</div></footer>
${absente ? '' : compteur(parts[0] === APROPOS ? 'apropos' : parts[0], en)}</body></html>`;
}

/* ---------- briques ---------- */
const etiquettes = l => { l = l.filter(t => t && t[0]); return l.length ? `<div class="tg">${l.map(([t, c]) => `<span${c ? ` class="${c}"` : ''}>${esc(t)}</span>`).join('')}</div>` : ''; };
/* Repère d'un élément dans la page de sa rubrique : l'espace fondateur (lienFiche, admin/index.html) y mène quand l'élément n'a pas d'adresse à lui. */
const ancre = x => slugOf(x.nom_fr || x.titre_fr).slice(0, 50) + '-' + slugOf(String(x.lien || x.date_limite || '').slice(-28));
/* La date en bas d'un bloc. `q` : {d: date, avant: mot lu par les lecteurs d'écran (affiché si `vu`), l: état, c: couleur}, ou {t: texte} sans date.
   L'année n'est écrite que si la date est à plus de six mois. */
const jourMois = (d, en) => { const x = fmt(d, en); return Math.abs(jours(d)) < 180 ? x.replace(/ \d{4}$/, '') : x; };
const pied = (q, en) => `<p class="da">${q.d ? `${q.avant ? `<span${q.vu ? '' : ' class="ht"'}>${esc(q.vu ? q.avant.replace(/ ?:$/, '') : q.avant)}</span>` : ''}<time datetime="${q.d}"><b>${esc(jourMois(q.d, en))}</b></time>` : `<b>${esc(q.t || '')}</b>`}${q.l ? `<span${q.c ? ` class="${q.c}"` : ''}>${esc(q.l)}</span>` : ''}</p>`;
const logoDe = (x, eager) => /^\/img\/[\w./-]+$/.test(x.logo || '') ? `<img class="lo" src="${esc(x.logo)}" alt="" width="64" height="64"${eager ? '' : ' loading="lazy"'}>` : '';
const ligne = ({titre, url, sous, texte, ext, id, q, logo, en}) => `<li${id ? ` id="${id}"` : ''}>${logo || ''}<h3>${url ? `<a href="${esc(url)}"${ext ? ' target="_blank" rel="noopener"' : ''}>${esc(titre)}</a>` : esc(titre)}</h3>${sous ? `<p class="mu">${esc(sous)}</p>` : ''}${texte ? `<p>${esc(texte)}</p>` : ''}${q ? pied(q, en) : ''}</li>`;
/* Date limite d'une offre dans la colonne de gauche */
const echeance = (x, en) => iso(x.date_limite) ? {d: iso(x.date_limite), avant: en ? 'Deadline:' : 'Date limite :', ...(([l, c]) => ({l, c}))(reste(iso(x.date_limite), en))} : {t: x.en_continu ? (en ? 'Open all year' : 'Toute l’année') : (en ? 'No date given' : 'Date non précisée')};
/* `forme` : « lg2 » pour les blocs avec un texte (deux par ligne), « off » pour les dates passées. */
const bloc = (h, l, forme) => l.length ? `<h2>${esc(h)} (${l.length})</h2><ul class="li${forme ? ' ' + forme : ''}">${l.join('')}</ul>` : '';
const faits = l => `<dl>${l.filter(([, v]) => v).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>`;
/* Voies d'un concours, une par une, avec les épreuves et leurs coefficients */
const voies = (V, en) => Array.isArray(V) ? V.map(v => `<h2>${esc(v.n[+en])}</h2><div class="fa">${faits([...v.r.map(l => [l[+en], l[+en + 2]]), ...(v.ep || []).map(e => [e[+en], [e[2], e[3] ? `coefficient ${e[3]}` : ''].filter(Boolean).join(', ')]), [en ? 'Note' : 'Attention', v.no && v.no[+en]]])}</div>`).join('') : '';
const nomDe = (x, en) => (en && x.nom_en) || x.nom_fr || x.nom;
const limite = (x, en) => iso(x.date_limite) ? (en ? 'Deadline: ' : 'Date limite : ') + fmt(iso(x.date_limite), en) : '';

/* ---------- listes des rubriques ---------- */
const RANG = {ouvert: 0, avenir: 1, clos: 3, periode: 2, passe: 4};
const trier = (rub, l, en) => l.map(o => ({...o, e: etat(rub, o.x, en)})).sort((a, b) => RANG[a.e.k] - RANG[b.e.k] || (a.e.k === 'ouvert' || a.e.k === 'avenir' ? parDate(iso(a.x.date_limite) || '9', iso(b.x.date_limite) || '9') : 0));
const resume = (rub, o, en) => { const vif = o.e.k === 'ouvert' || o.e.k === 'avenir', dl = iso(o.x.date_limite), d = vif && (dl || iso(o.x.date_epreuves)), B = rub === 'bourses', niv = B ? (o.x.niveaux || []).map(n => (NIVEAUX[n] || [n, n])[+en]).join(', ') : '';
  return ligne({en, titre: nomDe(o.x, en), url: chemin(en, rub, o.slug), logo: logoDe(o.x) || icone(B ? 'toque' : ICONE_CONCOURS[o.x.type] || 'coupe'),
    sous: (B ? [champ(o.x, 'destination', en), niv] : [(TYPES_CONCOURS[o.x.type] || TYPES_CONCOURS.prix)[+en], ...pays(o.x.pays, en)]).filter(Boolean).join(' · '),
    texte: d ? '' : cut(champ(o.x, 'periode', en), 110),
    q: d ? {d, avant: dl ? (en ? 'Deadline:' : 'Date limite :') : (en ? 'Exams:' : 'Épreuves :'), l: o.e.l, c: o.e.c, vu: o.e.k === 'avenir'} : null}); };

/* ---------- filtres de la page Écoles ----------
   La liste entière reste dans la page, pour Google et pour un téléphone sans JavaScript. Le script ne fait que masquer
   les lignes qui ne correspondent pas. Les choix sont gardés dans l'adresse (?pays=TD&domaine=sante) : elle peut être partagée. */
/* Ville principale d'une fiche. « Tous pays », « En ligne » ou un nom de pays ne sont pas des villes. */
const villeDe = v => { const n = String(v || '').split(/[,(/]| et /)[0].trim(); return !n || /^(tous|tout|toutes?|plusieurs|en ligne|formation|à préciser)( |$)/i.test(n) || Object.entries(PAYS).some(([c, p]) => c !== 'DJ' && p[0] === n) ? [] : [n]; };
const filtresEcoles = (cs, en) => {
  const choix = (nom, titre, tout, l) => `<label>${titre}<select name="${nom}"><option value="">${tout}</option>${l.map(([v, t]) => `<option value="${v}">${esc(t)}</option>`).join('')}</select></label>`;
  const de = o => Object.entries(o).map(([k, t]) => [k, t[+en]]);
  return `<form class="fz" id="filtres" role="search" autocomplete="off" hidden><label class="q">${en ? 'Search' : 'Rechercher'}<input type="search" name="q" placeholder="${en ? 'School name, city or country' : 'Nom de l’école, ville ou pays'}"></label>
${choix('pays', en ? 'Country' : 'Pays', en ? 'All countries' : 'Tous les pays', cs.map(c => [c, PAYS[c][+en]]))}${choix('ville', en ? 'City or region' : 'Ville ou région', en ? 'All cities' : 'Toutes les villes', [])}${choix('domaine', en ? 'Field' : 'Domaine', en ? 'All fields' : 'Tous les domaines', de(DOMAINES_ECOLES))}${choix('type', en ? 'Type of school' : 'Type d’école', en ? 'All types' : 'Tous les types', de(TYPES_ECOLES))}${choix('admission', en ? 'Admission' : 'Admission', en ? 'All routes' : 'Toutes les voies', de(ADMISSIONS))}
<div class="r"><p id="nb" role="status"></p><button type="reset" hidden>${en ? 'Clear filters' : 'Effacer les filtres'}</button><p class="mu" id="sans" hidden></p></div></form>
<div class="note" id="sommaire" style="margin-top:26px"><p>${cs.map(c => `<a href="#${c}">${esc(PAYS[c][+en])}</a>`).join(' · ')}</p></div>
<script>document.getElementById('filtres').hidden=false;document.getElementById('sommaire').hidden=true</script>`;
};
const SCRIPT_ECOLES = en => String.raw`<script>(function(){
var F=document.getElementById('filtres'),E=F.elements,nb=document.getElementById('nb'),sans=document.getElementById('sans'),efface=F.querySelector('button'),lg=document.querySelector('.lg'),lgUrl=lg.getAttribute('href');
var NOMS=['pays','ville','domaine','type','admission'],EN=${en ? 'true' : 'false'};
var plat=function(s){return s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()};
var mots=function(s){return plat(s).replace(/[^a-z0-9]+/g,' ').trim()};
var blocs=[].slice.call(document.querySelectorAll('#ecoles [data-p],#ecoles [data-g]')).map(function(b){return{b:b,n:b.querySelector('[data-n]'),lis:[].slice.call(b.querySelectorAll('li'))}});
var L=[];blocs.forEach(function(o){var p=o.b.dataset.p;if(!p)return;var nom=E.pays.querySelector('option[value="'+p+'"]').textContent;
o.lis.forEach(function(li){var d=li.dataset,t=li.textContent+' '+nom;L.push({li:li,q:' '+mots(t)+' '+mots(t.replace(/['’]/g,'')),pays:[p],ville:d.v?d.v.split('|'):[],domaine:d.d?d.d.split(' '):[],type:[d.t],admission:d.a?d.a.split(' '):[]})})});
var villes=[];L.forEach(function(x){x.ville.forEach(function(v){if(villes.indexOf(v)<0)villes.push(v)})});
villes.sort(function(a,b){return a.localeCompare(b,'fr')}).forEach(function(v){E.ville.add(new Option(EN?v.replace(/^Région (?:du |de la |de l'|des )(.+)$/,'$1 region'):v,v))});
var OPT={};NOMS.forEach(function(k){OPT[k]=[].slice.call(E[k].options,1).map(function(o){return{o:o,t:o.textContent}})});
var nombre=function(n){return n.toLocaleString(EN?'en-GB':'fr-FR')};
function filtre(){
var q=mots(E.q.value).split(' ').filter(Boolean),c={},n=0,muets=0,compte={};
NOMS.forEach(function(k){c[k]=E[k].value;compte[k]={}});
L.forEach(function(x){
var rate=NOMS.filter(function(k){return c[k]&&x[k].indexOf(c[k])<0}),bon=q.every(function(m){return x.q.indexOf(m)>=0});
x.li.hidden=!bon||rate.length>0;if(!bon)return;if(!rate.length)n++;
if(rate.length===1&&rate[0]==='domaine'&&!x.domaine.length)muets++;
NOMS.forEach(function(k){if(!rate.length||(rate.length===1&&rate[0]===k))x[k].forEach(function(v){compte[k][v]=(compte[k][v]||0)+1})})});
NOMS.forEach(function(k){OPT[k].forEach(function(p){var m=compte[k][p.o.value]||0;p.o.textContent=p.t+' ('+nombre(m)+')';p.o.disabled=!m&&!p.o.selected;p.o.hidden=k==='ville'&&p.o.disabled})});
blocs.forEach(function(o){var m=o.lis.filter(function(li){return!li.hidden}).length;o.b.hidden=!m;o.n.textContent=m});
var actif=q.length>0||NOMS.some(function(k){return c[k]});
nb.textContent=n?nombre(n)+(EN?(n>1?' schools':' school'):(n>1?' établissements':' établissement')):(EN?'No school matches these filters.':'Aucun établissement ne correspond à ces filtres.');
efface.hidden=!actif;sans.hidden=!muets;
sans.textContent=EN?nombre(muets)+(muets>1?' other schools match but do not state their field.':' other school matches but does not state its field.'):nombre(muets)+(muets>1?' autres établissements correspondent, mais leur domaine n’est pas précisé.':' autre établissement correspond, mais son domaine n’est pas précisé.');
var u=new URLSearchParams(location.search);['q'].concat(NOMS).forEach(function(k){var v=E[k].value.trim();if(v)u.set(k,v);else u.delete(k)});
var s=u.toString();s=s?'?'+s:'';lg.setAttribute('href',lgUrl+s);if(s!==location.search)try{history.replaceState(null,'',location.pathname+s+location.hash)}catch(e){}
}
var P=new URLSearchParams(location.search);E.q.value=P.get('q')||'';NOMS.forEach(function(k){var v=P.get(k)||'';E[k].value=v;if(E[k].selectedIndex<0)E[k].value=''});
var attente;F.addEventListener('input',function(e){clearTimeout(attente);if(e.target.name==='q')attente=setTimeout(filtre,120);else filtre()});
F.addEventListener('change',function(e){if(e.target.name==='pays'&&E.ville.value&&E.pays.value&&!L.some(function(x){return x.pays[0]===E.pays.value&&x.ville.indexOf(E.ville.value)>=0}))E.ville.value='';clearTimeout(attente);filtre()});
F.addEventListener('submit',function(e){e.preventDefault();clearTimeout(attente);filtre();E.q.blur()});
F.addEventListener('reset',function(){clearTimeout(attente);setTimeout(filtre)});
filtre()})()</script>`;

const LISTES = {
  bourses(d, en) {
    const l = trier('bourses', fiches('bourses', d[0]), en), g = (...k) => l.filter(o => k.includes(o.e.k)).map(o => resume('bourses', o, en));
    return bloc(en ? 'Open or opening soon' : 'Ouvertes ou bientôt ouvertes', g('ouvert', 'avenir')) + bloc(en ? 'Next call to prepare for' : 'Prochain appel à préparer', g('periode')) + bloc(en ? 'Closed for now' : 'Appels clos pour le moment', g('clos'), 'off');
  },
  concours(d, en) {
    const l = trier('concours', fiches('concours', d[0]), en), g = (...k) => l.filter(o => k.includes(o.e.k)).map(o => resume('concours', o, en));
    return bloc(en ? 'Open or opening soon' : 'Ouverts ou bientôt ouverts', g('ouvert', 'avenir')) + bloc(en ? 'No date published yet' : 'Sans date publiée', g('periode'))
      + bloc(en ? 'Registration closed, exams to come' : 'Inscriptions closes, épreuves à venir', g('clos')) + bloc(en ? 'Date passed: prepare for the next session' : 'Date passée : préparer la prochaine session', g('passe'), 'off');
  },
  emplois(d, en) {
    const t = auj(), l = liste(d[0]).filter(x => !iso(x.date_limite) || iso(x.date_limite) >= t).sort((a, b) => parDate(iso(a.date_limite) || '9', iso(b.date_limite) || '9'));
    return bloc(en ? 'Current offers' : 'Offres en cours', l.map(x => ligne({id: ancre(x), titre: nomDe(x, en), url: lien(x.lien), ext: 1, sous: [(TYPES_OFFRES[x.type] || TYPES_OFFRES.emploi)[+en], x.organisme, ...pays(x.pays, en)].filter(Boolean).join(' · '), texte: cut(champ(x, 'conditions', en), 260), en, logo: icone(x.type === 'emploi' || !x.type ? 'sac' : 'toque'), q: echeance(x, en)})), 'lg2')
      + bloc(en ? 'Where to look' : 'Où chercher', liste(d[1]).map(x => ligne({titre: nomDe(x, en), url: lien(x.lien), ext: 1, sous: champ(x, 'categorie', en), texte: champ(x, 'texte', en)})), 'lg2');
  },
  formations(d, en) {
    const g = new Map(); for (const x of liste(d[0])) { const c = champ(x, 'categorie', en); g.set(c, [...(g.get(c) || []), x]); }
    return [...g].map(([c, l]) => bloc(c, l.map(x => ligne({titre: nomDe(x, en), url: lien(x.lien), ext: 1, sous: [x.langues, champ(x, 'niveau', en)].filter(Boolean).join(' · '), texte: champ(x, 'texte', en)})), 'lg2')).join('');
  },
  ecoles(d, en) {
    const P = d[1] || {}, g = {};
    for (const x of liste(d[0])) { const c = PAYS[x.pays] ? x.pays : 'XX'; (g[c] = g[c] || []).push(x); }
    const cs = [...new Set([...Object.keys(g), ...Object.keys(P).filter(c => PAYS[c])])].sort((a, b) => (a === 'XX') - (b === 'XX') || PAYS[a][+en].localeCompare(PAYS[b][+en], en ? 'en' : 'fr'));
    const attr = (t, doms, adm, v) => ` data-t="${esc(t)}"${doms.length ? ` data-d="${esc(doms.join(' '))}"` : ''}${adm.length ? ` data-a="${esc(adm.join(' '))}"` : ''}${v.length ? ` data-v="${esc(v.join('|'))}"` : ''}`;
    const complete = x => { const n = esc(nomDe(x, en)), u = lien(x.lien); return `<li${attr(x.type || 'intl', x.domaines || [], x.admission || [], villeDe(x.ville))}>${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${n}</a>` : n}${x.ville ? ` <span class="mu">${esc(cut(x.ville, 50))}</span>` : ''}</li>`; };
    const courte = x => `<li${attr('prive', x[4] || [], ['dossier'], [...new Set(String(x[2] || '').split(', ').flatMap(villeDe))])}>${esc(x[0])}${x[1] && x[1] !== x[0] ? ' (' + esc(x[1]) + ')' : ''}${x[2] ? ` <span class="mu">${esc(en ? x[2].replace(/Région (?:du |de la |de l'|des )([^(]+) \(chef-lieu ([^)]+)\)/g, '$1 region (main town $2)') : x[2])}</span>` : ''}</li>`;
    const prives = c => P[c] ? `<div data-g><h3>${esc(P[c].h[+en])} (<span data-n>${P[c].liste.length}</span>)</h3><p class="mu">${en ? 'Source: ' : 'Source : '}<a href="${esc(lien(P[c].u))}" target="_blank" rel="noopener">${esc(P[c].titre[+en])}</a></p><ul class="cp">${P[c].liste.map(courte).join('')}</ul></div>` : '';
    return filtresEcoles(cs, en) + `<div id="ecoles">` + cs.map(c => { const l = g[c] || [];
      return `<section data-p="${c}"><h2 id="${c}">${esc(PAYS[c][+en])} (<span data-n>${l.length + (P[c] ? P[c].liste.length : 0)}</span>)</h2>${l.length ? `<ul class="cp">${l.map(complete).join('')}</ul>` : ''}${prives(c)}</section>`; }).join('') + `</div>${SCRIPT_ECOLES(en)}`;
  },
  filieres(d, en) {
    const E = d[1].filieres || {};
    return (d[0].filieres || []).map(f => { const x = {...f, ...(en ? E[f.id] : {})};
      return `<section class="pa"><h2>${esc(x.nom)}</h2><p>${esc(x.acc)}</p>${faits([[en ? 'Who it suits' : 'Pour qui', x.pour], [en ? 'What you need' : 'Quel bac', x.bac], [en ? 'Paths' : 'Parcours', (x.sous || []).map(s => s.n).filter(Boolean).join(', ')]])}<p><a href="${app(en, 'filiere-' + encodeURIComponent(f.id))}">${en ? 'Jobs, pay and limits of this field' : 'Métiers, salaires et limites de cette filière'}</a></p></section>`; }).join('');
  },
  agriculture(d, en) {
    const t = auj(), fini = x => iso(x.date_limite) && iso(x.date_limite) < t, tri = (a, b) => parDate(iso(a.date_limite) || '9', iso(b.date_limite) || '9');
    const l = x => ligne({titre: nomDe(x, en), url: lien(x.lien), ext: 1, sous: [(TYPES_AGRI[x.type] || TYPES_AGRI.formation)[+en], x.organisme, ...pays(x.pays, en)].filter(Boolean).join(' · '), texte: champ(x, 'conditions', en), en, q: fini(x) ? {t: en ? 'Date passed' : 'Date déjà passée', l: limite(x, en)} : echeance(x, en), logo: icone(x.type === 'bourse' || x.type === 'formation' ? 'toque' : x.type === 'concours' ? 'coupe' : 'feuille')});
    const L = liste(d[0]);
    return bloc(en ? 'Opportunities to seize' : 'Opportunités à saisir', L.filter(x => !fini(x)).sort(tri).map(l), 'lg2') + bloc(en ? 'Prepare for the next edition' : 'À préparer pour la prochaine édition', L.filter(x => fini(x) && x.recurrent).map(l), 'lg2 off');
  },
  agenda(d, en) {
    const t = auj(), an = +t.slice(0, 4);
    const quand = x => { if (iso(x.date)) return iso(x.date); if (!/^\d\d-\d\d$/.test(x.jour || '')) return ''; const c = an + '-' + x.jour; return c >= t ? c : (an + 1) + '-' + x.jour; };
    const l = liste(d[0]).map(x => ({x, d: quand(x)})).filter(o => o.d && (iso(o.x.date_fin) || o.d) >= t).sort((a, b) => parDate(a.d, b.d));
    return bloc(en ? 'Coming up' : 'À venir', l.map(({x, d: j}) => ligne({titre: nomDe(x, en), url: lien(x.lien), ext: 1, sous: [x.lieu, PAYS[x.pays] && PAYS[x.pays][+en]].filter(Boolean).join(' · '), texte: champ(x, 'texte', en), en, q: {d: j, l: iso(x.date_fin) && iso(x.date_fin) !== j ? (en ? 'to ' : 'au ') + fmt(iso(x.date_fin), en) : ''}})), 'lg2');
  },
  actualites(d, en) {
    const t = auj(); // les 50 derniers articles, et les plus anciens dont la date limite n'est pas passée
    return bloc(en ? 'Latest articles' : 'Derniers articles', liste(d[0]).slice().sort((a, b) => parDate(b.date_iso || '', a.date_iso || '')).filter((x, i) => i < 50 || iso(x.date_limite) >= t).map(x => ligne({id: ancre(x), titre: champ(x, 'titre', en), url: lien(x.lien), ext: 1, sous: [champ(x, 'date', en), champ(x, 'secteur', en), x.source].filter(Boolean).join(' · '), texte: champ(x, 'texte', en)})), 'lg2');
  }
};

/* ---------- page d'une bourse ou d'un concours ---------- */
function fiche(rub, o, toutes, en) {
  const x = o.x, B = rub === 'bourses', e = etat(rub, x, en), nom = nomDe(x, en), dl = iso(x.date_limite), vivant = e.k === 'ouvert' || e.k === 'avenir';
  const ouvre = iso(x.date_ouverture || x.ouverture), texte = champ(x, 'texte', en), off = lien(x.lien);
  const elig = pays(x.pays_eligibles, en), exclus = pays(x.pays_exclus, en);
  const table = B ? [
    [en ? 'Destination' : 'Destination', champ(x, 'destination', en)],
    [en ? 'Level' : 'Niveau', (x.niveaux || []).map(n => (NIVEAUX[n] || [n, n])[+en]).join(', ')],
    [en ? 'Funding' : 'Financement', (FINANCEMENT[x.financement || 'c'] || FINANCEMENT.v)[+en]],
    [en ? 'For whom' : 'Pour qui', champ(x, 'public', en)],
    [en ? 'Eligible African countries' : 'Pays d’Afrique éligibles', elig.join(', ')],
    [en ? 'Countries not eligible' : 'Pays non éligibles', exclus.join(', ')],
    [en ? 'Fields' : 'Domaines', (x.domaines || []).map(k => DOMAINES[k] && DOMAINES[k][+en]).filter(Boolean).join(', ')]
  ] : [
    [en ? 'Field' : 'Domaine', (TYPES_CONCOURS[x.type] || TYPES_CONCOURS.prix)[+en]],
    [en ? 'Country' : 'Pays', pays(x.pays, en).join(', ')]
  ];
  table.push([en ? 'Opens' : 'Ouverture', ouvre && fmt(ouvre, en)], [en ? 'Deadline' : 'Date limite', dl && fmt(dl, en) + (x.date_a_confirmer ? (en ? ' (to confirm)' : ' (à confirmer)') : '')],
    [en ? 'Exams' : 'Épreuves', iso(x.date_epreuves) && fmt(iso(x.date_epreuves), en)], [B ? (en ? 'Usual period' : 'Période habituelle') : (en ? 'Period' : 'Période'), champ(x, 'periode', en)]);
  if (!B && x.fiche) table.push(...[['membres', 'Pays concernés', 'Countries covered'], ['cond', 'Qui peut se présenter', 'Who can apply'], ['dates', 'Calendrier', 'Calendar'], ['places', 'Places', 'Places'], ['epr', 'Déroulement des épreuves', 'How the exams work'], ['dos', 'Dossier', 'Documents'], ['frais', 'Frais', 'Fees'], ['prep', 'Comment se préparer', 'How to prepare'], ['apres', 'Et après', 'Careers'], ['savoir', 'À savoir', 'Good to know']]
    .filter(([k]) => Array.isArray(x.fiche[k])).map(([k, a, b]) => [en ? b : a, String(x.fiche[k][+en] || x.fiche[k][0] || '')]));
  const dates = lien(B ? x.lien_date_limite : x.lien_communique), l2 = lien(x.lien2);
  const commun = p => B ? (p.x.niveaux || []).filter(n => (x.niveaux || []).includes(n)).length + ((p.x.domaines || []).some(k => k !== '*' && (x.domaines || []).includes(k)) ? 2 : 0)
    : (p.x.type === x.type ? 2 : 0) + ((p.x.pays || []).some(c => (x.pays || []).includes(c)) ? 3 : 0);
  const proches = trier(rub, toutes.filter(p => p.slug !== o.slug), en).map(p => ({p, n: commun(p)})).filter(q => q.n).sort((a, b) => b.n - a.n).slice(0, 6).map(q => resume(rub, q.p, en));
  const avis = !vivant && e.k !== 'periode' ? (en ? 'The dates shown are those of the last session. Wait for the new official notice before preparing your file.' : 'Les dates indiquées sont celles de la dernière session. Attendez le nouvel avis officiel avant de préparer votre dossier.')
    : (en ? 'Conditions and dates can change. Always read the official call before applying.' : 'Les conditions et les dates peuvent changer. Lisez toujours l’appel officiel avant de postuler.');
  // Les trois premières lignes courtes deviennent des blocs de couleur, le reste va dans le tableau.
  const pleins = table.filter(([, v]) => v), tuiles = pleins.slice(0, 3).filter(([, v]) => v.length <= 60), reste2 = pleins.filter(l => !tuiles.includes(l));
  // L'encart : la date à retenir quand il y en a une à venir, sinon l'état de l'appel et la période habituelle.
  const cle = vivant ? dl || iso(x.date_epreuves) : '', verifier = B && x.pays_a_verifier ? `<p>${en ? 'Country conditions to check' : 'Conditions de pays à vérifier'}</p>` : '', per = champ(x, 'periode', en);
  const quand = (cle ? `<p>${dl ? (en ? 'Deadline' : 'Date limite') : (en ? 'Exams' : 'Épreuves')}</p><p class="j">${esc(fmt(cle, en))}</p><p class="${e.c}">${esc(e.l)}${x.date_a_confirmer ? (en ? ' (to confirm)' : ' (à confirmer)') : ''}</p>`
    : `<p class="j" style="margin-top:0">${esc(e.l || (en ? 'No date published yet' : 'Pas encore de date publiée'))}</p>${per ? `<p>${esc(per)}</p>` : ''}`) + verifier;
  const partage = 'https://wa.me/?text=' + encodeURIComponent(nom + '\n' + SITE + chemin(en, rub, o.slug));
  const titre = nom + (vivant && dl && nom.length < 45 ? (en ? ': deadline ' : ' : date limite ') + fmt(dl, en) : nom.length < 45 ? (en ? ': conditions and dates' : ' : conditions et dates') : '') + ' · SYX Africa';
  return {titre, desc: cut((vivant && dl ? limite(x, en) + '. ' : '') + texte, 158), corps: `<div class="fi"><div class="bl tx">${logoDe(x, 1)}<h1>${esc(nom)}</h1><p>${esc(texte)}</p></div>
<aside class="bl cote" aria-label="${en ? 'Deadline and links' : 'Date limite et liens'}">${quand}${off ? `<a class="bt" href="${esc(off)}" target="_blank" rel="noopener">${PRESSE.test(off) ? (en ? 'See the source page' : 'Voir la page source') : (en ? 'See the official page' : 'Voir la page officielle')} ↗</a>` : ''}<p class="l"><a href="${app(en, rub + '/' + o.slug)}">${en ? 'Save and track on SYX Africa' : 'Enregistrer et suivre sur SYX Africa'}</a></p><p class="l"><a href="${esc(partage)}" target="_blank" rel="noopener">${en ? 'Share on WhatsApp' : 'Partager sur WhatsApp'}</a></p></aside></div>
${tuiles.length ? `<div class="tu">${tuiles.map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>` : ''}
${reste2.length ? `<h2>${en ? 'Key facts' : 'L’essentiel'}</h2><div class="fa">${faits(reste2)}</div>` : ''}${voies(!B && x.fiche && x.fiche.voies, en)}
<div class="note"><p>${avis}${dates || l2 ? ' ' + [dates && `<a href="${esc(dates)}" target="_blank" rel="noopener">${en ? 'Source of the dates' : 'Source des dates'}</a>`, l2 && `<a href="${esc(l2)}" target="_blank" rel="noopener">${esc(champ(x, 'lien2_texte', en) || (en ? 'Useful link' : 'Lien utile'))}</a>`].filter(Boolean).join(' · ') : ''}</p></div>
${proches.length ? `<h2>${B ? (en ? 'Similar scholarships' : 'Bourses proches') : (en ? 'Similar competitions' : 'Concours proches')}</h2><ul class="li">${proches.join('')}</ul>` : ''}
<p style="margin-top:24px"><a href="${chemin(en, rub)}">${B ? (en ? 'See all scholarships' : 'Voir toutes les bourses') : (en ? 'See all competitions' : 'Voir tous les concours')}</a></p>`};
}

/* ---------- page d'une actualité : l'adresse partagée sur les réseaux (absente du plan du site) ---------- */
const actus = j => { const vus = new Set(); return liste(j).filter(x => x && x.titre_fr).map(x => ({x, slug: slugOf(x.titre_fr)})).filter(o => o.slug && !vus.has(o.slug) && vus.add(o.slug)); };
function article(o, en) {
  const x = o.x, titre = champ(x, 'titre', en), txt = champ(x, 'texte', en), src = lien(x.lien), dl = iso(x.date_limite);
  const partage = 'https://wa.me/?text=' + encodeURIComponent(titre + '\n' + SITE + chemin(en, 'actualites', o.slug));
  return {titre: titre + ' · SYX Africa', desc: cut(txt, 190), corps: `<article class="ar">${etiquettes([[champ(x, 'date', en)], [champ(x, 'secteur', en)], [dl && limite(x, en), dl && dl < auj() ? '' : 'open']])}<h1>${esc(titre)}</h1>
<p class="dek">${esc(txt)}</p>${(x.dossier || []).map(d => `<section class="pa"><h2>${esc(champ(d, 'titre', en))}</h2><p>${esc(champ(d, 'texte', en))}</p></section>`).join('')}
<div class="ac">${src ? `<a class="bt" href="${esc(src)}" target="_blank" rel="noopener">${en ? 'Read the source' : 'Lire la source'}${x.source ? (en ? ': ' : ' : ') + esc(x.source) : ''} ↗</a>` : ''}<a class="bt g" href="${esc(partage)}" target="_blank" rel="noopener">${en ? 'Share on WhatsApp' : 'Partager sur WhatsApp'}</a></div>
<p style="margin-top:24px"><a href="${chemin(en, 'actualites')}">${en ? 'See all news' : 'Voir toutes les actualités'}</a></p></article>`};
}

/* ---------- à propos : la mission et le fondateur ----------
   Quand on cherche le nom du fondateur sur Google, c'est cette page qui doit sortir : son nom est donc dans le titre.
   Pas d'adresse, de téléphone, d'e-mail personnel ni de date de naissance ici. */
const LINKEDIN = 'https://www.linkedin.com/in/silas-badague-yingmon-231181331', COURRIEL = 'contact@syxafrica.com', COURRIEL_FD = 'badague@syxafrica.com';
const CSS_FD = `main>.fd-h,main>.fd-b,main>.fd-c{max-width:none}
.fd-h{display:grid;grid-template-columns:1fr 1fr;background:#ffc8ae;border-radius:24px;overflow:hidden;color:var(--n)}
.fd-t{padding:clamp(26px,3.6vw,46px);align-self:center}.fd-h h1{font-size:clamp(40px,5.4vw,66px);line-height:1;letter-spacing:-.02em}
.fd-r{font:800 clamp(20px,2.2vw,26px)/1.2 var(--d);font-stretch:85%;margin:16px 0 0;padding-top:16px;position:relative}.fd-r::before{content:"";position:absolute;top:0;left:0;width:72px;height:4px;border-radius:2px;background:var(--n)}
.fd-i{font-size:21px;line-height:1.5;margin:12px 0 0;max-width:50ch}.fd-l{display:flex;flex-wrap:wrap;align-items:center;gap:12px 20px;margin:26px 0 0}.fd-m{color:var(--n);font-weight:600;padding:8px 0}
.fd-g{display:grid;grid-template-columns:1fr 3fr;grid-template-rows:auto minmax(0,1fr);min-width:0}.fd-g svg{display:block;width:100%;height:100%}.fd-g svg:first-child{grid-column:1/-1;height:auto}.fd-g svg+svg{height:0;min-height:100%}.fd-g img{grid-column:2;display:block;width:100%;height:100%;object-fit:cover;object-position:50% 20%}
.fd-c{padding:clamp(34px,4.5vw,56px) 0 0}.fd-c h2{margin:0;font-size:clamp(28px,3.2vw,38px);color:var(--n)}.fd-c ol{list-style:none;margin:28px 0 0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}
.fd-c li{position:relative;padding:36px 28px 0 0}.fd-c li::before{content:"";position:absolute;top:9px;left:0;right:0;height:4px;background:var(--n)}.fd-c li::after{content:"";box-sizing:border-box;position:absolute;top:0;left:0;width:22px;height:22px;border-radius:50%;background:var(--n)}
.fd-c .on::before{background:linear-gradient(90deg,#f0b430 55%,rgba(240,180,48,0))}.fd-c .on::after{background:#f0b430;border:4px solid var(--n)}.fd-c span{font-weight:600;font-size:15.5px;color:var(--s)}.fd-c h3{margin:4px 0 6px;font-size:23px;line-height:1.2;color:var(--n)}.fd-c p{margin:0;font-size:16.5px;line-height:1.5}
.fd-c li b{display:inline-block;margin:10px 0 0;font-size:14px;background:#fdeec6;color:#5c3d00;border-radius:999px;padding:3px 12px}
.fd-b{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:12px 48px;padding:clamp(34px,4.5vw,56px) clamp(0px,4.5vw,60px)}.fd-b h2{margin:0;font-size:clamp(28px,3.2vw,38px);line-height:1.08;color:var(--n);text-wrap:balance}
.fd-b p{margin:0 0 18px;font-size:18px;line-height:1.65;max-width:62ch}.fd-b p:last-child{margin:0}.fd-b p:first-child{font-size:21px;line-height:1.5;font-weight:500}
.fd-q{background:var(--n);color:#fff;border-radius:24px;padding:clamp(28px,4.5vw,60px)}.fd-q h2{color:#f0b430}
@media(max-width:860px){.fd-h,.fd-b,.fd-c ol{grid-template-columns:1fr}.fd-c{padding-left:4.5vw;padding-right:4.5vw}.fd-c li{padding:0 0 28px 40px}.fd-c li:last-child{padding-bottom:0}.fd-c li::before{top:9px;bottom:-9px;left:9px;right:auto;width:4px;height:auto}.fd-c .on::before{bottom:0;background:linear-gradient(#f0b430 55%,rgba(240,180,48,0))}.fd-g{order:-1}.fd-b p{font-size:17px}.fd-b p:first-child{font-size:19px}}
.fd-c{padding-left:0!important;padding-right:0!important}.fd-c ol{gap:16px;margin-top:22px}.fd-c li{border-radius:26px;padding:24px!important;background:var(--c2)}.fd-c li:nth-child(2){background:var(--c3)}.fd-c li:nth-child(3){background:var(--c4)}.fd-c li::before,.fd-c li::after{display:none}.fd-c li b{background:#fff}
.fd-b{border-radius:26px;padding:clamp(24px,4vw,48px);margin-top:16px}.fd-c+.fd-b{margin-top:44px;background:var(--c5)}.fd-q{background:var(--c2);color:var(--i)}.fd-q h2{color:var(--n)}.fd-q+.fd-b{background:var(--c1)}.fd-b+.ac{margin-top:32px}`;
/* Mosaïque de l'accueil autour du portrait. La photo est une vraie image, pour que Google puisse la lire.
   Pour la changer : garder les mêmes noms de fichiers dans img/ (carré, 900 et 480 pixels, plus le JPEG) et l'image de partage. */
const PORTRAIT = '/img/silas-badague-yingmon', PARTAGE_FD = '/img/partage-fondateur.jpg';
const mosaique = en => `<div class="fd-g"><svg viewBox="0 0 400 100" aria-hidden="true"><path fill="#fff" d="M0 0h400v100H0z"/>
<path fill="#102653" d="M0 100A100 100 0 0 0 100 0v100z"/><path fill="#f0b430" d="M100 0h100v100H100z"/><path fill="#d9572b" d="M100 0a50 50 0 0 1 0 100zM150 0a50 50 0 0 1 0 100z"/>
<path fill="#cfdff8" d="M200 0h100v100H200z"/><g fill="none" stroke="#102653" stroke-width="13"><circle cx="300" cy="0" r="28"/><circle cx="300" cy="0" r="56"/><circle cx="300" cy="0" r="84"/></g>
<path fill="#2d5bb5" d="M300 0h100v100H300z"/><path fill="#f0b430" d="M350 0l50 50-50 50-50-50z"/><path fill="#2d5bb5" d="M350 29l21 21-21 21-21-21z"/></svg>
<svg viewBox="0 100 100 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="#fff" d="M0 100h100v300H0z"/>
<path fill="#2d5bb5" d="M0 100h100v100H0z"/><path fill="#cfdff8" d="M30 100h34l34 50-34 50H30l34-50z"/>
<path fill="#d9572b" d="M12 212l12-12 26 26 26-26 24 24-26 26 26 26-24 24-26-26-26 26-24-24 26-26-26-26z"/>
<path fill="#f0b430" d="M0 300h100v100H0z"/><path fill="#102653" d="M0 400a100 100 0 0 1 100-100v100z"/></svg>
<img src="${PORTRAIT}-900.webp" srcset="${PORTRAIT}-480.webp 480w, ${PORTRAIT}-900.webp 900w" sizes="(max-width:860px) 70vw, 400px" width="900" height="900" alt="${en ? 'Portrait of Silas Badagué Yingmon, founder of SYX Africa' : 'Portrait de Silas Badagué Yingmon, fondateur de SYX Africa'}" fetchpriority="high"></div>`;
function aPropos(en) {
  const url = SITE + chemin(en, APROPOS), org = SITE + '/#organisation', moi = SITE + '/a-propos#fondateur';
  const intro = en ? 'SYX Africa is a free information platform that enables young Africans to choose their studies and find scholarships, schools, internships, jobs and courses, in French and English, with the link to the official source.'
    : 'SYX Africa est une plateforme d’information gratuite qui permet aux jeunes d’Afrique de choisir leurs études et de trouver bourses, écoles, stages, emplois et formations, en français et en anglais, avec le lien vers la source officielle.';
  // Texte écrit par le fondateur : ne pas le reformuler. « @@ » est remplacé par l'adresse de contact.
  const t = en ? {intro: "I founded SYX Africa to enable young Africans to find their direction, build their skills and find the opportunities that suit them.", h: ["Where the idea came from", "Our mission", "What comes next"], idee: ["SYX Africa starts from a simple observation. After the baccalauréat, many students choose their path without the information they need.", "I saw it around me. Some had just passed the baccalauréat and did not know what to do next, and others, already at university, wondered why they were there. Yet they had talent. What they lacked was guidance, and someone who would allow them to understand what they could do with it.", "This observation has driven me for several years, and it is still true today. The difficulty continues during their studies. Schools, internships and job offers exist, but they remain little known or poorly explained. Some therefore miss an opportunity, or make choices that reflect neither their ambition nor their talent."], mission: ["That is why SYX Africa brings together in one place guidance, schools, scholarships, entrance exams, courses, internships, jobs and entrepreneurship, then explains them simply. Access to information is free, in French and English, with a link to the source.", "We do not claim to have all the answers, and we do not choose for anyone. We simply want every young person to be able to decide while better informed."], suite: ["SYX Africa began with guidance, but the project already goes further. Companies and organisations can create an account here too, because enabling young people to move forward also means bringing them closer to those who recruit, train and fund.", "What you see today is only a beginning. As for what comes next, we prefer to build it before announcing it.", "If you have a question, an idea or a mistake to report, write to our team at @@."]}
    : {intro: "J’ai fondé SYX Africa pour permettre aux jeunes d’Afrique de s’orienter, de se former et de trouver les opportunités qui leur correspondent.", h: ["D’où vient l’idée", "Notre mission", "Et la suite"], idee: ["SYX Africa part d’un constat simple. Après le bac, beaucoup d’élèves choisissent leur voie sans avoir les informations nécessaires.", "Je l’ai vu autour de moi. Certains bacheliers ne savaient pas quoi faire ensuite, et d’autres, déjà à l’université, se demandaient pourquoi ils étaient là. Ils avaient pourtant du talent, mais il leur manquait des repères, et quelqu’un pour leur permettre de comprendre ce qu’ils pouvaient en faire.", "Ce constat m’anime depuis plusieurs années, et il reste vrai aujourd’hui. La difficulté continue pendant les études. Les écoles, les stages et les offres d’emploi existent, mais ils restent mal connus ou mal expliqués. Certains passent ainsi à côté d’une opportunité, ou font des choix qui ne reflètent ni leur ambition ni leur talent."], mission: ["C’est pourquoi SYX Africa rassemble au même endroit l’orientation, les écoles, les bourses, les concours, les formations, les stages, les emplois et l’entrepreneuriat, puis les explique simplement. L’accès à l’information est gratuit, en français et en anglais, avec un lien vers la source.", "Nous ne prétendons pas avoir toutes les réponses, et nous ne choisissons à la place de personne. Nous souhaitons simplement que chaque jeune puisse décider en étant mieux informé."], suite: ["SYX Africa a commencé par l’orientation, mais le projet va déjà plus loin. Les entreprises et les organisations peuvent elles aussi y créer un compte, parce que permettre aux jeunes d’avancer, c’est aussi les rapprocher de ceux qui recrutent, qui forment et qui financent.", "Ce que vous voyez aujourd’hui n’est qu’un début. La suite, nous préférons la construire avant de l’annoncer.", "Si vous avez une question, une idée ou une erreur à signaler, écrivez à notre équipe à @@."]};
  // Le parcours : lieu, diplôme, détail, et 1 si c'est en cours.
  const parcours = en ? [['N’Djamena, Chad', 'Baccalauréat, série C'], ['Yaoundé, Cameroon', 'Degree in mathematics', 'University of Yaoundé I, probability and statistics option'], ['Yaoundé, Cameroon', 'Statistician-economist engineer', 'ISSEA, specialising in finance and actuarial science', 1]]
    : [['N’Djamena, Tchad', 'Baccalauréat série C'], ['Yaoundé, Cameroun', 'Licence de mathématiques', 'Université de Yaoundé I, option probabilités et statistique'], ['Yaoundé, Cameroun', 'Ingénieur statisticien économiste', 'ISSEA, spécialité finance et actuariat', 1]];
  const paras = l => l.map(x => `<p>${x.replace('@@', `<a href="mailto:${COURRIEL}">${COURRIEL}</a>`)}</p>`).join('');
  return {titre: en ? 'Silas Badagué Yingmon, founder of SYX Africa · About' : 'Silas Badagué Yingmon, fondateur de SYX Africa · À propos',
    desc: en ? 'SYX Africa enables young Africans to find scholarships, schools, jobs and courses. Meet its founder, Silas Badagué Yingmon.' : 'SYX Africa permet aux jeunes d’Afrique de trouver bourses, écoles, emplois et formations. Découvrez son fondateur, Silas Badagué Yingmon.',
    donnees: [{'@context': 'https://schema.org', '@graph': [
      {'@type': 'AboutPage', '@id': url, url, name: en ? 'About SYX Africa' : 'À propos de SYX Africa', inLanguage: en ? 'en' : 'fr', about: [{'@id': org}, {'@id': moi}]},
      {'@type': 'Organization', '@id': org, name: 'SYX Africa', url: SITE + '/', logo: SITE + '/logo-syx-africa.png', foundingDate: '2026', description: intro, email: COURRIEL, founder: {'@id': moi}},
      {'@type': 'Person', '@id': moi, name: 'Silas Badagué Yingmon', alternateName: ['Silas Badague Yingmon', 'Badagué Yingmon Silas'], givenName: 'Silas', familyName: 'Badagué Yingmon',
        jobTitle: en ? 'Founder of SYX Africa' : 'Fondateur de SYX Africa', worksFor: {'@id': org}, url: SITE + '/a-propos', image: SITE + PORTRAIT + '.jpg', email: COURRIEL_FD, sameAs: [LINKEDIN],
        alumniOf: {'@type': 'CollegeOrUniversity', name: en ? 'University of Yaoundé I' : 'Université de Yaoundé I'}}]}],
    corps: `<style>${CSS_FD}</style><section class="fd-h" id="fondateur"><div class="fd-t"><h1>Silas Badagué Yingmon</h1><p class="fd-r">${en ? 'Founder of SYX Africa' : 'Fondateur de SYX Africa'}</p>
<p class="fd-i">${t.intro}</p>
<p class="fd-l"><a class="bt" href="${LINKEDIN}" target="_blank" rel="me noopener">${en ? 'See my LinkedIn profile' : 'Voir mon profil LinkedIn'}</a><a class="fd-m" href="mailto:${COURRIEL_FD}">${COURRIEL_FD}</a></p></div>${mosaique(en)}</section>
<section class="fd-c"><h2>${en ? 'My path' : 'Mon parcours'}</h2><ol>${parcours.map(([ou, quoi, detail, cours]) => `<li${cours ? ' class="on"' : ''}><span>${ou}</span><h3>${quoi}</h3>${detail ? `<p>${detail}</p>` : ''}${cours ? `<b>${en ? 'In progress' : 'En cours'}</b>` : ''}</li>`).join('')}</ol></section>
<section class="fd-b"><h2>${t.h[0]}</h2><div>${paras(t.idee)}</div></section>
<section class="fd-b fd-q"><h2>${t.h[1]}</h2><div>${paras(t.mission)}</div></section>
<section class="fd-b"><h2>${t.h[2]}</h2><div>${paras(t.suite)}</div></section>
<div class="ac"><a class="bt" href="/${en ? '?lang=en' : ''}">${en ? 'Discover SYX Africa' : 'Découvrir SYX Africa'}</a><a class="bt g" href="${app(en, 'compte')}">${en ? 'Create an account' : 'Créer un compte'}</a></div>`};
}

/* ---------- réponses ---------- */
const reponse = (request, html, status) => {
  const h = {'content-type': 'text/html; charset=utf-8', 'cache-control': status === 200 ? 'public, max-age=300' : 'no-store', ...SECURITE};
  // Les versions d'essai et l'adresse pages.dev ne doivent pas apparaître dans Google.
  if (new URL(request.url).origin !== SITE) h['x-robots-tag'] = 'noindex';
  return new Response(html, {status, headers: h});
};

/* Répond à une adresse. `parts` : les morceaux après la langue, par exemple ['bourses', 'chevening']. */
/* Réseaux officiels réglés dans data/site.json : même liste que SUIVRE_NOMS dans index.html. Un réseau sans lien n'est pas affiché. */
const RESEAUX = [['facebook', 'Facebook', 'Facebook'], ['whatsapp_chaine', 'Chaîne WhatsApp', 'WhatsApp channel'], ['telegram', 'Telegram', 'Telegram'], ['linkedin', 'LinkedIn', 'LinkedIn'], ['tiktok', 'TikTok', 'TikTok'], ['instagram', 'Instagram', 'Instagram'], ['youtube', 'YouTube', 'YouTube']];
const liensReseaux = (site, en) => RESEAUX.map(([k, f, a]) => [en ? a : f, String((site && site[k]) || '').trim()]).filter(([, u]) => /^https:\/\//.test(u));

async function rendre({request, env}, parts, en) {
  const origin = new URL(request.url).origin, rub = parts[0], R = RUB[rub], T = a => a[+en];
  const site = await lire(env, origin, 'site').catch(() => null), reseaux = liensReseaux(site, en), pg = o => page({...o, reseaux});
  const absente = async () => reponse(request, pg({en, parts: R ? [rub] : [PLAN], rub, absente: true, titre: (en ? 'Page not found' : 'Page introuvable') + ' · SYX Africa', desc: '', fil: [[en ? 'Page not found' : 'Page introuvable', '']],
    corps: `<h1>${en ? 'This page no longer exists' : 'Cette page n’existe plus'}</h1><p class="dek">${en ? 'The listing may have been removed or renamed.' : 'L’annonce a peut-être été retirée ou renommée.'}</p><div class="ac"><a class="bt" href="${R ? chemin(en, rub) : chemin(en, PLAN)}">${R ? esc(T(R.h1)) : en ? 'See all sections' : 'Voir toutes les rubriques'}</a></div>`}), 404);

  if (rub === APROPOS && parts.length === 1) {
    const nom = en ? 'About' : 'À propos';
    return reponse(request, pg({en, parts, ...aPropos(en), img: SITE + PARTAGE_FD, fil: [[nom, chemin(en, APROPOS)]]}), 200);
  }
  if (rub === PLAN && parts.length === 1) {
    const bs = fiches('bourses', await lire(env, origin, 'bourses')), cs = fiches('concours', await lire(env, origin, 'concours'));
    const col = (k, l) => `<section class="pa"><h2>${esc(T(RUB[k].nom))} (${l.length})</h2><ul class="cp">${l.map(o => `<li><a href="${chemin(en, k, o.slug)}">${esc(nomDe(o.x, en))}</a></li>`).join('')}</ul></section>`;
    const nom = en ? 'Site map' : 'Plan du site';
    return reponse(request, pg({en, parts, titre: nom + ' · SYX Africa', desc: en ? 'All the sections, scholarships and competitions on SYX Africa.' : 'Toutes les rubriques, les bourses et les concours de SYX Africa.', img: await image(env, origin, 'partage'), fil: [[nom, chemin(en, PLAN)]],
      corps: `<h1 style="margin-bottom:28px">${nom}</h1><section class="pa"><h2>${en ? 'Sections' : 'Rubriques'}</h2><ul class="cp">${Object.keys(RUB).map(k => `<li><a href="${chemin(en, k)}">${esc(T(RUB[k].nom))}</a></li>`).join('')}<li><a href="${chemin(en, APROPOS)}">${en ? 'About' : 'À propos'}</a></li></ul></section>${col('bourses', bs)}${col('concours', cs)}`}), 200);
  }
  if (!R || parts.length > 2 || (parts.length === 2 && !R.fiches && rub !== 'actualites')) return absente();

  const d = await Promise.all(R.f.map(f => lire(env, origin, f))), img = await image(env, origin, R.img), piste = [T(R.nom), chemin(en, rub)];
  if (parts.length === 2 && rub === 'actualites') {
    const o = actus(d[0]).find(p => p.slug === parts[1]); if (!o) return absente();
    const a = article(o, en);
    return reponse(request, pg({en, parts, rub, img, titre: a.titre, desc: a.desc, corps: a.corps, fil: [piste, [champ(o.x, 'titre', en), chemin(en, rub, o.slug)]]}), 200);
  }
  if (parts.length === 2) {
    const toutes = fiches(rub, d[0]), o = toutes.find(p => p.slug === parts[1]);
    if (!o) return absente();
    const f = fiche(rub, o, toutes, en);
    return reponse(request, pg({en, parts, rub, img, titre: f.titre, desc: f.desc, corps: f.corps, fil: [piste, [nomDe(o.x, en), chemin(en, rub, o.slug)]]}), 200);
  }
  const donnees = R.fiches ? [{'@context': 'https://schema.org', '@type': 'ItemList', itemListElement: trier(rub, fiches(rub, d[0]), en).map((o, i) => ({'@type': 'ListItem', position: i + 1, url: SITE + chemin(en, rub, o.slug)}))}] : [];
  // Écoles : les filtres sont dans la page, ils passent avant les boutons.
  const boutons = `<div class="ac"><a class="bt" href="${app(en, rub)}">${rub === 'ecoles' ? (en ? 'See the full profiles' : 'Voir les fiches complètes') : en ? 'Search and filter on SYX Africa' : 'Chercher et filtrer sur SYX Africa'}</a><a class="bt g" href="${app(en, 'alertes')}">${en ? 'Get alerts' : 'Recevoir les alertes'}</a></div>`;
  return reponse(request, pg({en, parts, rub, img, donnees, titre: T(R.h1) + ' · SYX Africa', desc: cut(T(R.dek), 158), fil: [piste],
    tete: `<h1>${esc(T(R.h1))}</h1><p class="dek">${esc(T(R.dek))}${rub === 'ecoles' ? ` <a href="${app(en, rub)}">${en ? 'See the full profiles' : 'Voir les fiches complètes'}</a>` : ''}</p>${rub === 'ecoles' ? '' : boutons}`, corps: `${LISTES[rub](d, en)}${rub === 'ecoles' ? boutons : ''}`}), 200);
}

/* Gestionnaire commun : functions/<rubrique>/[[path]].js et functions/en/[[path]].js l'utilisent. */
export const servir = (rub) => async ctx => {
  const url = new URL(ctx.request.url), reste = [].concat(ctx.params.path || []).filter(Boolean);
  if (url.pathname.length > 1 && url.pathname.endsWith('/')) { url.pathname = url.pathname.replace(/\/+$/, ''); return Response.redirect(url.href, 301); }
  if (!rub && !reste.length) return Response.redirect(url.origin + '/?lang=en', 302);
  return rendre(ctx, rub ? [rub, ...reste] : reste, !rub);
};

/* Le plan du site donné à Google. */
export async function plan({request, env}) {
  const origin = new URL(request.url).origin, l = [];
  const deux = (...p) => { const fr = SITE + chemin(false, ...p), en = SITE + chemin(true, ...p), alt = `<xhtml:link rel="alternate" hreflang="fr" href="${fr}"/><xhtml:link rel="alternate" hreflang="en" href="${en}"/>`; l.push(`<url><loc>${fr}</loc>${alt}</url>`, `<url><loc>${en}</loc>${alt}</url>`); };
  l.push(`<url><loc>${SITE}/</loc></url>`);
  deux(APROPOS);
  for (const k of Object.keys(RUB)) {
    deux(k);
    if (RUB[k].fiches) for (const o of fiches(k, await lire(env, origin, k))) deux(k, o.slug);
  }
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${l.join('\n')}\n</urlset>\n`, {headers: {'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=600'}});
}
