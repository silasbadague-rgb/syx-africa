# Le robot des nouveautés. Chaque matin, il lit des flux et des pages publics (agences d'emploi, organisations, médias)
# et range ce qu'il trouve dans admin/nouveautes.json. Rien n'est publié : le fondateur relit chaque élément dans son espace
# (« Contenus du site », « À valider »), puis le publie ou l'écarte.
# Sans IA et gratuit : il ne vérifie pas, ne résume pas et ne traduit pas. Il copie le titre, le lien, la date limite et un court extrait.
# Il met aussi à jour data/agri-chiffres.json quand la Banque mondiale publie de nouveaux chiffres.
# Chaque opportunité trouvée reste aussi, pour toujours, dans admin/historique/ (un fichier par mois). Rien n'y est effacé.
# Pour ajouter une source : une ligne dans MEDIAS, OPPORTUNITES ou EMPLOIS.
import hashlib, html, json, os, re, sys, time, unicodedata, urllib.parse, urllib.request
import xml.etree.ElementTree as X
from datetime import date, datetime, timedelta, timezone
from email.utils import parsedate_to_datetime

SORTIE, AGRI, HISTO = 'admin/nouveautes.json', 'data/agri-chiffres.json', 'admin/historique'
MAX = {'actualites': 15, 'opportunites': 12, 'emplois': 40}   # nouveautés gardées à chaque passage
MAX_PAYS = 3          # offres d'emploi par pays et par passage : aucun pays ne prend toute la place
GARDE = 14            # jours pendant lesquels un élément attend une décision
MAX_VUS = 6000        # éléments déjà proposés, retenus pour ne pas les proposer deux fois

# nom, flux, pays (vide : toute l'Afrique), langue, rubrique si le titre ne la donne pas
MEDIAS = [
    ('Investir au Cameroun', 'https://www.investiraucameroun.com/component/obrss/fullrss', 'CM', 'fr', 'eco'),
    ('Tchadinfos', 'https://tchadinfos.com/feed/', 'TD', 'fr', ''),
    ('Agence ivoirienne de presse', 'https://www.aip.ci/feed/', 'CI', 'fr', ''),
    ('Le Soleil', 'https://lesoleil.sn/feed/', 'SN', 'fr', ''),
    ('Socialnetlink', 'https://www.socialnetlink.org/feed/', '', 'fr', ''),
    ('Bénin Web TV', 'https://beninwebtv.com/feed/', 'BJ', 'fr', ''),
    ('BusinessDay', 'https://businessday.ng/feed/', 'NG', 'en', ''),
    ('Financial Afrik', 'https://www.financialafrik.com/feed/', '', 'fr', 'finance'),
    ('The Conversation Afrique', 'https://theconversation.com/africa/articles.atom', '', '', ''),
    ('OMS Afrique', 'https://www.afro.who.int/rss.xml', '', 'en', 'sante'),
    ('Africa CDC', 'https://africacdc.org/feed/', '', 'en', 'sante'),
    ('TechCabal', 'https://techcabal.com/feed/', '', 'en', 'tech'),
]
# Sites d'annonces : une piste seulement, le fondateur met le lien officiel avant de publier
OPPORTUNITES = [
    ('Opportunity Desk', 'https://opportunitydesk.org/feed/'),
    ('Opportunities for Africans', 'https://www.opportunitiesforafricans.com/feed/'),
    ('Scholars4Dev', 'https://www.scholars4dev.com/feed/'),
]
# Agences nationales : page de liste, forme de l'adresse d'une offre, pays
EMPLOIS = [
    ('ONAPE (Tchad)', 'https://onape.td/liste-des-offres-demploi/', r'https://onape\.td/poste/[^"\'\s#?]+', 'TD'),
    ('FNE (Cameroun)', 'https://fnecm.org/offres?page=1', r'(?:https://(?:www\.)?fnecm\.org)?/offre/[\w-]+', 'CM'),
    ('ACPE (Congo)', 'https://www.acpe.cg/offres-emplois', r'https://www\.acpe\.cg/details-offre-emplois/\d+', 'CG'),
]
RELIEFWEB = 'https://reliefweb.int/jobs/rss.xml'   # ONU et ONG, dans tous les pays d'Afrique

PAYS = {'DZ': 'Algérie|Algeria', 'AO': 'Angola', 'BJ': 'Bénin|Benin', 'BW': 'Botswana', 'BF': 'Burkina Faso', 'BI': 'Burundi', 'CM': 'Cameroun|Cameroon', 'CV': 'Cap-Vert|Cabo Verde|Cape Verde',
    'CF': 'République centrafricaine|Centrafrique|Central African Republic', 'KM': 'Comores|Comoros', 'CG': 'Congo-Brazzaville|République du Congo|Republic of the Congo|Congo',
    'CD': 'République démocratique du Congo|RD Congo|RDC|DR Congo|DRC|Democratic Republic of the Congo', 'CI': "Côte d'Ivoire|Côte d’Ivoire|Ivory Coast", 'DJ': 'Djibouti', 'EG': 'Égypte|Egypt', 'ER': 'Érythrée|Eritrea',
    'SZ': 'Eswatini', 'ET': 'Éthiopie|Ethiopia', 'GA': 'Gabon', 'GM': 'Gambie|Gambia', 'GH': 'Ghana', 'GW': 'Guinée-Bissau|Guinea-Bissau', 'GQ': 'Guinée équatoriale|Equatorial Guinea', 'GN': 'Guinée|Guinea',
    'KE': 'Kenya', 'LS': 'Lesotho', 'LR': 'Libéria|Liberia', 'LY': 'Libye|Libya', 'MG': 'Madagascar', 'MW': 'Malawi', 'ML': 'Mali', 'MA': 'Maroc|Morocco', 'MU': 'Maurice|Mauritius', 'MR': 'Mauritanie|Mauritania',
    'MZ': 'Mozambique', 'NA': 'Namibie|Namibia', 'NE': 'Niger', 'NG': 'Nigéria|Nigeria', 'UG': 'Ouganda|Uganda', 'RW': 'Rwanda', 'ST': 'Sao Tomé-et-Principe|Sao Tome and Principe', 'SN': 'Sénégal|Senegal',
    'SC': 'Seychelles', 'SL': 'Sierra Leone', 'SO': 'Somalie|Somalia', 'SD': 'Soudan|Sudan', 'SS': 'Soudan du Sud|South Sudan', 'ZA': 'Afrique du Sud|South Africa', 'TZ': 'Tanzanie|Tanzania', 'TG': 'Togo',
    'TN': 'Tunisie|Tunisia', 'ZM': 'Zambie|Zambia', 'ZW': 'Zimbabwe'}
MOIS = {m: i % 12 + 1 for i, m in enumerate('janvier fevrier mars avril mai juin juillet aout septembre octobre novembre decembre january february march april may june july august september october november december'.split())}
MOIS.update({m[:3]: n for m, n in list(MOIS.items()) if m not in ('juin', 'juillet')})
# Le premier sujet reconnu dans le titre donne la rubrique ; un article sans sujet utile aux jeunes n'est pas proposé
SUJETS = [
    ('bourses', r"bourses? d.(etude|excellence)|boursiers?|scholarships?|fellowships?"), ('concours', r'concours|competitive exam'),
    ('resultats', r'resultats? d[ue]s? (bac|bepc|examens?|concours)|(waec|neco|jamb|kcse) results?'), ('emplois', r'emplois?|recrute(ment|r)?|stages?|chomage|jobs?|hiring|internships?|unemployment'),
    ('educ', r'universites?|etudiants?|ecoles?|enseign\w+|education|lyceens?|baccalaureat|formation|universit(y|ies)|students?|schools?|teachers?'),
    ('sante', r'sante|vaccins?|vaccination|maladies?|epidemies?|paludisme|ebola|cholera|hopita(l|ux)|health|malaria|vaccines?|outbreaks?|disease'),
    ('agri', r'agricol\w+|agriculture|cacao|cafe|coton|riz|mais|recoltes?|elevage|peche|farm(ers?|ing)?|cocoa|crops?|harvest|food security'),
    ('entrep', r'entrepreneur\w*|pme|incubateurs?|smes?|small business\w*'), ('tech', r'numerique|intelligence artificielle|start-?ups?|telecoms?|5g|cybersecurite|digital|artificial intelligence|\bai\b|fintech|data cent(re|er)s?'),
    ('env', r'climat|energie|solaire|electricite|barrage|environnement|climate|solar|energy|electricity|renewable'), ('sciences', r'recherche scientifique|chercheurs?|decouverte|scientists?|researchers?|science'),
    ('finance', r'banques?|bourse|bceao|beac|assurances?|obligat\w+|mobile money|banks?|stock exchange|bonds?|insurance'),
    ('eco', r'economi\w+|budget|milliards?|investissements?|croissance|inflation|commerce|exportations?|econom\w+|billion|investments?|growth|trade|exports?'),
    ('culture', r'festival|cinema|musique|patrimoine|livres?|\bcan 2027|afcon|film|music|heritage'),
]
# Faits divers, politique partisane, jeux d'argent : jamais proposés
NON = r"condamn\w+|prison|viols?|meurtres?|assassin\w+|tue[es]?s?|morts?|accident|arret(e|es|ation)|polic\w+|gendarm\w+|casino|machines? a sous|paris sportifs?|betting|slots?|opposition|campagne electorale|elections?|partis? politiques?|militants?|killed|murder|arrested|jailed|sentenced|police|politician|senator|horoscope|people"

ENTETES = {'User-Agent': 'Mozilla/5.0 (compatible; SYXAfrica-nouveautes/1.0; +https://syxafrica.com)', 'Accept-Language': 'fr,en;q=0.8'}
AUJ = datetime.now(timezone.utc).date()

def ouvrir(url, essais=2):
    for n in range(essais):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=ENTETES), timeout=20) as r:
                return r.read(6_000_000)
        except Exception as e:
            err = e
            if getattr(e, 'code', 0) in (401, 403, 404, 410): break
            time.sleep(2)
    raise RuntimeError(f'erreur {err.code}' if getattr(err, 'code', 0) else 'pas de réponse')

def plat(s): return unicodedata.normalize('NFD', str(s)).encode('ascii', 'ignore').decode().lower()
def texte(h):
    h = re.sub(r'(?is)<(script|style|nav|header|footer|form)\b.*?</\1>', ' ', str(h or ''))
    return re.sub(r'\s+', ' ', html.unescape(html.unescape(re.sub(r'<[^>]+>', ' ', h)))).strip()
def court(t, n=300):
    t = re.sub(r'^[\s\-–•*:]+', '', t)
    t = re.sub(r"\s*(L.article|The post) .{0,250}(est apparu en premier|appeared first).*$", '', t)
    t = re.sub(r'\s*(\[(…|\.\.\.|&hellip;)\]|Read more.*|Lire la suite.*)$', ' …', t)
    return t if len(t) <= n else t[:n].rsplit(' ', 1)[0].rstrip(' ,;:.') + ' …'
def propre(u): return re.sub(r'[?#](utm_|at_|fbclid|xtor).*$', '', str(u or '').strip())
def cle(u): return re.sub(r'^https?://(www\.)?', '', propre(u)).rstrip('/').lower()
def ident(u): return hashlib.sha256(cle(u).encode()).hexdigest()[:12]
def sur(u): return u if re.match(r'https?://[^\s"\'<>]+$', u or '') else ''

def jour(s):
    """Première date écrite dans un texte court : 2027-01-15, 15/01/2027, 15 janvier 2027, January 15, 2027."""
    t = plat(s)
    faits = []
    for m in re.finditer(r'\b(20\d\d)-(\d\d?)-(\d\d?)\b', t): faits.append((m.start(), m[1], m[2], m[3]))
    for m in re.finditer(r'\b(\d\d?)[/.-](\d\d?)[/.-](20\d\d)\b', t): faits.append((m.start(), m[3], m[2], m[1]))
    for m in re.finditer(r'\b(\d\d?)(?:er|st|nd|rd|th)?\s+(?:of\s+)?([a-z]{3,9})\.?,?\s+(20\d\d)\b', t):
        if m[2] in MOIS: faits.append((m.start(), m[3], MOIS[m[2]], m[1]))
    for m in re.finditer(r'\b([a-z]{3,9})\.?\s+(\d\d?)(?:st|nd|rd|th)?,?\s+(20\d\d)\b', t):
        if m[1] in MOIS: faits.append((m.start(), m[3], MOIS[m[1]], m[2]))
    for _, a, m, j in sorted(faits, key=lambda x: x[0]):
        try: return date(int(a), int(m), int(j)).isoformat()
        except ValueError: pass
    return ''
LIMITE = re.compile(r'(?i)(?:application\s+)?deadline|closing date|date limite|date d.expiration|date de validit|expirer? le|cl[oô]ture|apply by|valable jusqu')
def limite(t):
    for m in LIMITE.finditer(t):
        d = jour(t[m.end():m.end() + 70])
        if d: return d
    return ''
def pays_de(t):
    """Pays africains cités, sans confondre Guinée et Guinée-Bissau, Niger et Nigeria, Soudan et Soudan du Sud, les deux Congo."""
    out = []
    for nom, c in sorted(((n, c) for c, l in PAYS.items() for n in l.split('|')), key=lambda x: -len(x[0])):
        p = r'(?<![\w-])' + re.escape(plat(nom)) + r'(?![\w-])'
        s = plat(t)
        if re.search(p, s):
            if c not in out: out.append(c)
            t = re.sub(p, ' # ', s)
    return out

def flux(url):
    racine = X.fromstring(ouvrir(url).lstrip())
    nom = lambda e: e.tag.split('}')[-1]
    out = []
    for it in racine.iter():
        if nom(it) not in ('item', 'entry'): continue
        v = {}
        for e in it:
            k = nom(e)
            if k == 'link': v['link'] = (e.text or '').strip() or (v.get('link') if e.get('rel', 'alternate') != 'alternate' else e.get('href', '')) or v.get('link', '')
            elif k == 'category': v.setdefault('cat', []).append(e.text or e.get('term') or '')
            elif k not in v: v[k] = ''.join(e.itertext())
        d = v.get('pubDate') or v.get('published') or v.get('updated') or v.get('date') or ''
        try: d = parsedate_to_datetime(d).date().isoformat()
        except Exception: d = jour(d)
        out.append({'titre': texte(v.get('title')), 'lien': sur(propre(v.get('link'))), 'brut': v.get('description') or v.get('summary') or v.get('encoded') or v.get('content') or '', 'date': d, 'cat': v.get('cat', [])})
    return [x for x in out if x['titre'] and x['lien']]

def element(genre, rubrique, titre, lien, source, **k):
    return {'id': ident(lien), 'genre': genre, 'rubrique': rubrique, 'titre': titre[:220], 'lien': lien, 'source': source, **{a: b for a, b in k.items() if b}}

def actualites(neuf):
    for nom, url, pays, langue, defaut in MEDIAS:
        L = []
        try: items = flux(url)
        except Exception as e: yield nom, pays, str(e), L; continue
        for x in items:
            t = plat(x['titre'])
            if not x['date'] or x['date'] < (AUJ - timedelta(3)).isoformat() or re.search(r'\b(' + NON + r')\b', t) or not neuf(x['lien']): continue
            r = next((k for k, p in SUJETS if re.search(r'\b(?:' + p + r')\b', t)), defaut)
            if not r: continue
            lg = langue or ('en' if re.search(r'\b(the|and|of|how|to|in)\b', t) else 'fr')
            L.append(element('actualite', 'actualites', x['titre'], x['lien'], nom, sujet=r, date_iso=x['date'], pays=pays_de(x['titre']) or ([pays] if pays else []), langue=lg, resume=court(texte(x['brut']))))
        yield nom, pays, '', L

def opportunites(neuf):
    for nom, url in OPPORTUNITES:
        L = []
        try: items = flux(url)
        except Exception as e: yield nom, '', str(e), L; continue
        for x in items:
            corps = texte(x['brut'])
            if re.search(r'^(top|best|new|how|what|why|\d+)\b', plat(x['titre'])) or not neuf(x['lien']): continue
            d = limite(corps)
            if d and d < AUJ.isoformat(): continue
            if re.search(r'\basean\b', plat(x['titre'])): continue   # réservé à l'Asie du Sud-Est
            genre = next((g for t in (plat(x['titre']), plat(' '.join(x['cat']))) for g, p in (('stage', r'internships?|stages?'), ('bourse', r'scholarships?|bourses?|masters?|phd|doctoral'), ('formation', r'trainings?|courses?|bootcamp|academy'),
                ('jeunes', r'graduate (programme|program|trainee|analyst)|trainee'), ('concours', r'awards?|prizes?|competitions?|challenges?|contests?|hackathon'), ('emploi', r'jobs?|vacanc'), ('jeunes', r'fellowships?|programmes?|programs?')) if re.search(r'\b(?:' + p + r')\b', t)), '')
            if not genre: continue
            L.append(element(genre, {'bourse': 'bourses', 'concours': 'concours', 'formation': 'formations'}.get(genre, 'offres'), x['titre'].rstrip('.'), x['lien'], nom, relais=True, date=d, pays=pays_de(x['titre']), langue='en', resume=court(corps)))
        yield nom, '', '', L

def genre_offre(t): return 'stage' if re.search(r'\b(stages?|stagiaires?|interns?|internships?)\b', plat(t)) else 'emploi'

def emplois(neuf):
    for nom, url, forme, pays in EMPLOIS:
        L = []
        try:
            page = html.unescape(ouvrir(url).decode('utf-8', 'replace'))
            liens = [u for u in dict.fromkeys(urllib.parse.urljoin(url, m.group(0)) for m in re.finditer(forme, page)) if neuf(u)][:10]
            if not re.search(forme, page): raise RuntimeError(f'aucune offre lue sur la page « {texte((re.findall(chr(60) + "title>(.*?)" + chr(60) + "/title>", page, re.S) or ["sans titre"])[0])[:60]} » ({len(page)} caractères)')
        except Exception as e: yield nom, pays, str(e), L; continue
        for u in liens:
            time.sleep(1)
            try: s = ouvrir(u).decode('utf-8', 'replace')
            except Exception: continue
            t = [texte(m) for m in re.findall(r'(?is)<h1\b[^>]*>(.*?)</h1>', s)] + [html.unescape(m) for m in re.findall(r'(?i)<meta[^>]+property=["\']og:title["\'][^>]+content=["\']([^"\']+)', s)] + [texte(m) for m in re.findall(r'(?is)<title>(.*?)</title>', s)]
            t = next((re.sub(r'\s+[|–-]\s+(ONAPE|FNE|ACPE|Fonds National).*$', '', x) for x in t if len(x) > 3 and not re.match(r'(?i)(onape|fne\b|acpe|offres? d.emploi|d[ée]tails?|accueil)', x)), '')
            corps = texte(s); d = limite(corps)
            if not t or (d and d < AUJ.isoformat()): continue
            m = re.search(r'(?i)(description du poste|description|missions?|profil recherch[ée])\s*:?\s+(.{80,})', corps)
            L.append(element(genre_offre(t), 'offres', t, u, nom, date=d, pays=[pays], langue='fr', resume=court(m[2] if m else '')))
        yield nom, pays, '', L

def reliefweb(neuf):
    """Une lecture par pays : le flux général ne montre que les 20 dernières annonces du monde entier."""
    L, vus, rates, raison = [], set(), 0, ''
    adresses = [RELIEFWEB] + [RELIEFWEB + '?' + urllib.parse.urlencode({'search': f'country.exact:"{[n for n in l.split("|")][-1]}"'}) for l in PAYS.values()]
    for u in adresses:
        try: items = flux(u)
        except Exception as e:
            rates += 1; raison = raison or (str(e) if isinstance(e, RuntimeError) else 'réponse illisible')
            if rates > 5 and not vus: break
            continue
        finally: time.sleep(0.5)
        for x in items:
            if x['lien'] in vus: continue
            vus.add(x['lien']); t = texte(re.sub(r'</(div|p|li|br)>|<br\s*/?>', ' ¦ ', html.unescape(x['brut'])))
            champ = lambda *n: next((m[1].strip() for k in n for m in [re.search(k + r'\s*:\s*([^¦]+)', t, re.I)] if m), '')
            pays = pays_de(champ('Countries', 'Country', 'Pays')); d = limite(t)
            if not pays or len(pays) > 5 or not neuf(x['lien']) or (d and d < AUJ.isoformat()): continue
            corps = re.sub(r'(?i)(countr(y|ies)|organi[sz]ation|closing date|deadline|city)\s*:[^¦]*¦?', '', t).replace('¦', ' ')
            L.append(element(genre_offre(x['titre']), 'offres', x['titre'], x['lien'], 'ReliefWeb (ONU et ONG)', organisation=champ('Organizations?', 'Organisations?')[:160], date=d, pays=pays, langue='fr' if re.search(r'\b(et|de|des|pour|les|du)\b', plat(x['titre'])) else 'en', resume=court(re.sub(r'\s+', ' ', corps).strip())))
    yield 'ReliefWeb (ONU et ONG)', '', '' if vus else raison or 'aucune annonce', L

def partage(L, maxi, cle_de, par_groupe=99):
    """Un élément par groupe à tour de rôle, pour varier les pays et les sources."""
    G = {}
    for x in L: G.setdefault(cle_de(x), []).append(x)
    out, n = [], 0
    while len(out) < maxi and n < par_groupe and any(len(g) > n for g in G.values()):
        out += [g[n] for g in G.values() if len(g) > n][:maxi - len(out)]; n += 1
    return out

def publies():
    """Tous les liens déjà sur le site."""
    out = set()
    def lire(o):
        if isinstance(o, dict): [lire(v) for v in o.values()]
        elif isinstance(o, list): [lire(v) for v in o]
        elif isinstance(o, str) and o.startswith('http'): out.add(cle(o))
    for f in ('actualites', 'offres', 'bourses', 'concours', 'formations', 'agriculture', 'evenements', 'emplois', 'masques'):
        lire(json.load(open(f'data/{f}.json', encoding='utf-8')))
    return out

def mots(t): return {m for m in re.findall(r'[a-z0-9]{3,}', plat(t)) if m not in ('the', 'for', 'and', 'les', 'des', 'pour')}
def meme(a, b):
    """Deux sites annoncent parfois le même programme : titres presque identiques."""
    a, b = mots(a), mots(b)
    return min(len(a), len(b)) >= 4 and len(a & b) >= 0.85 * min(len(a), len(b))

def archiver(liste):
    """Garde chaque opportunité dans le fichier de son mois. Les actualités n'y vont pas."""
    os.makedirs(HISTO, exist_ok=True)
    mois = {}
    for x in liste:
        if x['genre'] != 'actualite': mois.setdefault(x['trouve_le'][:7], []).append({k: (court(v, 200) if k == 'resume' else v) for k, v in x.items() if v not in ('', [], None) and k not in ('sujet', 'date_iso')})
    connus = {json.loads(l.rstrip(',\n'))['id'] for f in os.listdir(HISTO) if re.fullmatch(r'20\d\d-\d\d\.json', f) for l in open(f'{HISTO}/{f}', encoding='utf-8') if l.startswith('{')}
    for m, L in mois.items():
        f = f'{HISTO}/{m}.json'
        avant = json.load(open(f, encoding='utf-8')) if os.path.exists(f) else []
        for x in L:
            if x['id'] not in connus: connus.add(x['id']); avant.append(x)
        # une ligne par fiche : le fichier reste facile à relire
        open(f, 'w', encoding='utf-8').write('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False) for x in avant) + '\n]\n')
    json.dump(sorted((f[:7] for f in os.listdir(HISTO) if re.fullmatch(r'20\d\d-\d\d\.json', f)), reverse=True), open(f'{HISTO}/index.json', 'w'))

def chercher():
    try: avant = json.load(open(SORTIE, encoding='utf-8'))
    except FileNotFoundError: avant = {}
    deja, vus, liste, sources = publies(), list(avant.get('vus', [])), [], []
    connus = set(vus)
    neuf = lambda u: cle(u) not in deja and ident(u) not in connus
    for quoi, trouve in (('actualites', actualites), ('opportunites', opportunites), ('emplois', emplois), ('emplois', reliefweb)):
        L = []
        for nom, pays, erreur, l in trouve(neuf):
            L += l; sources.append({'nom': nom, 'type': quoi, 'pays': pays, 'lue': not erreur, **({'raison': erreur} if erreur else {}), 'nouveautes': len(l)})
            print(f"{'lu  ' if not erreur else 'NON '} {nom} : {len(l)} nouveauté(s) {erreur}")
        liste += [(quoi, x) for x in L]
    prises, ids = [], set()
    for quoi in MAX:
        L = [x for q, x in liste if q == quoi]
        for x in partage(L, MAX[quoi], (lambda x: (x.get('pays') or ['XX'])[0]) if quoi == 'emplois' else (lambda x: x['source']), MAX_PAYS if quoi == 'emplois' else 99):
            if x['id'] not in ids and not (quoi == 'opportunites' and any(meme(x['titre'], y['titre']) for y in prises if y.get('relais'))): ids.add(x['id']); prises.append({**x, 'trouve_le': AUJ.isoformat()})
    reste = [x for x in avant.get('liste', []) if x['trouve_le'] > (AUJ - timedelta(GARDE)).isoformat() and (not x.get('date') or x['date'] >= AUJ.isoformat()) and cle(x['lien']) not in deja]
    offres = json.load(open('data/offres.json', encoding='utf-8'))['liste']
    ouverts = {p for x in offres if not x.get('date_limite') or x['date_limite'] >= AUJ.isoformat() for p in x.get('pays') or []}
    couverts = ouverts | {p for x in prises + reste if x['rubrique'] == 'offres' for p in x.get('pays', [])}
    if not any(s['lue'] for s in sources): sys.exit('Aucune source lue : la liste précédente est gardée.')
    out = {'passe_le': datetime.now(timezone.utc).isoformat(timespec='seconds'), 'nouveautes': len(prises), 'sources': sources, 'pays_sans_offre': sorted(set(PAYS) - couverts),
        'liste': prises + reste, 'vus': (vus + [x['id'] for x in prises])[-MAX_VUS:]}
    json.dump(out, open(SORTIE, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    archiver(out['liste'])
    print(f"{len(prises)} nouveauté(s), {len(out['liste'])} à valider, {sum(s['lue'] for s in sources)}/{len(sources)} sources lues, {len(out['pays_sans_offre'])} pays sans offre")

SERIES = {'agpib': ('NV.AGR.TOTL.ZS', 1), 'emp': ('SL.AGR.EMPL.ZS', 1), 'rdt': ('AG.YLD.CREL.KG', 0), 'arable': ('AG.LND.ARBL.ZS', 1), 'engrais': ('AG.CON.FERT.ZS', 1), 'rural': ('SP.RUR.TOTL.ZS', 1)}
def agricoles():
    """Chiffres de la page Agriculture : relus seulement quand la Banque mondiale annonce une mise à jour."""
    J = json.load(open(AGRI, encoding='utf-8'))
    wb = lambda s, q: json.loads(ouvrir(f'https://api.worldbank.org/v2/country/all/indicator/{s}?format=json&{q}'))
    arr = lambda v, d: round(v, d) if d else round(v)
    tete = wb(SERIES['rdt'][0], 'mrnev=1&per_page=1')[0]
    if tete['lastupdated'] <= J['maj']: return print('Chiffres agricoles : déjà à jour (' + J['maj'] + ')')
    N = {'c': {c: {} for c in J['c']}, 'ref': {c: {} for c in J['ref']}, 'trend': {c: [] for c in J['trend']}, 'maj': tete['lastupdated'], 'vu': AUJ.isoformat()}
    for k, (s, d) in SERIES.items():
        for x in wb(s, 'mrnev=1&per_page=400')[1]:
            g = next((g for g in ('c', 'ref') if x['country']['id'] in N[g]), None)
            if g and x['value'] is not None: N[g][x['country']['id']][k] = [arr(x['value'], d), int(x['date'])]
        time.sleep(3)
    for x in wb(SERIES['rdt'][0], f'date=2000:{AUJ.year}&per_page=20000')[1]:
        if x['country']['id'] in N['trend'] and x['value'] is not None: N['trend'][x['country']['id']].append([int(x['date']), round(x['value'])])
    for l in N['trend'].values(): l.sort()
    # Une réponse incomplète ne remplace jamais les bons chiffres
    perdus = [(g, c, k) for g in ('c', 'ref') for c, v in J[g].items() for k in v if k not in N[g][c]] + [c for c, l in J['trend'].items() if len(N['trend'][c]) < len(l) - 1]
    if perdus: return print('::warning::Chiffres agricoles : réponse incomplète, rien n\'est changé', perdus[:5])
    json.dump(N, open(AGRI, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('Chiffres agricoles : mis à jour (' + N['maj'] + ')')

if __name__ == '__main__':
    chercher()
    try: agricoles()
    except Exception as e: print('::warning::Chiffres agricoles : ' + str(e)[:150])
