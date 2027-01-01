# Ouvre chaque lien du site (bourses, stages et emplois, concours, écoles, formations...) et note ceux qui ne marchent plus.
# Ne modifie jamais le site : écrit seulement liens.json, copié dans admin/ et lu par l'espace fondateur.
import json, re, threading, time, urllib.request, urllib.error, urllib.parse, http.cookiejar
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timezone

CHAMPS = {'lien': 'Lien principal', 'lien2': 'Deuxième lien', 'lien_date_limite': 'Preuve de la date limite', 'pays_source': 'Source des pays',
    'lien_communique': 'Communiqué', 'lien_admission': 'Page des admissions', 'lien_inscription': 'Inscription'}
# rubrique affichée dans l'espace fondateur, puis les fichiers de contenus qui la composent
RUBRIQUES = [('Bourses', ['bourses']), ('Stages et emplois', ['offres', 'emplois', 'employeurs']), ('Concours', ['concours']),
    ('Écoles', ['ecoles']), ('Formations', ['formations']), ('Agriculture', ['agriculture']), ('Agenda', ['evenements']), ('Filières', ['filieres'])]
ENTETES = {
    'User-Agent': 'Mozilla/5.0 (compatible; SYXAfrica-liens/1.0; +https://syxafrica.com)',
    'Accept': 'text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.8',
    'Accept-Language': 'fr,en;q=0.8',
}

def ouvrir(url, taille=200000):
    urllib_url = urllib.parse.quote(url, safe=":/?#[]@!$&'()*+,;=%~")
    nav = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    with nav.open(urllib.request.Request(urllib_url, headers=ENTETES), timeout=25) as r:
        return r.status, r.geturl(), r.read(taille).decode('utf-8', 'replace')

sites, verrou = {}, threading.Lock()

def controler(url):
    # jamais plus de deux pages à la fois sur le même site
    with verrou:
        place = sites.setdefault(urllib.parse.urlparse(url).netloc, threading.Semaphore(2))
    with place:
        return examiner(url)

def examiner(url):
    essai = None
    for n in range(2):
        try:
            code, fin, corps = ouvrir(url)
            t = re.search(r'<title[^>]*>(.*?)</title>', corps, re.S | re.I)
            titre = re.sub(r'\s+', ' ', t.group(1)).strip()[:120] if t else ''
            a, b = urllib.parse.urlparse(url), urllib.parse.urlparse(fin)
            if re.search(r'\b404\b|not found|introuvable|page non trouv', titre, re.I):
                return 'mort', f'Page introuvable (« {titre} »)', fin
            if len(a.path.strip('/')) > 3 and b.path.strip('/') in ('', 'en', 'fr', 'home', 'index.html') and not b.query:
                return 'deplace', "La page n'existe plus : le lien renvoie à l'accueil du site", fin
            return 'ok', '', fin
        except urllib.error.HTTPError as e:
            if e.code in (404, 410):
                return 'mort', f'Page introuvable (erreur {e.code})', url
            essai = ('verifier', f'Le site refuse le robot ou répond mal (erreur {e.code})', url)
            if e.code in (401, 403, 405, 406):
                return essai
        except Exception as e:
            r = getattr(e, 'reason', e)
            dns = 'Name or service not known' in str(r) or 'No address' in str(r)
            essai = ('mort' if dns else 'verifier', 'Adresse du site inconnue' if dns else f'Pas de réponse ({type(r).__name__})', url)
        time.sleep(4 * (n + 1))
    return essai

# Offres sans date limite : l'employeur peut laisser la page en ligne après la fermeture.
# On vérifie donc aussi que l'offre est encore dans sa liste de recrutement.
LISTES = {r'https://www\.wave\.com/en/careers/job/(\d+)': 'https://www.wave.com/en/careers/'}

def retirees(liens, res):
    for motif, page in LISTES.items():
        mes = {u: m.group(1) for u in liens if (m := re.match(motif, u))}
        if not mes:
            continue
        try:
            ouvertes = set(re.findall(r'/careers/job/(\d+)', ouvrir(page, 3000000)[2]))
        except Exception:
            ouvertes = set()
        for u, n in mes.items():
            if res[u][0] != 'ok':
                continue
            if not ouvertes:
                res[u] = ('verifier', "La liste des offres de l'employeur n'a pas pu être lue", u)
            elif n not in ouvertes:
                res[u] = ('mort', "L'offre n'est plus dans la liste de l'employeur : elle est sans doute fermée", u)
        print('Liste', page, ':', len(ouvertes), 'offres ouvertes')

def adresses(o, cle=''):
    """Tous les liens d'une fiche, avec leur rôle."""
    if isinstance(o, dict):
        for k, v in o.items():
            yield from adresses(v, k if k in CHAMPS else cle)
    elif isinstance(o, list):
        for v in o:
            yield from adresses(v, cle)
    elif isinstance(o, str) and re.match(r'https?://', o):
        yield o, CHAMPS.get(cle, 'Lien utile')

def fiches(nom):
    d = json.load(open(f'data/{nom}.json', encoding='utf-8'))
    return next(v for v in d.values() if isinstance(v, list)) if isinstance(d, dict) else d

def principal():
    liens, rubriques = {}, []
    jour = date.today().isoformat()
    for rub, fichiers in RUBRIQUES:
        vus = set()
        for x in (x for f in fichiers for x in fiches(f)):
            limite = x.get('date_limite') or ''
            if x.get('cloturee') or (limite and limite < jour):
                continue # fiche terminée, plus affichée comme ouverte
            nom = next((x[k] for k in ('nom', 'nom_fr', 'titre', 'titre_fr', 'fr', 't') if isinstance(x.get(k), str)), '?')
            for u, ou in adresses(x):
                f = {'rubrique': rub, 'nom': nom, 'ou': ou, 'date_limite': limite}
                if f not in liens.setdefault(u, []):
                    liens[u].append(f)
                vus.add(u)
        rubriques.append((rub, vus))
    with ThreadPoolExecutor(24) as p:
        res = dict(zip(liens, p.map(controler, liens)))
    retirees(liens, res)
    pannes = [{'url': u, 'etat': res[u][0], 'raison': res[u][1], 'arrivee': res[u][2], 'fiches': liens[u]} for u in liens if res[u][0] != 'ok']
    ordre = {'mort': 0, 'deplace': 1, 'verifier': 2}
    pannes.sort(key=lambda x: (ordre[x['etat']], min(f['date_limite'] or '9999' for f in x['fiches'])))
    sortie = {'controle_le': datetime.now(timezone.utc).isoformat(timespec='seconds'), 'total': len(liens), 'ok': len(liens) - len(pannes),
        'rubriques': [{'nom': r, 'total': len(v), 'a_reparer': sum(res[u][0] in ('mort', 'deplace') for u in v)} for r, v in rubriques], 'pannes': pannes}
    json.dump(sortie, open('liens.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f"{sortie['ok']} liens sur {len(liens)} marchent")
    for r in sortie['rubriques']:
        print(r['nom'], r['total'], 'dont à réparer :', r['a_reparer'])
    for x in pannes:
        print(x['etat'], x['url'], '|', x['raison'], '|', ', '.join(f['nom'] for f in x['fiches']))

if __name__ == '__main__':
    principal()
