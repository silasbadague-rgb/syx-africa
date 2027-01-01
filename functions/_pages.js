/* SYX Africa : les pages lues par Google (/bourses, /bourses/chevening, /concours, /en/bourses…).
   Chaque page est fabriquée à la demande à partir des fichiers data/ : quand la mise à jour du matin change
   une bourse ou un concours, la page et le plan du site (/sitemap.xml) suivent tout seuls.
   Ce fichier n'exporte aucun gestionnaire de requête : il ne crée donc aucune adresse. */

import {PROVENANCE} from './_provenance.js';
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
  ecoles: {f: ['ecoles', 'ecoles-liste', 'masques'], img: 'partage',
    nom: ['Écoles et universités', 'Schools and universities'], h1: ['Écoles et universités d’Afrique', 'Schools and universities in Africa'],
    dek: ['Un annuaire des universités, grandes écoles et instituts de toute l’Afrique, pays par pays, avec la voie d’admission, les conditions et le lien officiel.', 'A directory of universities, specialised schools and institutes across Africa, country by country, with admission routes, requirements and the official link.']},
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
const LANGUES_OFFRES = {fr: ['Travail en français', 'Work in French'], en: ['Travail en anglais', 'Work in English'], deux: ['Français et anglais', 'French and English'], choix: ['Français ou anglais', 'French or English']};
const TYPES_OFFRES = {stage: ['Stage', 'Internship'], jeunes: ['Jeunes diplômés', 'Young graduates'], emploi: ['Emploi', 'Job']};
const TYPES_AGRI = {finance: ['Financement', 'Funding'], subvention: ['Subvention', 'Grant'], pret: ['Prêt', 'Loan'], concours: ['Concours et prix', 'Prize'], incubateur: ['Incubateur', 'Incubator'], formation: ['Formation', 'Course'], bourse: ['Bourse', 'Scholarship'], stage: ['Stage', 'Internship']};

const CERTIFICATS = {g: ['Certificat gratuit', 'Free certificate'], p: ['Cours gratuit, certificat payant', 'Free course, paid certificate'], a: ['Certificat gratuit avec l’aide financière', 'Free certificate with financial aid'], n: ['Sans certificat', 'No certificate']};
const PROFILS = {etu: ['Étudiants', 'Students'], porteur: ['Porteurs de projet', 'Project founders'], ent: ['Entreprises', 'Businesses'], cher: ['Chercheurs', 'Researchers']};

/* Filtres de la page Écoles : mêmes libellés que ETYPES, EDOMS et EADM dans index.html. */
const TYPES_ECOLES = {pub: ['Université publique', 'Public university'], ge: ['Grande école ou institut', 'Grande école or institute'], apres: ['École après la licence', 'After a bachelor’s degree'], prive: ['Établissement privé', 'Private institution'], nat: ['Concours national', 'National exam'], reg: ['École régionale (CEMAC)', 'Regional school (CEMAC)'], intl: ['École régionale ou internationale', 'Regional or international school']};
const DOMAINES_ECOLES = {inge: ['Ingénierie', 'Engineering'], sante: ['Santé et social', 'Health and social work'], eco: ['Économie et gestion', 'Economics and business'], ens: ['Enseignement', 'Teaching'], agri: ['Agriculture et environnement', 'Agriculture and environment'], droit: ['Droit et administration', 'Law and administration'], num: ['Numérique', 'Digital'], lettres: ['Lettres, langues et arts', 'Humanities, languages and arts']};
const ADMISSIONS = {concours: ['Concours', 'Competitive exam'], dossier: ['Sur dossier', 'On application']};

/* ---------- petits outils ---------- */
export const slugOf = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const cut = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : s; };
/* Sites de presse qui relaient un avis : on ne les présente pas comme une page officielle (même liste que index.html). */
const PRESSE = /^https?:\/\/([^/]+\.)?(moussonews\.com|beninwebtv\.bj|ami\.mr|acp\.cd|idaraty\.tn|afri-carrieres\.com|emploitogo\.info|24heureinfo\.com|gnatepe\.com|edunews\.tg|yutina\.com|togoenlive\.tg|lavoixdelanation\.tg|letemoin\.tg|republiquetogolaise\.tg|kamerpower\.com|infospratiques\.cm|minajobs\.net|guindima\.sn|guineenews\.org|lesdepechesdutchad\.com|alwihdainfo\.com|tchadinfos\.com|projobivoire\.net|allafrica\.com|algerie360\.com|rifxalima\.com|lapresse\.tn|lanouvelletribune\.info|sidwaya\.info|gabonreview\.com|actualite\.cd|infosconcourseducation\.com|cameroondesks\.com)(\/|$)/i;
/* Pas de « ; » ni de « : » seul en début de ligne */
const insec = s => String(s == null ? '' : s).replace(/ ([;:!?»])/g, '\u00a0$1');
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
ul.li{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.li>li{border-radius:26px;padding:24px;display:flex;flex-direction:column;background:var(--c5)}.li>li:nth-child(5n+1){background:var(--c1)}.li>li:nth-child(5n+2){background:var(--c2)}.li>li:nth-child(5n+3){background:var(--c3)}.li>li:nth-child(5n+4){background:var(--c4)}
.li>li:target{outline:3px solid var(--n);scroll-margin-top:20px}.li h3 a{text-decoration:none}.li h3 a:hover{text-decoration:underline}.li h3 a[target]::after{content:" ↗"}.li p{margin:8px 0 0}.mu{color:var(--s);font-size:15.5px}
.lo{flex:none;width:58px;height:58px;border-radius:16px;background:#fff;padding:6px;object-fit:contain;margin-bottom:18px;color:var(--n)}span.lo{display:grid;place-items:center}span.lo svg{width:34px;height:34px}
.li .da{margin-top:auto;padding-top:18px}.da b{display:block;font:800 28px/1.12 var(--d);font-stretch:85%;color:var(--n)}.da span{display:block;font-size:15.5px;margin-top:3px}.hot,.open{font-weight:700}.hot{color:#9c2f0b}.open{color:#14562c}.off span{color:var(--s)}
.ht{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.pa{border-radius:26px;padding:clamp(22px,3vw,36px);margin-top:16px;background:var(--c5)}.pa:nth-of-type(5n+1){background:var(--c1)}.pa:nth-of-type(5n+2){background:var(--c2)}.pa:nth-of-type(5n+3){background:var(--c3)}.pa:nth-of-type(5n+4){background:var(--c4)}.pa h2{margin:0 0 14px}.pa p{margin:0 0 14px;max-width:75ch}.pa>:last-child{margin-bottom:0}
dl{display:grid;grid-template-columns:minmax(120px,210px) 1fr;margin:0}dt,dd{padding:12px 0;margin:0;border-top:1px solid rgba(16,38,83,.14)}dt{font-weight:700;color:var(--n);padding-right:18px}dl>dt:first-child,dl>dt:first-child+dd{border:0}.pa p+dl>dt:first-child,.pa p+dl>dt:first-child+dd{border-top:1px solid rgba(16,38,83,.14)}.pa dl+p{margin-top:14px}
.bt{display:inline-block;background:var(--n);color:#fff;border:2px solid var(--n);border-radius:14px;padding:11px 20px;font-weight:700;text-decoration:none}.bt.g{background:#fdeec6;color:var(--n);border-color:#fdeec6}
.ac{display:flex;flex-wrap:wrap;gap:10px;margin:26px 0 0}.note{color:var(--s);margin:20px 0 0}.note p{margin:0}
.fi{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:16px;align-items:start}.fi .bl{border-radius:26px;padding:clamp(22px,3vw,34px)}.fi .tx{background:var(--c1);align-self:stretch}.fi .tx h1{font-size:clamp(32px,4.6vw,50px)}.fi .tx p{margin:18px 0 0;font-size:20px;line-height:1.55;max-width:52ch}.fi .tx .lo{width:80px;height:80px;border-radius:20px;padding:9px;margin-bottom:22px}.cote{background:var(--c2)}.cote p{margin:0}.cote .j{font:800 31px/1.12 var(--d);font-stretch:85%;color:var(--n);margin:4px 0 6px}.cote .bt{display:block;text-align:center;margin:20px 0 4px}.cote .l{margin-top:12px}
.tu{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px;margin:16px 0 0}.tu div{border-radius:26px;padding:22px 24px;background:var(--c3)}.tu div:nth-child(2){background:var(--c4)}.tu div:nth-child(3){background:var(--c5)}.tu span{display:block;font-size:15.5px;color:var(--s)}.tu b{display:block;font:800 22px/1.2 var(--d);font-stretch:85%;color:var(--n);margin-top:4px}
.fa{border:1px solid var(--r);border-radius:26px;padding:12px clamp(20px,3vw,34px)}
.ar{max-width:860px;margin:0 auto}.ar h1{font-size:clamp(32px,4.8vw,52px)}.tg{display:flex;flex-wrap:wrap;gap:2px 18px;margin:0 0 14px;font-size:15.5px;color:var(--s)}.ar .dek{color:var(--i);margin-bottom:28px}
.cp{columns:2 300px;column-gap:32px;margin:0;padding:0;list-style:none}.cp li{break-inside:avoid;margin:0 0 8px}
.ba{padding-top:0;margin-bottom:30px;background:var(--b,var(--c5));position:relative;overflow:hidden}.ba::before{content:"";position:absolute;inset:0;background:var(--m);background-size:220px;opacity:.75;-webkit-mask:linear-gradient(90deg,transparent 50%,#000 82%);mask:linear-gradient(90deg,transparent 50%,#000 82%)}.ba .w{position:relative;display:flex;align-items:center;justify-content:space-between;gap:32px;padding-bottom:38px}.ba h1{font-size:clamp(32px,4.6vw,50px)}.ba .dek{color:#26365a}.ba .fil,.ba .fil a{color:var(--n)}.ba .lo{width:134px;height:134px;border-radius:50%;margin:24px 0 0;background:var(--n);color:#fff}.ba .lo svg{width:64px;height:64px}
.on{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 6px;padding:0;list-style:none}.on a{display:block;border:1px solid #cdd3df;border-radius:999px;padding:8px 16px;font-weight:600;font-size:15px;color:var(--n);text-decoration:none;background:#fff}.on a[aria-current]{background:var(--n);border-color:var(--n);color:#fff}
.tt+.on{justify-content:center;margin-top:34px}h2.gr{margin:26px 0 14px}
ul.ca{list-style:none;margin:0;padding:0;display:grid;gap:12px}.ca>li{border:1px solid #dfe3ea;border-radius:16px;padding:20px 22px;display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:0 20px;background:#fff}.ca>li:target{outline:3px solid var(--n);scroll-margin-top:20px}.ca .lo{background:var(--b,var(--c5));margin:0}.ca p{margin:6px 0 0}.ca h3 a{text-decoration:none}.ca h3 a:hover{text-decoration:underline}.ca .co{grid-column:2}
.ca .cd{grid-column:3;width:176px;border-left:1px solid #dfe3ea;padding-left:20px;font-size:15px;color:var(--s)}.cd b{display:block;font:800 20px/1.2 var(--d);font-stretch:85%;color:var(--n);margin:2px 0}.cd .hot{color:#9c2f0b}.cd .open{color:#14562c}
.jo{width:74px;border-radius:14px;background:var(--b);text-align:center;padding:9px 4px 10px;align-self:start;font-size:14px;line-height:1.3;color:var(--n);font-weight:600}.jo b{display:block;font:800 30px/1.05 var(--d);font-stretch:85%}
.li.de{grid-template-columns:repeat(2,minmax(0,1fr))}.de>li>p{margin-top:12px}.de dl{margin:16px 0 0;font-size:15.5px;grid-template-columns:auto 1fr}.de dt,.de dd{padding:8px 0}.de dt{padding-right:18px}.de .te{display:flex;gap:16px;align-items:center}.de .te .lo{margin:0}.de .te p{margin:4px 0 0}.de .pi{margin-top:auto;padding-top:18px;display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:14px}.de .pi .da{padding:0;margin:0}.de .bt{padding:9px 18px}
.pg{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:12px 20px;margin:32px 0 0}.pg span{color:var(--s)}.pg .bt{min-width:150px;text-align:center}
details>summary{cursor:pointer;list-style:none}details>summary::-webkit-details-marker{display:none}summary h2{margin:0!important;display:flex;justify-content:space-between;align-items:center;gap:12px}summary h2::after{content:"+";font:400 28px/1 system-ui,sans-serif;flex:none}details[open]>summary h2::after{content:"–"}
.ac2{display:grid;gap:12px;margin-top:0}.ac2 details{border:1px solid #dfe3ea;border-radius:16px;padding:20px 24px;background:#fff}.ac2 summary p{margin:6px 34px 0 0;color:var(--s)}.ac2 dl{margin-top:14px}.ac2 h2{font-size:23px}
.ca .pi{grid-column:1/-1;border-top:1px solid #dfe3ea;margin-top:16px;padding-top:14px;display:flex;flex-wrap:wrap;align-items:center;gap:8px 20px;font-size:15px;font-weight:600}.ca .pi a:not(.bt){text-decoration:none}.ca .pi a:not(.bt):hover{text-decoration:underline}.ca .bt{padding:9px 16px;border-radius:9px;font-size:15px}.wa{display:inline-flex;align-items:center;gap:7px;color:#13693c;min-height:40px}
.ca .tg{margin:10px 0 0;font-weight:600;font-size:14.5px;color:#4a566e}.ca .tg .ok{color:#14562c}.ca .tg .vx{color:#7a4a00}.ca dl{margin-top:12px;font-size:15.5px;line-height:1.5;grid-template-columns:auto minmax(0,1fr)}.ca dt,.ca dd{border:0;padding:3px 0}.ca dt{padding-right:16px;max-width:150px}dd{white-space:pre-line}
.ca details{margin-top:12px}.ca summary{color:#1d4596;font-weight:600;font-size:15.5px;padding:6px 0}.ca summary::after,.fz summary::after{content:"";display:inline-block;width:8px;height:8px;border:solid currentColor;border-width:0 2px 2px 0;transform:rotate(45deg);margin:0 0 3px 10px}.ca details[open]>summary::after{transform:rotate(225deg);margin-bottom:-1px}.ca details dl{grid-template-columns:minmax(110px,170px) minmax(0,1fr);margin-top:4px}.ca details dt,.ca details dd{border-top:1px solid #e9ecf1;padding:9px 0}.ca details h4{margin:16px 0 0;color:var(--n);font-size:16px}.ca details p{font-size:15px}
.dr{width:22px;height:16px;object-fit:cover;border-radius:3px;border:1px solid #dfe3ea;vertical-align:-2px;margin-right:7px}.ca img.lo{background:#fff;border:1px solid #dfe3ea}
.py{display:flex;gap:8px;overflow-x:auto;margin:-8px 0 20px;padding:2px 0 10px;list-style:none;scrollbar-width:thin}.py a{display:flex;align-items:center;white-space:nowrap;border:1px solid #d5dae4;border-radius:999px;padding:8px 14px;font-weight:600;font-size:15.5px;color:var(--n);text-decoration:none;background:#fff}.py small{margin-left:9px;background:#e8edf6;border-radius:999px;padding:1px 9px;font-size:13px}.py a[aria-current]{background:var(--n);border-color:var(--n);color:#fff}.py a[aria-current] small{background:#33466f}
.ec{display:grid;grid-template-columns:270px minmax(0,1fr);gap:28px;align-items:start}.ec h2.gr{margin-top:0}.mi{grid-template-columns:repeat(2,minmax(0,1fr))!important}.mi>li{grid-template-columns:minmax(0,1fr)!important;grid-template-rows:1fr auto}.mi .co{grid-column:1!important}.mi h3{font-size:19px}.mi .pi{align-self:end}.ec .on{margin-bottom:16px}
.ac2 h3{font-size:18px;margin:22px 0 6px}.ac2 ul,.ac2 ol{margin:0;padding-left:22px}.ac2 li{margin:4px 0}.ac2 .d2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 36px}.ac2 table{border-collapse:collapse;width:100%;font-size:15.5px}.ac2 th,.ac2 td{text-align:left;padding:9px 12px 9px 0;border-top:1px solid var(--r);vertical-align:top}.ac2 th{color:var(--n);border:0}.ac2 .bt{margin-top:20px;padding:9px 18px}
footer{background:var(--n);color:#dfe7f3;padding:30px 0;font-size:15px}footer a{color:#fff}footer p{margin:0 0 10px}
[hidden]{display:none!important}.fz{border:1px solid #dfe3ea;border-radius:16px;padding:18px;background:#fff}.fz label{display:block;font-size:14.5px;font-weight:700;color:var(--n);margin:0 0 14px}.fz summary{display:none;font-weight:700;color:var(--n)}
.fz input,.fz select{display:block;width:100%;min-height:46px;margin-top:4px;padding:9px 12px;font:400 16px/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--i);background:#fff;border:1px solid #8d97ab;border-radius:10px}.fz .bt{width:100%;font:700 16px system-ui,sans-serif;cursor:pointer}.fz p{margin:12px 0 0;font-size:15px}
@media(max-width:960px){ul.li{grid-template-columns:repeat(2,minmax(0,1fr))}.fi{grid-template-columns:minmax(0,1fr)}}
@media(max-width:700px){.ac2 .d2,.mi{grid-template-columns:minmax(0,1fr)!important}.ca .bt{flex:1 1 100%;text-align:center}ul.li,ul.li.de{grid-template-columns:minmax(0,1fr);gap:12px}.ba .lo{display:none}.ba .w{padding-bottom:26px}.ba::before{opacity:.4}.ca>li{padding:18px;gap:0 14px}.ca>li,.mi>li{display:block!important}.ca .lo{float:left;width:46px;height:46px;border-radius:13px;margin:0 14px 8px 0}.jo{float:left;margin:0 14px 8px 0}.co>:not(h3,.mu){clear:left}.co h3,.co h3+.mu{overflow:hidden}.ca .cd{grid-column:1/-1;width:auto;border-left:0;border-top:1px solid #dfe3ea;padding:10px 0 0;margin-top:14px;clear:left;display:flex;flex-wrap:wrap;gap:2px 10px;align-items:baseline}.cd b{font-size:18px;margin:0}.jo{width:60px}.jo b{font-size:25px}.pg .bt{min-width:0;flex:1}.pg span{order:3;flex-basis:100%;text-align:center}.li>li{padding:20px;border-radius:22px}.lo{margin-bottom:14px}.fi .tx p{font-size:18px}.fi .tx .lo{width:64px;height:64px;border-radius:18px;margin-bottom:16px}h2{margin-top:40px}}
@media(max-width:860px){.ec{grid-template-columns:minmax(0,1fr);gap:18px}.fz{padding:12px 16px}.fz summary{display:block}.fz details[open] summary{margin-bottom:14px}}
@media(max-width:560px){.ca dl,.ca details dl{grid-template-columns:minmax(0,1fr)}.ca dt{max-width:none}.ca details dd{border:0}dl{grid-template-columns:1fr}dt{padding-bottom:0}dd{border:0!important;padding-top:2px}.ac .bt{width:100%;text-align:center}}`;
const LOGO = '<svg width="34" height="34" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="#102653"/><g transform="translate(24 24) scale(.52)"><path d="M6 94 78 22M6 6l88 88" stroke="#fff" stroke-width="17"/><path d="M58 6h36v36z" fill="#f0b430"/></g></svg>';

/* Le motif des rubriques du site, en blanc (le même que --motif dans index.html) */
const MOTIF = `url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22240%22 height=%22240%22 viewBox=%220 0 300 300%22%3E%3Cg fill=%22%23fff%22 fill-opacity=%22.42%22 stroke-opacity=%22.42%22%3E%3Cg transform=%22translate(0 0)%22%3E%3Cpath d=%22M0 0h100A100 100 0 0 1 0 100Z%22 fill=%22%23fff%22/%3E%3C/g%3E%3Cg transform=%22translate(100 0)%22%3E%3Cpath d=%22M14 14 86 86M86 14 14 86%22 stroke=%22%23fff%22 stroke-width=%2226%22/%3E%3C/g%3E%3Cg transform=%22translate(200 0)%22%3E%3Cpath d=%22M0 0h100a50 50 0 0 1-100 0ZM0 50h100a50 50 0 0 1-100 0Z%22 fill=%22%23fff%22/%3E%3C/g%3E%3Cg transform=%22translate(0 100)%22%3E%3Cpath d=%22M14 86 62 38%22 stroke=%22%23fff%22 stroke-width=%2222%22/%3E%3Cpath d=%22M36 10h54v54Z%22 fill=%22%23fff%22/%3E%3C/g%3E%3Cg transform=%22translate(100 100)%22%3E%3Cg fill=%22none%22 stroke=%22%23fff%22 stroke-width=%2213%22%3E%3Cpath d=%22M0 22A78 78 0 0 1 78 100M0 50A50 50 0 0 1 50 100M0 78A22 22 0 0 1 22 100%22/%3E%3C/g%3E%3C/g%3E%3Cg transform=%22translate(200 100)%22%3E%3Cpath d=%22M50 0 100 50 50 100 0 50ZM50 30 30 50 50 70 70 50Z%22 fill=%22%23fff%22/%3E%3C/g%3E%3Cg transform=%22translate(0 200)%22%3E%3Cpath d=%22M0 0h100a50 50 0 0 1-100 0ZM0 50h100a50 50 0 0 1-100 0Z%22 fill=%22%23fff%22/%3E%3C/g%3E%3Cg transform=%22translate(100 200)%22%3E%3Cpath d=%22M0 0h100A100 100 0 0 1 0 100Z%22 fill=%22%23fff%22/%3E%3C/g%3E%3Cg transform=%22translate(200 200)%22%3E%3Cpath d=%22M14 14 86 86M86 14 14 86%22 stroke=%22%23fff%22 stroke-width=%2226%22/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`;
/* Couleur du bandeau (la même que --fond dans index.html) et icône de chaque rubrique. Bourses n'y est pas : elle garde son en-tête centré. */
const BANDEAU = {concours: ['#ccd0fb', 'coupe'], emplois: ['#ffb999', 'sac'], formations: ['#a5e0cb', 'livre'], ecoles: ['#a9d3f7', 'palais'], filieres: ['#ffc8ae', 'toque'], agriculture: ['#a5e0cb', 'feuille'], agenda: ['#ccd0fb', 'calendrier'], actualites: ['#f9b9c8', 'journal']};
/* Icône du bloc quand l'organisme n'a pas de logo */
const TRAITS = {
  calendrier: '<path d="M4 6h16v14H4zM4 10.500h16M8.500 3.500V8M15.500 3.500V8"/>',
  journal: '<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2h-1M7 8.500h7M7 12h7M7 15.500h4"/>',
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
const compteur = (p, en) => `<script>(function(){${PROVENANCE};try{var src=syxDe(),ad=new URL(location.href);if(ad.searchParams.has('de')){ad.searchParams.delete('de');history.replaceState(null,'',ad.pathname+ad.search+ad.hash)}

if((location.protocol!=='https:'&&location.hostname!=='localhost')||navigator.doNotTrack==='1'||localStorage.getItem('syx-no-stats')==='1')return;
var j=new Date().toISOString().slice(0,10),c=(localStorage.getItem('syx-code-jour')||'').split(' '),v=c[0]===j&&c[1],g=['pointerdown','pointermove','touchstart','wheel','keydown','click'];
if(!v){v=[].map.call(crypto.getRandomValues(new Uint8Array(16)),function(x){return x.toString(16).padStart(2,'0')}).join('');localStorage.setItem('syx-code-jour',j+' '+v)}
var envoi=function(o){o.l='${en ? 'en' : 'fr'}';o.v=v;o.w=navigator.webdriver?1:0;fetch('/api/stats',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(o),keepalive:true}).catch(function(){})};
var geste=function(e){if(!e.isTrusted)return;g.forEach(function(t){removeEventListener(t,geste,true)});envoi({t:'humain',h:1})};
g.forEach(function(t){addEventListener(t,geste,{capture:true,passive:true})});
envoi({t:'vue',p:'${p}',h:0,s:src||undefined})}catch(e){}})()</script>`;

async function image(env, origin, cle) {
  try { // image de partage remplacée depuis l'espace fondateur
    const hit = liste(await lire(env, origin, 'images')).find(x => x && x.cle === cle);
    if (hit && /^img\/uploads\/[\w.-]+$/.test(hit.grand)) return SITE + '/' + hit.grand;
  } catch (e) {}
  return SITE + '/img/' + cle + '.jpg';
}

function page({en, parts, rub, titre, desc, fil, corps, tete, img, suite = '', donnees = [], absente, reseaux = [], choix}) {
  const ici = chemin(en, ...parts) + suite, fr = SITE + chemin(false, ...parts) + suite, ang = SITE + chemin(true, ...parts) + suite, T = a => a[+en];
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
<style>${CSS}${tete && BANDEAU[rub] ? `.ba{--m:${MOTIF}}` : ''}</style>${ld.map(o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('')}</head><body>
<header><div class="w"><a class="brand" href="/${en ? '?lang=en' : ''}">${LOGO}<span>SYX Africa</span></a><a class="lg" href="${esc(chemin(!en, ...parts) + (choix === undefined ? suite : choix))}" hreflang="${en ? 'fr' : 'en'}" lang="${en ? 'fr' : 'en'}">${en ? 'Français' : 'English'}</a></div></header>
<nav class="m" aria-label="${en ? 'Sections' : 'Rubriques'}"><div class="w">${Object.keys(RUB).map(k => `<a href="${chemin(en, k)}"${k === rub ? ' aria-current="page"' : ''}>${esc(T(RUB[k].nom))}</a>`).join('')}</div></nav>
${tete && BANDEAU[rub] ? `<div class="ba" style="--b:${BANDEAU[rub][0]}"><div class="w"><div>${ariane}${tete}</div>${icone(BANDEAU[rub][1])}</div></div>` : ''}<main class="w"${BANDEAU[rub] ? ` style="--b:${BANDEAU[rub][0]}"` : ''}>${!tete ? ariane : BANDEAU[rub] ? '' : `<div class="tt">${ariane}${tete}</div>`}
${corps}</main>
<footer><div class="w"><p>${en ? 'SYX Africa lists scholarships, schools, jobs and courses for young Africans. All the information is free.' : 'SYX Africa réunit bourses, écoles, emplois et formations pour les jeunes d’Afrique. Toutes les informations sont gratuites.'}</p><p><a href="${app(en, 'alertes')}">${en ? 'Get alerts' : 'Recevoir les alertes'}</a> · <a href="${chemin(en, APROPOS)}">${en ? 'About' : 'À propos'}</a> · <a href="${chemin(en, PLAN)}">${en ? 'Site map' : 'Plan du site'}</a> · <a href="${app(en, 'contact')}">Contact</a></p>${reseaux.length ? `<p>${en ? 'Follow us:' : 'Suivez-nous :'} ${reseaux.map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${n}</a>`).join(' · ')}</p>` : ''}</div></footer>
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
const logoDe = (x, eager) => { const u = '/' + String(x.logo || '').replace(/^\//, ''); return /^\/img\/[\w./-]+$/.test(u) ? `<img class="lo" src="${u}" alt="" width="64" height="64"${eager ? '' : ' loading="lazy"'}>` : ''; }; // « img/… » ou « /img/… » : les deux existent dans data/
const ligne = ({titre, url, sous, texte, ext, id, q, logo, en}) => `<li${id ? ` id="${id}"` : ''}>${logo || ''}<h3>${url ? `<a href="${esc(url)}"${ext ? ' target="_blank" rel="noopener"' : ''}>${esc(titre)}</a>` : esc(titre)}</h3>${sous ? `<p class="mu">${esc(sous)}</p>` : ''}${texte ? `<p>${esc(texte)}</p>` : ''}${q ? pied(q, en) : ''}</li>`;
/* Bouton WhatsApp : le nom et l'adresse à partager */
const WA = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.1 5.1 0 0 0 1.1 2.7 11.6 11.6 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg>';
const whatsapp = (titre, u, en) => `<a class="wa" href="${esc('https://wa.me/?text=' + encodeURIComponent(titre + '\n' + u + (u.includes('?') ? '&' : '?') + 'de=whatsapp'))}" target="_blank" rel="noopener">${WA}${en ? 'Send on WhatsApp' : 'Envoyer sur WhatsApp'}</a>`;
const sortie = (u, t, c) => `<a${c ? ` class="${c}"` : ''} href="${esc(u)}" target="_blank" rel="noopener">${esc(t)} ↗</a>`;
/* Carte blanche, sur le modèle des rubriques du site : logo, icône ou jour à gauche, texte et précisions au milieu, date à droite, boutons en bas.
   `q` comme dans pied() ; `tags` : [texte, couleur] ; `plus` et `boutons` : HTML déjà prêt. */
const carte = ({titre, url, sous, texte, ext, id, q, logo, icone: ic, jour, liens, tags, plus, boutons, part, en}) => { const cible = `href="${esc(url)}"${ext ? ' target="_blank" rel="noopener"' : ''}`;
  return `<li${id ? ` id="${id}"` : ''}>${jour ? `<div class="jo"><time datetime="${jour}"><b>${+jour.slice(8)}</b>${esc(new Date(jour + 'T12:00:00Z').toLocaleDateString(en ? 'en-GB' : 'fr-FR', {month: 'short', year: 'numeric', timeZone: 'UTC'}))}</time></div>` : logo || (ic ? icone(ic) : '')}<div class="co"><h3>${url ? `<a ${cible}>${esc(titre)}</a>` : esc(titre)}</h3>${sous ? `<p class="mu">${sous.html || esc(sous)}</p>` : ''}${texte ? `<p>${esc(insec(texte))}</p>` : ''}${etiquettes(tags || [])}${plus || ''}</div>${q ? `<div class="cd">${esc(q.d ? q.avant.replace(/ ?:$/, '') : '')}<b>${esc(q.d ? fmt(q.d, en) : q.t)}</b>${q.l ? `<span${q.c ? ` class="${q.c}"` : ''}>${esc(q.l)}</span>` : ''}</div>` : ''}<div class="pi">${url ? `<a class="bt" ${cible}>${esc(liens)}${ext ? ' ↗' : ''}</a>` : ''}${boutons || ''}${whatsapp(titre, part || url || SITE, en)}</div></li>`; };
/* Date limite d'une offre */
const echeance = (x, en) => iso(x.date_limite) ? {d: iso(x.date_limite), avant: en ? 'Deadline:' : 'Date limite :', ...(([l, c]) => ({l, c}))(reste(iso(x.date_limite), en))} : {t: x.en_continu ? (en ? 'Open all year' : 'Toute l’année') : (en ? 'No date given' : 'Date non précisée')};
const faits = l => `<dl>${l.filter(([, v]) => v).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(insec(v))}</dd>`).join('')}</dl>`;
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

/* Coupe à la fin d'une phrase quand c'est possible */
const phrases = (s, n) => { const c = cut(s, n); if (!c.endsWith('…')) return c; const i = Math.max(c.lastIndexOf('. '), c.lastIndexOf('! ')); return i > n / 3 ? c.slice(0, i + 1) : c; };
/* Bloc détaillé de la page Bourses */
const detail = (o, en) => { const x = o.x, vif = o.e.k === 'ouvert' || o.e.k === 'avenir', dl = iso(x.date_limite), per = champ(x, 'periode', en), url = esc(chemin(en, 'bourses', o.slug));
  return `<li><div class="te">${logoDe(x) || icone('toque')}<div><h3><a href="${url}">${esc(nomDe(x, en))}</a></h3><p class="mu">${esc(champ(x, 'destination', en))}</p></div></div><p>${esc(insec(phrases(champ(x, 'texte', en), 320)))}</p>${faits([[en ? 'Level' : 'Niveau', (x.niveaux || []).map(n => (NIVEAUX[n] || [n, n])[+en]).join(', ')], [en ? 'Funding' : 'Financement', (FINANCEMENT[x.financement || 'c'] || FINANCEMENT.v)[+en]], [en ? 'For whom' : 'Pour qui', champ(x, 'public', en)]])}
<div class="pi">${vif && dl ? pied({d: dl, avant: en ? 'Deadline' : 'Date limite', vu: 1, l: o.e.l, c: o.e.c}, en) : vif ? `<p class="da"><span class="${o.e.c}">${esc(o.e.l)}</span>${esc(cut(per, 70))}</p>` : `<p class="da"><span>${en ? 'Usual period' : 'Période habituelle'}</span>${esc(cut(per, 70) || (en ? 'To be announced' : 'À annoncer'))}</p>`}<a class="bt" href="${url}" aria-label="${esc((en ? 'See details: ' : 'Voir la fiche : ') + nomDe(x, en))}">${en ? 'See details' : 'Voir la fiche'}</a></div></li>`; };
/* Les lignes de la fiche détaillée d'un concours */
const LIGNES_CONCOURS = (x, en) => [['membres', 'Pays concernés', 'Countries covered'], ['cond', 'Qui peut se présenter', 'Who can apply'], ['dates', 'Calendrier', 'Calendar'], ['places', 'Places', 'Places'], ['epr', 'Déroulement des épreuves', 'How the exams work'], ['dos', 'Dossier', 'Documents'], ['frais', 'Frais', 'Fees'], ['prep', 'Comment se préparer', 'How to prepare'], ['apres', 'Et après', 'Careers'], ['savoir', 'À savoir', 'Good to know']]
    .filter(([k]) => Array.isArray(x.fiche[k])).map(([k, a, b]) => [en ? b : a, String(x.fiche[k][+en] || x.fiche[k][0] || '')]);
const concoursCarte = (o, en) => { const x = o.x, vif = o.e.k === 'ouvert' || o.e.k === 'avenir', dl = iso(x.date_limite), d = vif && (dl || iso(x.date_epreuves)), ps = pays(x.pays, en), per = champ(x, 'periode', en);
  return carte({en, titre: nomDe(x, en), url: chemin(en, 'concours', o.slug), liens: en ? 'See details' : 'Voir la fiche', icone: ICONE_CONCOURS[x.type] || 'coupe',
    sous: [(TYPES_CONCOURS[x.type] || TYPES_CONCOURS.prix)[+en], court(ps, en)].filter(Boolean).join(' · '), texte: champ(x, 'texte', en), plus: x.fiche ? `<details><summary>${en ? 'Requirements, exams and documents' : 'Conditions, épreuves et dossier'}</summary>${faits(LIGNES_CONCOURS(x, en))}</details>` : '',
    part: SITE + chemin(en, 'concours', o.slug), boutons: lien(x.lien) ? sortie(lien(x.lien), PRESSE.test(x.lien) ? (en ? 'Source page' : 'Page source') : en ? 'Official website' : 'Site officiel') : '',
    q: d ? {d, avant: dl ? (en ? 'Deadline' : 'Date limite') : (en ? 'Exams' : 'Épreuves'), l: o.e.l, c: o.e.c} : {t: o.e.l || (en ? 'No date yet' : 'Pas encore de date'), l: cut(per, 80)}}); };

/* ---------- pages courtes ----------
   Une rubrique donne des groupes [titre, court titre, lignes] ; on n'en montre que `n` lignes à la fois (?page=2), avec « Suivant ». Les onglets mènent
   à la page où chaque groupe commence : un groupe commence toujours en haut d'une page. */
const PAR_PAGE = 8;
function decouper(rub, groupes) {
  const n = PAR_PAGE, pages = [], onglets = [];
  for (const [h, court, l] of groupes) { if (!l.length) continue; onglets.push({h, court, n: l.length, page: pages.length + 1}); for (let i = 0; i < l.length; i += n) pages.push({g: onglets.length - 1, l: l.slice(i, i + n)}); }
  return {pages, onglets};
}
const pagination = (p, n, u, en) => n > 1 ? `<nav class="pg" aria-label="Pages">${p > 1 ? `<a class="bt g" rel="prev" href="${u(p - 1)}#liste">← ${en ? 'Previous' : 'Précédent'}</a>` : ''}<span>Page ${p} ${en ? 'of' : 'sur'} ${n}</span>${p < n ? `<a class="bt" rel="next" href="${u(p + 1)}#liste">${en ? 'Next' : 'Suivant'} →</a>` : ''}</nav>` : '';
const suiteDe = p => p > 1 ? '?page=' + p : '';
function pageCourte(rub, {pages, onglets}, p, en) {
  const P = pages[p - 1], o = onglets[P.g], u = k => esc(chemin(en, rub) + suiteDe(k));
  return `${onglets.length > 1 ? `<ul class="on" id="liste">${onglets.map((t, i) => `<li><a href="${u(t.page)}#liste"${i === P.g ? ' aria-current="true"' : ''}>${esc(t.court)} (${t.n})</a></li>`).join('')}</ul>` : ''}<h2 class="gr"${onglets.length > 1 ? '' : ' id="liste"'}>${esc(o.h)} (${o.n})</h2><ul class="${rub === 'bourses' ? 'li de' : 'ca'}">${P.l.map(f => f()).join('')}</ul>
${pagination(p, pages.length, k => u(k), en)}
${rub === 'emplois' || rub === 'actualites' ? SCRIPT_ANCRE(pages.length) : ''}`;
}
/* Un lien partagé (/emplois#comptable-…, voir lienFiche dans espace/partage.js) peut viser une ligne d'une autre page : on la cherche, puis on y va. */
const SCRIPT_ANCRE = n => `<script>(async function(){var h=location.hash.slice(1);if(!h||document.getElementById(h))return;for(var i=1;i<=${n};i++){try{var u=location.pathname+(i>1?'?page='+i:''),t=await(await fetch(u)).text();if(t.indexOf(' id="'+h+'"')>0){location.replace(u+'#'+h);return}}catch(e){return}}})()</script>`;

/* ---------- page Écoles ----------
   Même présentation que la rubrique du site : un pays à la fois, les filtres à gauche, des fiches détaillées à droite, six par page.
   Tout est dans l'adresse (?pays=CM&domaine=sante&page=2) : la page marche sans JavaScript, et Google lit chaque pays. */
/* Ville principale d'une fiche. « Tous pays », « En ligne » ou un nom de pays ne sont pas des villes. */
const villeDe = v => { const n = String(v || '').split(/[,(/]| et /)[0].trim(); return !n || /^(tous|tout|toutes?|plusieurs|en ligne|formation|à préciser)( |$)/i.test(n) || Object.entries(PAYS).some(([c, p]) => c !== 'DJ' && p[0] === n) ? [] : [n]; };
const PAYS_ECOLES = 'TD'; // pays affiché à l'arrivée, comme sur le site
const CLES_ECOLES = ['pays', 'ville', 'domaine', 'type', 'admission'];
const mots = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const EXEMPLES_METIERS = {inge: ['ingénieur, technicien, chef de projet, responsable de maintenance', 'engineer, technician, project manager, maintenance manager'], sante: ['médecin, pharmacien, infirmier, sage-femme ou technicien de santé, selon la formation', 'doctor, pharmacist, nurse, midwife or health technician, depending on the programme'], eco: ['comptable, gestionnaire, auditeur, analyste, chargé de clientèle', 'accountant, manager, auditor, analyst, account manager'], ens: ['enseignant, formateur, conseiller d’orientation, encadreur', 'teacher, trainer, guidance counsellor, instructor'], agri: ['agronome, technicien agricole, conseiller rural, gestionnaire de l’environnement', 'agronomist, farming technician, rural adviser, environmental manager'], droit: ['juriste, avocat, magistrat, greffier, cadre de l’administration', 'legal officer, lawyer, magistrate, court clerk, civil servant'], num: ['développeur, administrateur réseaux, analyste de données, technicien informatique', 'developer, network administrator, data analyst, IT technician'], lettres: ['traducteur, journaliste, chargé de communication, métiers de la culture', 'translator, journalist, communications officer, culture professions']};
const FIABILITE = {v: ['Vérifié 2026-2027', 'Checked 2026-27', 'ok'], s: ['Source secondaire', 'Secondary source', ''], a: ['À vérifier', 'To be checked', 'vx']};
/* « Non publié », « à vérifier » : on n'affiche pas la ligne (même règle que nonPub dans index.html) */
const nonPub = v => !v || /^\s*(non publiée?s?|à vérifier|à confirmer|not published|to be checked|to be confirmed)[^.]{0,70}\.?\s*$/i.test(v);
const SITES_MINISTERES = /(^|\.)(minesup\.gov\.cm|enseignementsuptchad\.net|mindef\.gov\.cm|mesrsfp\.gouv\.td|dg-enseignementsup\.ml)$/, SITES_RELAIS = /(^|\.)(alwihdainfo\.com|flashtchad\.com|lesdepechesdutchad\.com|hamama-media\.com|tchadinfos\.com|enseignementsuptchad\.net|unirank\.org|infospratiques\.cm|seneweb\.com|are\.mr|gabonreview\.com|gabonmediatime\.com)$/;
const hote = u => { try { return new URL(u).hostname; } catch (e) { return ''; } };
const drapeau = c => PAYS[c] && c !== 'XX' ? `<img class="dr" src="/img/drapeaux/${c.toLowerCase()}.svg" alt="" width="22" height="16" loading="lazy">` : '';
const regionEn = v => v.replace(/Région (?:du |de la |de l'|des )([^(]+) \(chef-lieu ([^)]+)\)/g, '$1 region (main town $2)');
const partEcole = (nom, c, en) => SITE + chemin(en, 'ecoles') + '?pays=' + c + '&q=' + encodeURIComponent(nom);

/* Fiche détaillée : mêmes lignes que ecRow et ficheHtml dans index.html. `ok` écarte les liens mis de côté dans data/masques.json. */
function carteEcole(x, c, ok, en) {
  const L = (a, b) => en ? b : a, nom = nomDe(x, en), v = k => champ(x, k, en), sur = u => lien(u) && ok(u) ? u : '';
  const autres = (x.liens || []).map(l => [champ(l, 'texte', en), sur(l.lien)]).filter(l => l[1]), adm = sur(x.lien_admission), site = sur(x.lien) || (autres[0] || [])[1] || '', u = adm || site, h = hote(u);
  const doms = x.domaines || [], ann = +x.annee_dates || +String(x.date_repere || '').slice(0, 4) || 0, t = auj(), vieux = ann && (ann < +t.slice(0, 4) || (iso(x.date_repere) && iso(x.date_repere) < t));
  const suivant = Math.max(ann + 1, +t.slice(0, 4) + (+t.slice(5, 7) >= 10 ? 1 : 0)), avis = vieux ? L(`Dates ${ann} données à titre indicatif, communiqué ${suivant} en attente`, `${ann} dates given as a guide only, ${suivant} notice not yet published`) : '';
  const metiers = v('debouches') || (doms.length === 1 && EXEMPLES_METIERS[doms[0]] && !/universit(é|és|y|ies)(?![a-zà-ÿ])|établissements|écoles (et|nationales|normales|de santé)|préparatoire|centre|beaux-arts/i.test(x.nom_fr) ? L('Exemples dans ce domaine : ', 'Examples in this field: ') + EXEMPLES_METIERS[doms[0]][+en] + '.' : '');
  const utiles = l => l.filter(r => !nonPub(r[1])), cal = v('calendrier');
  const lignes = utiles([[L('Statut', 'Status'), x.statut], [L('Tutelle', 'Supervising body'), x.tutelle], [L('Filières et diplômes', 'Programmes and degrees'), x.presentation_fr ? v('texte') : ''], [L('Calendrier', 'Calendar'), nonPub(cal) ? '' : (avis ? avis + '. ' : '') + cal], [L('Pièces du dossier', 'Documents'), v('pieces')], [L('Frais', 'Fees'), v('frais')], [L('Places', 'Places'), v('places')], [L('Vie étudiante', 'Student life'), v('vie')], [L('Contact', 'Contact'), v('contact')], [L('À savoir', 'Good to know'), v('a_savoir')]]);
  const manque = [['calendrier', L('calendrier', 'calendar')], ['pieces', L('pièces', 'documents')], ['frais', L('frais', 'fees')], ['places', 'places']].filter(([k]) => v(k) && nonPub(v(k))).map(r => r[1]);
  const liens = [[L('Communiqué officiel', 'Official notice'), sur(x.lien_communique)], [L('Page officielle des admissions', 'Official admissions page'), adm], [PRESSE.test(site) ? L('Page source', 'Source page') : L('Site officiel', 'Official website'), site], ...autres].filter((l, i, a) => l[1] && a.findIndex(m => m[1] === l[1]) === i);
  const sources = (x.sources || []).map(o => [champ(o, 'texte', en) || o.lien, sur(o.lien)]).filter(o => o[1]);
  const fo = (Array.isArray(x.formations) ? x.formations : []).map(f => `<h4>${esc(f.n[+en])}</h4>${faits(f.r.map(r => [r[+en], r[+en + 2]]))}`).join('');
  const fiche = fo + (lignes.length ? faits(lignes) : '') + (manque.length ? `<p class="mu">${L('Pas encore publié, à demander à l’école : ', 'Not published yet, ask the school: ')}${manque.join(', ')}.</p>` : '') + (liens.length ? `<p>${liens.map(([n, a]) => sortie(a, n)).join(' · ')}</p>` : '') + (sources.length ? `<p class="mu"><b>Sources</b> ${sources.map(([n, a]) => `<a href="${esc(a)}" target="_blank" rel="noopener">${esc(n)}</a>`).join(' · ')}</p>` : '');
  const f = FIABILITE[x.fiabilite], tete = utiles([[L('Pour y entrer', 'Getting in'), v('acces')], [L('Conditions', 'Requirements'), v('conditions')], [L('Métiers', 'Careers'), metiers]]);
  return carte({en, titre: nom, url: u, ext: 1, liens: SITES_RELAIS.test(h) ? L('Voir la page source', 'See the source page') : SITES_MINISTERES.test(h) ? L('Page du ministère', 'Ministry page') : adm ? L('Voir les admissions', 'See admissions') : L('Voir le site', 'Visit website'),
    logo: logoDe(x) || icone('palais'), sous: {html: drapeau(c) + esc(champ(x, 'lieu', en))}, texte: v('presentation') || v('texte'),
    tags: [[(TYPES_ECOLES[x.type] || TYPES_ECOLES.intl)[+en]], ...(x.admission || []).map(a => ADMISSIONS[a] && [ADMISSIONS[a][+en]]), f && [f[+en], f[2]], [avis, 'vx']],
    plus: (tete.length ? faits(tete) : '') + (fiche ? `<details><summary>${L('Voir la fiche complète', 'See the full profile')}</summary>${fiche}</details>` : ''), part: partEcole(nom, c, en)});
}
/* Version courte : écoles privées des listes officielles (data/ecoles-liste.json), dont on ne connaît que le nom et la ville. */
function carteCourte(x, c, P, en, seul) {
  const ville = x[2] ? (en ? regionEn(x[2]) : x[2]) : '', nom = x[0] + (x[1] && x[1] !== x[0] ? ' (' + x[1] + ')' : ''), src = lien(P.u);
  return carte({en, titre: nom, sous: {html: drapeau(c) + esc([ville, PAYS[c][+en]].filter(Boolean).join(', '))}, texte: P.t[+en], tags: (x[4] || []).map(k => DOMAINES_ECOLES[k] && [DOMAINES_ECOLES[k][+en]]), plus: src && !seul ? `<p class="mu"><b>Source</b> <a href="${esc(src)}" target="_blank" rel="noopener">${esc(P.titre[+en])}</a></p>` : '',
    boutons: sortie('https://www.google.com/search?q=' + encodeURIComponent([x[0], /^Région/.test(x[2] || '') ? '' : x[2], PAYS[c][0]].filter(Boolean).join(' ')), en ? 'Find its website' : 'Chercher son site'), part: partEcole(x[0], c, en)});
}
/* Toutes les écoles, avec ce qui sert aux filtres */
function annuaire(d) {
  const M = liste(d[2] || []).filter(m => m && m.lien), ok = u => !M.some(m => m.prefixe ? u.startsWith(m.lien) : u === m.lien);
  const l = liste(d[0]).map(x => { const c = PAYS[x.pays] ? x.pays : 'XX', t = [x.nom_fr, x.nom_en, x.lieu_fr, x.ville, x.texte_fr, ...PAYS[c]].join(' ');
    return {c, q: ' ' + mots(t) + ' ' + mots(t.replace(/['’]/g, '')), pays: [c], ville: villeDe(x.ville), domaine: x.domaines || [], type: [x.type || 'intl'], admission: x.admission || [], html: en => carteEcole(x, c, ok, en)}; });
  for (const [c, P] of Object.entries(d[1] || {})) if (PAYS[c] && P && P.liste) for (const x of P.liste) { const t = [x[0], x[1], x[2], ...PAYS[c]].join(' ');
    l.push({c, mini: P, q: ' ' + mots(t) + ' ' + mots(t.replace(/['’]/g, '')), pays: [c], ville: [...new Set(String(x[2] || '').split(', ').flatMap(villeDe))], domaine: x[4] || [], type: ['prive'], admission: ['dossier'], html: (en, seul) => carteCourte(x, c, P, en, seul)}); }
  return l;
}
const paysEcoles = async (env, origin) => { const [a, b] = await Promise.all([lire(env, origin, 'ecoles'), lire(env, origin, 'ecoles-liste')]); return [...new Set(annuaire([a, b]).map(e => e.c))]; };

/* Donne {corps, titre, suite (adresse pour Google), choix (adresse avec tous les filtres)}, ou null si la page n'existe pas. */
function pageEcoles(d, en, S, brut) {
  const L = (a, b) => en ? b : a, T = annuaire(d), k = +en, c = {}, q = (S.get('q') || '').trim().slice(0, 80);
  for (const n of CLES_ECOLES) c[n] = (S.get(n) || '').slice(0, 80);
  const autre = q || CLES_ECOLES.some(n => n !== 'pays' && c[n]);
  if (!T.some(e => e.c === c.pays)) c.pays = c.pays === 'tous' || autre ? 'tous' : PAYS_ECOLES;
  const m = mots(q).split(' ').filter(Boolean), libre = n => !c[n] || (n === 'pays' && c.pays === 'tous');
  const trouve = [], compte = Object.fromEntries(CLES_ECOLES.map(n => [n, new Map()])); let muets = 0;
  for (const e of T) {
    if (!m.every(w => e.q.includes(w))) continue;
    const rate = CLES_ECOLES.filter(n => !libre(n) && !e[n].includes(c[n]));
    if (!rate.length) trouve.push(e);
    if (rate.length === 1 && rate[0] === 'domaine' && !e.domaine.length) muets++;
    for (const n of CLES_ECOLES) if (!rate.length || (rate.length === 1 && rate[0] === n)) for (const v of e[n]) compte[n].set(v, (compte[n].get(v) || 0) + 1);
  }
  const nb = n => n.toLocaleString(en ? 'en-GB' : 'fr-FR');
  // Six fiches détaillées par page, puis les listes officielles, vingt par page.
  const G = [[trouve.filter(e => !e.mini), 6], [trouve.filter(e => e.mini), 20]], pages = [];
  G.forEach(([l, n], g) => { for (let i = 0; i < l.length; i += n) pages.push({g, l: l.slice(i, i + n), i}); });
  if (!brut || brut > Math.max(1, pages.length)) return null;
  const adr = (o, p) => { const u = new URLSearchParams(); if (q) u.set('q', q); for (const [n, v] of Object.entries({...c, ...o})) if (v) u.set(n, v); if (p > 1) u.set('page', p); if (u.get('pays') === PAYS_ECOLES && !q && !c.ville && !c.domaine && !c.type && !c.admission) u.delete('pays'); const s = u.toString(); return s ? '?' + s : ''; };
  const lienDe = (o, p) => esc(chemin(en, 'ecoles') + adr(o, p));
  // Les pays, du plus documenté au moins documenté, comme sur le site
  const parPays = new Map(); for (const e of T) { const o = parPays.get(e.c) || {n: 0, f: 0}; o.n++; if (!e.mini) o.f++; parPays.set(e.c, o); }
  const ordre = [...parPays].sort((a, b) => (a[0] === 'XX') - (b[0] === 'XX') || b[1].f - a[1].f || PAYS[a[0]][k].localeCompare(PAYS[b[0]][k], en ? 'en' : 'fr'));
  const onglet = (x, nom, n) => `<li><a href="${esc(chemin(en, 'ecoles') + (x === PAYS_ECOLES ? '' : '?pays=' + x))}"${c.pays === x ? ' aria-current="true"' : ''}>${x === 'tous' ? '' : drapeau(x)}${esc(nom)}<small>${nb(n)}</small></a></li>`;
  const choix = (n, titre, tout, l) => `<label>${titre}<select name="${n}"><option value="${n === 'pays' ? 'tous' : ''}">${tout}</option>${l.filter(([v]) => compte[n].has(v) || c[n] === v).map(([v, t]) => `<option value="${esc(v)}"${c[n] === v ? ' selected' : ''}>${esc(t)} (${nb(compte[n].get(v) || 0)})</option>`).join('')}</select></label>`;
  const de = o => Object.entries(o).map(([v, t]) => [v, t[k]]), villes = [...compte.ville.keys()]; if (c.ville && !villes.includes(c.ville)) villes.push(c.ville); villes.sort((a, b) => a.localeCompare(b, 'fr'));
  const P = pages[brut - 1], nomPays = c.pays === 'tous' ? L('Toute l’Afrique', 'All of Africa') : PAYS[c.pays][k], n1 = G[0][0].length, n2 = G[1][0].length;
  const un = c.pays !== 'tous' && (d[1] || {})[c.pays]; // une seule liste officielle : sa source est écrite une fois, au-dessus
  const debut = Math.ceil(n1 / 6) + 1, groupes = n1 && n2 ? `<ul class="on"><li><a href="${lienDe({}, 1)}#liste"${P.g ? '' : ' aria-current="true"'}>${L('Fiches détaillées', 'Detailed profiles')} (${nb(n1)})</a></li><li><a href="${lienDe({}, debut)}#liste"${P.g ? ' aria-current="true"' : ''}>${L('Listes officielles du privé', 'Official private lists')} (${nb(n2)})</a></li></ul>` : '';
  const corps = `<ul class="py" aria-label="${L('Pays', 'Countries')}">${ordre.map(([x, o]) => onglet(x, PAYS[x][k], o.n)).join('')}${onglet('tous', L('Tous', 'All'), T.length)}</ul>
<div class="ec"><form class="fz" id="filtres" role="search" action="${chemin(en, 'ecoles')}"><details${autre ? ' open' : ''}><summary>${L('Chercher et filtrer', 'Search and filter')}</summary><label>${L('Rechercher', 'Search')}<input type="search" name="q" value="${esc(q)}" placeholder="${L('Nom, ville, filière…', 'Name, city, field…')}"></label>
${choix('pays', L('Pays', 'Country'), L('Tous les pays', 'All countries'), ordre.map(([x]) => [x, PAYS[x][k]]).sort((a, b) => a[1].localeCompare(b[1], en ? 'en' : 'fr')))}${choix('type', L('Type d’établissement', 'Type of school'), L('Tous les types', 'All types'), de(TYPES_ECOLES))}${choix('domaine', L('Domaine', 'Field'), L('Tous les domaines', 'All fields'), de(DOMAINES_ECOLES))}${choix('admission', L('Voie d’admission', 'Admission'), L('Toutes les voies', 'All routes'), de(ADMISSIONS))}${choix('ville', L('Ville ou région', 'City or region'), L('Toutes les villes', 'All cities'), villes.map(v => [v, en ? v.replace(/^Région (?:du |de la |de l'|des )(.+)$/, '$1 region') : v]))}
<button class="bt">${L('Voir les écoles', 'Show schools')}</button>${autre ? `<p><a href="${lienDeSans(c.pays, en)}">${L('Effacer les filtres', 'Clear filters')}</a></p>` : ''}</details></form>
<div><h2 class="gr" id="liste">${esc(nomPays)} : ${nb(trouve.length)} ${en ? (trouve.length === 1 ? 'school' : 'schools') : trouve.length > 1 ? 'établissements' : 'établissement'}</h2>${groupes}
${P && P.g && un ? `<p class="mu" style="margin:0 0 14px"><b>Source</b> <a href="${esc(lien(un.u))}" target="_blank" rel="noopener">${esc(un.titre[k])}</a></p>` : ''}${P ? `<ul class="ca${P.g ? ' mi' : ''}">${P.l.map(e => e.html(en, !!un)).join('')}</ul>` : `<p>${L('Aucun établissement ne correspond à ces filtres.', 'No school matches these filters.')}</p>`}
${muets ? `<p class="mu">${L(nb(muets) + (muets > 1 ? ' autres établissements correspondent, mais leur domaine n’est pas précisé.' : ' autre établissement correspond, mais son domaine n’est pas précisé.'), nb(muets) + (muets > 1 ? ' other schools match but do not state their field.' : ' other school matches but does not state its field.'))}</p>` : ''}${pagination(brut, pages.length, p => lienDe({}, p), en)}</div></div>${SCRIPT_ECOLES}`;
  const base = c.pays === PAYS_ECOLES ? '' : 'pays=' + c.pays, suite = [base, !autre && brut > 1 ? 'page=' + brut : ''].filter(Boolean).join('&');
  return {corps: en ? corps.replace(' : ', ': ') : corps, titre: S.has('pays') && c.pays !== 'tous' ? nomPays + L(' : écoles et universités', ': schools and universities') : '', num: brut > 1 ? ` · Page ${brut}` : '', suite: suite ? '?' + suite : '', choix: adr({}, brut)};
}
const lienDeSans = (c, en) => esc(chemin(en, 'ecoles') + (c === PAYS_ECOLES ? '' : '?pays=' + c));
/* Confort seulement : un choix envoie le formulaire, les filtres vides ne vont pas dans l'adresse, et l'ancienne adresse /ecoles#CM mène au bon pays. */
const SCRIPT_ECOLES = `<script>(function(){var h=location.hash.slice(1);if(/^[A-Z]{2}$/.test(h)){location.replace(location.pathname+'?pays='+h);return}
var F=document.getElementById('filtres'),D=F.querySelector('details'),a=document.querySelector('.py [aria-current]'),l=document.querySelector('.py');if(matchMedia('(min-width:861px)').matches)D.open=true;else D.open=false;if(a)l.scrollLeft=a.offsetLeft-l.offsetLeft-60;
function va(){var u=new URLSearchParams();new FormData(F).forEach(function(v,k){v=v.trim();if(v)u.set(k,v)});location.href=F.getAttribute('action')+'?'+u+(D.open&&l.clientWidth<800?'#liste':'')}
F.addEventListener('change',function(e){if(e.target.name==='q')return;if(e.target.name==='pays')F.elements.ville.value='';va()});F.addEventListener('submit',function(e){e.preventDefault();va()})})()</script>`;

/* Une longue liste de pays devient « 8 pays » */
const court = (l, en) => l.length > 4 ? l.length + (en ? ' countries' : ' pays') : l.join(', ');
const LISTES = {
  bourses(d, en) {
    const l = trier('bourses', fiches('bourses', d[0]), en), g = (...k) => l.filter(o => k.includes(o.e.k)).map(o => () => detail(o, en));
    return [[en ? 'Open or opening soon' : 'Ouvertes ou bientôt ouvertes', en ? 'Open' : 'Ouvertes', g('ouvert', 'avenir')], [en ? 'Next call to prepare for' : 'Prochain appel à préparer', en ? 'To prepare' : 'À préparer', g('periode')], [en ? 'Closed for now' : 'Appels clos pour le moment', en ? 'Closed' : 'Closes', g('clos')]];
  },
  concours(d, en) {
    const l = trier('concours', fiches('concours', d[0]), en), g = (...k) => l.filter(o => k.includes(o.e.k)).map(o => () => concoursCarte(o, en));
    return [[en ? 'Open or opening soon' : 'Ouverts ou bientôt ouverts', en ? 'Open' : 'Ouverts', g('ouvert', 'avenir')], [en ? 'No date published yet' : 'Sans date publiée', en ? 'No date yet' : 'Sans date', g('periode')],
      [en ? 'Registration closed, exams to come' : 'Inscriptions closes, épreuves à venir', en ? 'Exams to come' : 'Épreuves à venir', g('clos')], [en ? 'Date passed: prepare for the next session' : 'Date passée : préparer la prochaine session', en ? 'Date passed' : 'Date passée', g('passe')]];
  },
  emplois(d, en) {
    const t = auj(), l = liste(d[0]).filter(x => !iso(x.date_limite) || iso(x.date_limite) >= t).sort((a, b) => parDate(iso(a.date_limite) || '9', iso(b.date_limite) || '9'));
    const c = x => () => carte({en, id: ancre(x), titre: nomDe(x, en), url: lien(x.lien), ext: 1, liens: en ? 'See the offer' : 'Voir l’offre', icone: x.type === 'stage' || x.type === 'jeunes' ? 'toque' : 'sac', sous: [x.organisme, court(pays(x.pays, en), en)].filter(Boolean).join(' · '), texte: champ(x, 'conditions', en), tags: [[(TYPES_OFFRES[x.type] || TYPES_OFFRES.emploi)[+en]], LANGUES_OFFRES[x.langue_travail] && [LANGUES_OFFRES[x.langue_travail][+en]]], q: echeance(x, en)});
    const st = l.filter(x => x.type === 'stage' || x.type === 'jeunes'), em = l.filter(x => !st.includes(x));
    return [[en ? 'Jobs' : 'Emplois', en ? 'Jobs' : 'Emplois', em.map(c)], [en ? 'Internships and young graduates' : 'Stages et jeunes diplômés', en ? 'Internships' : 'Stages', st.map(c)],
      [en ? 'Where to look' : 'Où chercher', en ? 'Where to look' : 'Où chercher', liste(d[1]).map(x => () => carte({en, titre: nomDe(x, en), url: lien(x.lien), ext: 1, liens: en ? 'Open the site' : 'Ouvrir le site', icone: 'sac', sous: champ(x, 'categorie', en), texte: champ(x, 'texte', en)}))]];
  },
  formations(d, en) {
    const g = new Map(); for (const x of liste(d[0])) { const c = champ(x, 'categorie', en); g.set(c, [...(g.get(c) || []), x]); }
    return [...g].map(([c, l]) => [c, c, l.map(x => () => carte({en, titre: nomDe(x, en), url: lien(x.lien), ext: 1, liens: en ? 'Open the site' : 'Ouvrir le site', icone: 'livre', texte: champ(x, 'texte', en), tags: [[x.langues], [champ(x, 'niveau', en)], CERTIFICATS[x.certificat] ? [CERTIFICATS[x.certificat][+en], x.certificat === 'g' ? 'ok' : ''] : null]}))]);
  },
  filieres(d, en) {
    const E = d[1].filieres || {}, L = (a, b) => en ? b : a, ul = (t, l, o) => Array.isArray(l) && l.length ? `<div><h3>${t}</h3><${o || 'ul'}>${l.map(v => `<li>${esc(v)}</li>`).join('')}</${o || 'ul'}></div>` : '';
    return `<div class="ac2">${(d[0].filieres || []).map(f => { const x = {...f, ...(en ? E[f.id] : {})};
      return `<details id="${esc(f.id)}"><summary><h2>${esc(x.nom)}</h2><p>${esc(x.acc)}</p></summary>${faits([[L('Pour qui', 'Who it suits'), x.pour], [L('Quel bac', 'What you need'), x.bac], [L('Spécialités', 'Specialities'), (x.sous || []).map(s => s.n).filter(Boolean).join(', ')]])}
<div class="d2">${ul(L('Le parcours, étape par étape', 'The path, step by step'), x.etapes, 'ol')}${ul(L('Jusqu’où on peut aller', 'How far you can go'), x.plaf, 'ol')}${ul(L('Ce que cette filière ouvre', 'What this field opens up'), x.ouv)}${ul(L('Ses limites', 'Its limits'), x.lim)}</div>
${Array.isArray(x.sal) && x.sal.length ? `<h3>${x.une ? L('Salaires bruts par mois, en francs CFA', 'Gross monthly pay, in CFA francs') : L('Salaires nets par mois, en francs CFA', 'Net monthly pay, in CFA francs')}</h3><table><tr>${x.une ? `<th>${L('Métier', 'Job')}</th><th>${L('Salaire par mois', 'Monthly pay')}</th>` : `<th>${L('Parcours', 'Path')}</th><th>${L('Au début', 'Starting')}</th><th>${L('Après 5 à 10 ans', 'After 5-10 years')}</th>`}</tr>${x.sal.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td>${x.une ? '' : `<td>${esc(r[2])}</td>`}</tr>`).join('')}</table>${x.une ? `<p>${L('Au Cameroun, 8 personnes sur 10 gagnent dans ces fourchettes. Les grandes entreprises et les organisations internationales peuvent payer plus.', 'In Cameroon, 8 out of 10 people earn within these ranges. Large companies and international organisations may pay more.')}</p>` : ''}` : ''}
<a class="bt" href="${app(en, 'filiere-' + encodeURIComponent(f.id))}">${L('Voir la fiche et le test', 'See the profile and the test')}</a></details>`; }).join('')}</div>`;
  },
  agriculture(d, en) {
    const t = auj(), fini = x => iso(x.date_limite) && iso(x.date_limite) < t, tri = (a, b) => parDate(iso(a.date_limite) || '9', iso(b.date_limite) || '9');
    const c = x => () => carte({en, titre: nomDe(x, en), url: lien(x.lien), ext: 1, liens: en ? 'Official page' : 'Page officielle', icone: x.type === 'bourse' || x.type === 'formation' ? 'toque' : x.type === 'concours' ? 'coupe' : 'feuille', sous: [(TYPES_AGRI[x.type] || TYPES_AGRI.formation)[+en], x.organisme, court(pays(x.pays, en), en)].filter(Boolean).join(' · '), texte: champ(x, 'conditions', en), tags: (x.profils || []).map(k => PROFILS[k] && [PROFILS[k][+en]]), q: fini(x) ? {d: iso(x.date_limite), avant: en ? 'Last deadline' : 'Dernière date limite', l: en ? 'Date passed' : 'Date déjà passée'} : echeance(x, en)});
    const L = liste(d[0]);
    return [[en ? 'Opportunities to seize' : 'Opportunités à saisir', en ? 'Open' : 'À saisir', L.filter(x => !fini(x)).sort(tri).map(c)], [en ? 'Prepare for the next edition' : 'À préparer pour la prochaine édition', en ? 'To prepare' : 'À préparer', L.filter(x => fini(x) && x.recurrent).map(c)]];
  },
  agenda(d, en) {
    const t = auj(), an = +t.slice(0, 4);
    const quand = x => { if (iso(x.date)) return iso(x.date); if (!/^\d\d-\d\d$/.test(x.jour || '')) return ''; const c = an + '-' + x.jour; return c >= t ? c : (an + 1) + '-' + x.jour; };
    const l = liste(d[0]).map(x => ({x, d: quand(x)})).filter(o => o.d && (iso(o.x.date_fin) || o.d) >= t).sort((a, b) => parDate(a.d, b.d));
    return [[en ? 'Coming up' : 'À venir', '', l.map(({x, d: j}) => () => carte({en, jour: j, titre: nomDe(x, en), url: lien(x.lien), ext: 1, liens: en ? 'Official page' : 'Page officielle', sous: [iso(x.date_fin) && iso(x.date_fin) !== j ? (en ? 'Until ' : 'Jusqu’au ') + fmt(iso(x.date_fin), en) : '', x.lieu, !x.lieu || !(PAYS[x.pays] || []).some(n => x.lieu.replace(/'/g, '’').includes(n)) ? PAYS[x.pays] && PAYS[x.pays][+en] : ''].filter(Boolean).join(' · '), texte: champ(x, 'texte', en), plus: x.organisateur ? faits([[en ? 'Organiser' : 'Organisateur', x.organisateur]]) : '', boutons: lien(x.lien_inscription) && x.lien_inscription !== x.lien ? sortie(lien(x.lien_inscription), en ? 'Register' : 'S’inscrire') : ''}))]];
  },
  actualites(d, en) {
    const t = auj(); // les 50 derniers articles, et les plus anciens dont la date limite n'est pas passée
    return [[en ? 'Latest articles' : 'Derniers articles', '', liste(d[0]).slice().sort((a, b) => parDate(b.date_iso || '', a.date_iso || '')).filter((x, i) => i < 50 || iso(x.date_limite) >= t).map(x => () => carte({en, id: ancre(x), titre: champ(x, 'titre', en), url: lien(x.lien), ext: 1, liens: (en ? 'Read the source' : 'Lire la source') + (x.source ? (en ? ': ' : ' : ') + x.source : ''), sous: [champ(x, 'date', en), champ(x, 'secteur', en)].filter(Boolean).join(' · '), texte: champ(x, 'texte', en), q: iso(x.date_limite) >= t ? echeance(x, en) : null}))]];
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
  if (!B && x.fiche) table.push(...LIGNES_CONCOURS(x, en));
  const dates = lien(B ? x.lien_date_limite : x.lien_communique), l2 = lien(x.lien2);
  const sansSource = vivant && dl && !dates && x.date_a_verifier; // date relevée ailleurs que sur le site officiel
  const commun = p => B ? (p.x.niveaux || []).filter(n => (x.niveaux || []).includes(n)).length + ((p.x.domaines || []).some(k => k !== '*' && (x.domaines || []).includes(k)) ? 2 : 0)
    : (p.x.type === x.type ? 2 : 0) + ((p.x.pays || []).some(c => (x.pays || []).includes(c)) ? 3 : 0);
  const proches = trier(rub, toutes.filter(p => p.slug !== o.slug), en).map(p => ({p, n: commun(p)})).filter(q => q.n).sort((a, b) => b.n - a.n).slice(0, 3).map(q => resume(rub, q.p, en));
  const avis = !vivant && e.k !== 'periode' ? (en ? 'The dates shown are those of the last session. Wait for the new official notice before preparing your file.' : 'Les dates indiquées sont celles de la dernière session. Attendez le nouvel avis officiel avant de préparer votre dossier.')
    : (en ? 'Conditions and dates can change. Always read the official call before applying.' : 'Les conditions et les dates peuvent changer. Lisez toujours l’appel officiel avant de postuler.');
  // Les trois premières lignes courtes deviennent des blocs de couleur, le reste va dans le tableau.
  const pleins = table.filter(([, v]) => v), tuiles = pleins.slice(0, 3).filter(([, v]) => v.length <= 60), reste2 = pleins.filter(l => !tuiles.includes(l));
  // L'encart : la date à retenir quand il y en a une à venir, sinon l'état de l'appel et la période habituelle.
  const cle = vivant ? dl || iso(x.date_epreuves) : '', verifier = B && x.pays_a_verifier ? `<p>${en ? 'Country conditions to check' : 'Conditions de pays à vérifier'}</p>` : '', per = champ(x, 'periode', en);
  const quand = (cle ? `<p>${dl ? (en ? 'Deadline' : 'Date limite') : (en ? 'Exams' : 'Épreuves')}</p><p class="j">${esc(fmt(cle, en))}</p><p class="${e.c}">${esc(e.l)}${x.date_a_confirmer ? (en ? ' (to confirm)' : ' (à confirmer)') : ''}</p>`
    : `<p class="j" style="margin-top:0">${esc(e.l || (en ? 'No date published yet' : 'Pas encore de date publiée'))}</p>${per ? `<p>${esc(per)}</p>` : ''}`) + verifier;
  const partage = 'https://wa.me/?text=' + encodeURIComponent(nom + '\n' + SITE + chemin(en, rub, o.slug) + '?de=whatsapp');
  const titre = nom + (vivant && dl && nom.length < 45 ? (en ? ': deadline ' : ' : date limite ') + fmt(dl, en) : nom.length < 45 ? (en ? ': conditions and dates' : ' : conditions et dates') : '') + ' · SYX Africa';
  return {titre, desc: cut((vivant && dl ? limite(x, en) + '. ' : '') + texte, 158), corps: `<div class="fi"><div class="bl tx">${logoDe(x, 1)}<h1>${esc(nom)}</h1><p>${esc(texte)}</p></div>
<aside class="bl cote" aria-label="${en ? 'Deadline and links' : 'Date limite et liens'}">${quand}${off ? `<a class="bt" href="${esc(off)}" target="_blank" rel="noopener">${PRESSE.test(off) ? (en ? 'See the source page' : 'Voir la page source') : (en ? 'See the official page' : 'Voir la page officielle')} ↗</a>${PRESSE.test(off) ? `<p>${en ? 'Source: press or listings site' : 'Source : presse ou site d’annonces'}</p>` : ''}` : ''}<p class="l"><a href="${app(en, rub + '/' + o.slug)}">${en ? 'Save and track on SYX Africa' : 'Enregistrer et suivre sur SYX Africa'}</a></p><p class="l"><a href="${esc(partage)}" target="_blank" rel="noopener">${en ? 'Share on WhatsApp' : 'Partager sur WhatsApp'}</a></p></aside></div>
${tuiles.length ? `<div class="tu">${tuiles.map(([k, v]) => `<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>` : ''}
${reste2.length ? `<h2>${en ? 'Key facts' : 'L’essentiel'}</h2><div class="fa">${faits(reste2)}</div>` : ''}${voies(!B && x.fiche && x.fiche.voies, en)}
<div class="note"><p>${avis}${dates || l2 || sansSource ? ' ' + [sansSource && (en ? 'Check the date on the official page.' : 'Date à vérifier sur la page officielle.'), dates && `<a href="${esc(dates)}" target="_blank" rel="noopener">${en ? 'Source of the dates' : 'Source des dates'}</a>`, l2 && `<a href="${esc(l2)}" target="_blank" rel="noopener">${esc(champ(x, 'lien2_texte', en) || (en ? 'Useful link' : 'Lien utile'))}</a>`].filter(Boolean).join(' · ') : ''}</p></div>
${proches.length ? `<h2>${B ? (en ? 'Similar scholarships' : 'Bourses proches') : (en ? 'Similar competitions' : 'Concours proches')}</h2><ul class="li">${proches.join('')}</ul>` : ''}
<p style="margin-top:24px"><a href="${chemin(en, rub)}">${B ? (en ? 'See all scholarships' : 'Voir toutes les bourses') : (en ? 'See all competitions' : 'Voir tous les concours')}</a></p>`};
}

/* ---------- page d'une actualité : l'adresse partagée sur les réseaux (absente du plan du site) ---------- */
const actus = j => { const vus = new Set(); return liste(j).filter(x => x && x.titre_fr).map(x => ({x, slug: slugOf(x.titre_fr)})).filter(o => o.slug && !vus.has(o.slug) && vus.add(o.slug)); };
function article(o, en) {
  const x = o.x, titre = champ(x, 'titre', en), txt = champ(x, 'texte', en), src = lien(x.lien), dl = iso(x.date_limite);
  const partage = 'https://wa.me/?text=' + encodeURIComponent(titre + '\n' + SITE + chemin(en, 'actualites', o.slug) + '?de=whatsapp');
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
   Pour la changer : garder les mêmes noms de fichiers dans img/ (carré, 900 pixels, en JPEG : c'est le nom sous lequel la photo s'enregistre) et l'image de partage. */
const PORTRAIT = '/img/silas-badague-yingmon', PARTAGE_FD = '/img/silas-badague-yingmon-syx-africa.jpg';
const mosaique = en => `<div class="fd-g"><svg viewBox="0 0 400 100" aria-hidden="true"><path fill="#fff" d="M0 0h400v100H0z"/>
<path fill="#102653" d="M0 100A100 100 0 0 0 100 0v100z"/><path fill="#f0b430" d="M100 0h100v100H100z"/><path fill="#d9572b" d="M100 0a50 50 0 0 1 0 100zM150 0a50 50 0 0 1 0 100z"/>
<path fill="#cfdff8" d="M200 0h100v100H200z"/><g fill="none" stroke="#102653" stroke-width="13"><circle cx="300" cy="0" r="28"/><circle cx="300" cy="0" r="56"/><circle cx="300" cy="0" r="84"/></g>
<path fill="#2d5bb5" d="M300 0h100v100H300z"/><path fill="#f0b430" d="M350 0l50 50-50 50-50-50z"/><path fill="#2d5bb5" d="M350 29l21 21-21 21-21-21z"/></svg>
<svg viewBox="0 100 100 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="#fff" d="M0 100h100v300H0z"/>
<path fill="#2d5bb5" d="M0 100h100v100H0z"/><path fill="#cfdff8" d="M30 100h34l34 50-34 50H30l34-50z"/>
<path fill="#d9572b" d="M12 212l12-12 26 26 26-26 24 24-26 26 26 26-24 24-26-26-26 26-24-24 26-26-26-26z"/>
<path fill="#f0b430" d="M0 300h100v100H0z"/><path fill="#102653" d="M0 400a100 100 0 0 1 100-100v100z"/></svg>
<img src="${PORTRAIT}.jpg" width="900" height="900" alt="${en ? 'Portrait of Silas Badagué Yingmon, founder of SYX Africa' : 'Portrait de Silas Badagué Yingmon, fondateur de SYX Africa'}" fetchpriority="high"></div>`;
function aPropos(en) {
  const url = SITE + chemin(en, APROPOS), org = SITE + '/#organisation', moi = SITE + '/a-propos#fondateur';
  const intro = en ? 'SYX Africa is a free information platform that enables young Africans to choose their studies and find scholarships, schools, internships, jobs and courses, in French and English.'
    : 'SYX Africa est une plateforme d’information gratuite qui permet aux jeunes d’Afrique de choisir leurs études et de trouver bourses, écoles, stages, emplois et formations, en français et en anglais.';
  // Texte écrit par le fondateur : ne pas le reformuler. « @@ » est remplacé par l'adresse de contact.
  const t = en ? {intro: "I founded SYX Africa to enable young Africans to find their direction, build their skills and find the opportunities that suit them.", h: ["Where the idea came from", "Our mission", "What comes next"], idee: ["SYX Africa starts from a simple observation. After the baccalauréat, many students choose their path without the information they need.", "I saw it around me. Some had just passed the baccalauréat and did not know what to do next, and others, already at university, wondered why they were there. Yet they had talent. What they lacked was guidance, and someone who would allow them to understand what they could do with it.", "This observation has driven me for several years, and it is still true today. The difficulty continues during their studies. Schools, internships and job offers exist, but they remain little known or poorly explained. Some therefore miss an opportunity, or make choices that reflect neither their ambition nor their talent."], mission: ["That is why SYX Africa brings together in one place guidance, schools, scholarships, entrance exams, courses, internships, jobs and entrepreneurship, then explains them simply. Access to information is free, in French and English.", "We do not claim to have all the answers, and we do not choose for anyone. We simply want every young person to be able to decide while better informed."], suite: ["SYX Africa began with guidance, but the project already goes further. Companies and organisations can create an account here too, because enabling young people to move forward also means bringing them closer to those who recruit, train and fund.", "What you see today is only a beginning. As for what comes next, we prefer to build it before announcing it.", "If you have a question, an idea or a mistake to report, write to our team at @@."]}
    : {intro: "J’ai fondé SYX Africa pour permettre aux jeunes d’Afrique de s’orienter, de se former et de trouver les opportunités qui leur correspondent.", h: ["D’où vient l’idée", "Notre mission", "Et la suite"], idee: ["SYX Africa part d’un constat simple. Après le bac, beaucoup d’élèves choisissent leur voie sans avoir les informations nécessaires.", "Je l’ai vu autour de moi. Certains bacheliers ne savaient pas quoi faire ensuite, et d’autres, déjà à l’université, se demandaient pourquoi ils étaient là. Ils avaient pourtant du talent, mais il leur manquait des repères, et quelqu’un pour leur permettre de comprendre ce qu’ils pouvaient en faire.", "Ce constat m’anime depuis plusieurs années, et il reste vrai aujourd’hui. La difficulté continue pendant les études. Les écoles, les stages et les offres d’emploi existent, mais ils restent mal connus ou mal expliqués. Certains passent ainsi à côté d’une opportunité, ou font des choix qui ne reflètent ni leur ambition ni leur talent."], mission: ["C’est pourquoi SYX Africa rassemble au même endroit l’orientation, les écoles, les bourses, les concours, les formations, les stages, les emplois et l’entrepreneuriat, puis les explique simplement. L’accès à l’information est gratuit, en français et en anglais.", "Nous ne prétendons pas avoir toutes les réponses, et nous ne choisissons à la place de personne. Nous souhaitons simplement que chaque jeune puisse décider en étant mieux informé."], suite: ["SYX Africa a commencé par l’orientation, mais le projet va déjà plus loin. Les entreprises et les organisations peuvent elles aussi y créer un compte, parce que permettre aux jeunes d’avancer, c’est aussi les rapprocher de ceux qui recrutent, qui forment et qui financent.", "Ce que vous voyez aujourd’hui n’est qu’un début. La suite, nous préférons la construire avant de l’annoncer.", "Si vous avez une question, une idée ou une erreur à signaler, écrivez à notre équipe à @@."]};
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
    const col = (k, l) => `<section class="pa"><details><summary><h2>${esc(T(RUB[k].nom))} (${l.length})</h2></summary><ul class="cp">${l.map(o => `<li><a href="${chemin(en, k, o.slug)}">${esc(nomDe(o.x, en))}</a></li>`).join('')}</ul></details></section>`;
    const nom = en ? 'Site map' : 'Plan du site';
    return reponse(request, pg({en, parts, titre: nom + ' · SYX Africa', desc: en ? 'All the sections, scholarships and competitions on SYX Africa.' : 'Toutes les rubriques, les bourses et les concours de SYX Africa.', img: await image(env, origin, 'partage'), fil: [[nom, chemin(en, PLAN)]],
      corps: `<h1 style="margin-bottom:28px">${nom}</h1><section class="pa"><h2>${en ? 'Sections' : 'Rubriques'}</h2><ul class="cp">${Object.keys(RUB).map(k => `<li><a href="${chemin(en, k)}">${esc(T(RUB[k].nom))}</a></li>`).join('')}<li><a href="${chemin(en, APROPOS)}">${en ? 'About' : 'À propos'}</a></li></ul></section>${col('bourses', bs)}${col('concours', cs)}`}), 200);
  }
  if (!R || parts.length > 2 || (parts.length === 2 && !R.fiches && rub !== 'actualites')) return absente();

  let d = await Promise.all(R.f.map(f => lire(env, origin, f)));
  // Offres mises de côté dans data/masques.json : cachées ici comme dans index.html
  if (rub === 'emplois' || rub === 'agriculture') { const M = liste(await lire(env, origin, 'masques') || []); d = d.map(j => liste(j || []).filter(x => !M.some(m => m.lien && (m.prefixe ? String(x.lien || '').startsWith(m.lien) : x.lien === m.lien)))); }
  const img = await image(env, origin, R.img), piste = [T(R.nom), chemin(en, rub)];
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
  const S = new URL(request.url).searchParams, brut = S.get('page'), p = brut === null ? 1 : /^[1-9]\d{0,3}$/.test(brut) ? +brut : 0;
  if (rub === 'ecoles') {
    const E = pageEcoles(d, en, S, p); if (!E) return absente();
    return reponse(request, pg({en, parts, rub, img, suite: E.suite, choix: E.choix, titre: (E.titre || T(R.h1)) + E.num + ' · SYX Africa', desc: cut((E.titre ? E.titre + '. ' : '') + T(R.dek), 158), fil: [piste],
      tete: `<h1>${esc(T(R.h1))}</h1><p class="dek">${esc(T(R.dek))}</p><div class="ac"><a class="bt" href="${app(en, 'bachelier')}">${en ? 'Guide for new graduates' : 'Guide du bachelier'}</a><a class="bt g" href="${app(en, 'alertes')}">${en ? 'Get alerts' : 'Recevoir les alertes'}</a></div>`, corps: E.corps}), 200);
  }
  const L = LISTES[rub](d, en), D = Array.isArray(L) ? decouper(rub, L) : null;
  if (D && (!p || p > Math.max(1, D.pages.length))) return absente();
  const num = D && p > 1 ? ` · Page ${p}` : '';
  const boutons = `<div class="ac"><a class="bt" href="${app(en, rub)}">${en ? 'Search and filter on SYX Africa' : 'Chercher et filtrer sur SYX Africa'}</a><a class="bt g" href="${app(en, 'alertes')}">${en ? 'Get alerts' : 'Recevoir les alertes'}</a></div>`;
  return reponse(request, pg({en, parts, rub, img, donnees: num ? [] : donnees, suite: D ? suiteDe(p) : '', titre: T(R.h1) + num + ' · SYX Africa', desc: cut(T(R.dek), 158), fil: [piste],
    tete: `<h1>${esc(T(R.h1))}</h1><p class="dek">${esc(T(R.dek))}</p>${boutons}`, corps: D ? (D.pages.length ? pageCourte(rub, D, p, en) : '') : L}), 200);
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
    if (k === 'ecoles') for (const c of await paysEcoles(env, origin)) if (c !== PAYS_ECOLES) deux(k + '?pays=' + c);
    if (RUB[k].fiches) for (const o of fiches(k, await lire(env, origin, k))) deux(k, o.slug);
  }
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${l.join('\n')}\n</urlset>\n`, {headers: {'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=600'}});
}
