# Ouvre chaque lien des bourses et note ceux qui ne marchent plus.
# Ne modifie jamais le site : écrit seulement liens.json, lu par l'espace fondateur.
import json, re, ssl, sys, time, urllib.request, urllib.error, urllib.parse, http.cookiejar
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone

CHAMPS = {'lien': "Voir l'appel officiel", 'lien_date_limite': 'Preuve de la date limite', 'pays_source': 'Source des pays'}
ENTETES = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.8',
    'Accept-Language': 'fr,en;q=0.8',
}

def ouvrir(url):
    urllib_url = urllib.parse.quote(url, safe=":/?#[]@!$&'()*+,;=%~")
    nav = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    with nav.open(urllib.request.Request(urllib_url, headers=ENTETES), timeout=30) as r:
        return r.status, r.geturl(), r.read(200000).decode('utf-8', 'replace')

def controler(url):
    essai = None
    for n in range(3):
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

def principal():
    b = json.load(open('data/bourses.json', encoding='utf-8'))
    b = b if isinstance(b, list) else b.get('bourses') or next(v for v in b.values() if isinstance(v, list))
    liens = {}
    for x in b:
        if x.get('cloturee'):
            continue
        for c in CHAMPS:
            if x.get(c):
                liens.setdefault(x[c], []).append({'nom': x['nom'], 'ou': CHAMPS[c], 'date_limite': x.get('date_limite') or ''})
    with ThreadPoolExecutor(8) as p:
        res = dict(zip(liens, p.map(controler, liens)))
    pannes = [{'url': u, 'etat': res[u][0], 'raison': res[u][1], 'arrivee': res[u][2], 'fiches': liens[u]} for u in liens if res[u][0] != 'ok']
    ordre = {'mort': 0, 'deplace': 1, 'verifier': 2}
    pannes.sort(key=lambda x: (ordre[x['etat']], min(f['date_limite'] or '9999' for f in x['fiches'])))
    sortie = {'controle_le': datetime.now(timezone.utc).isoformat(timespec='seconds'), 'total': len(liens), 'ok': len(liens) - len(pannes), 'pannes': pannes}
    json.dump(sortie, open('liens.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f"{sortie['ok']} liens sur {len(liens)} marchent")
    for x in pannes:
        print(x['etat'], x['url'], '|', x['raison'], '|', ', '.join(f['nom'] for f in x['fiches']))

if __name__ == '__main__':
    principal()
