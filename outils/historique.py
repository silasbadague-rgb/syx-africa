# Le contrôle de l'historique, chaque dimanche.
# Il rouvre la page des bourses, concours, stages, programmes et financements dont la date est passée, sur le site et dans admin/historique/,
# et note trois choses : la page n'existe plus, la page a changé, ou elle affiche une nouvelle date limite (l'appel est peut-être rouvert).
# Il ne modifie jamais le site et ne publie rien : il écrit seulement admin/historique-controle.json, lu par l'espace fondateur (« Historique »).
# Les emplois ordinaires ne sont pas rouverts : une offre pourvue ne revient pas. Elles restent dans l'historique.
import glob, importlib.util, json, os, re, sys
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone

sys.path.insert(0, 'outils')
import nouveautes as N
_s = importlib.util.spec_from_file_location('liens', 'outils/controle-liens.py'); C = importlib.util.module_from_spec(_s); _s.loader.exec_module(C)

SORTIE = 'admin/historique-controle.json'
MAX = 500             # pages rouvertes à chaque passage, les plus anciennement contrôlées d'abord
AFFICHE = 28          # jours pendant lesquels un changement reste signalé
JOUR = N.AUJ.isoformat()
AVANT_DATE = re.compile(N.LIMITE.pattern + r'|jusqu.au|au plus tard|avant le|no later than|\bcloses?\b|\bdelai\b|\bdélai\b|candidatures? (?:ouvertes?|du)|applications? (?:open|close)')

def passees():
    """Liens dont la date est passée, sauf si une fiche encore ouverte du site utilise la même page."""
    vieux, ouverts = {}, set()
    for f in ('bourses', 'concours', 'offres', 'agriculture'):
        for x in json.load(open(f'data/{f}.json', encoding='utf-8'))['liste']:
            u, d = x.get('lien') or '', x.get('date_limite') or ''
            if not u.startswith('http'): continue
            if x.get('cloturee') or (d and d < JOUR):
                if not (f == 'offres' and x.get('type') == 'emploi'): vieux[N.cle(u)] = u
            else: ouverts.add(N.cle(u))
    for f in glob.glob('admin/historique/20*.json') + glob.glob('admin/reserve.json'):
        for x in json.load(open(f, encoding='utf-8')):
            if x['genre'] != 'emploi' and x.get('lien') and x.get('date') and x['date'] < JOUR: vieux[N.cle(x['lien'])] = x['lien']
    return {k: u for k, u in vieux.items() if k not in ouverts}

def dates_limites(t):
    """Toutes les dates écrites juste après « date limite », « deadline », « jusqu'au »…"""
    out = set()
    for m in AVANT_DATE.finditer(t):
        d = N.jour(t[m.end():m.end() + 70])
        if d: out.add(d)
    return sorted(out)

def lire(u):
    etat, raison, _ = C.controler(u)
    if etat != 'ok': return {'etat': etat, 'raison': raison}
    try: _, _, corps = C.ouvrir(u)
    except Exception: return {'etat': 'verifier', 'raison': 'Pas de réponse'}
    if corps.startswith('%PDF'): return {'etat': 'ok'}
    m = re.search(r'(?is)<title[^>]*>(.*?)</title>', corps)
    return {'etat': 'ok', 'titre': N.court(N.texte(m[1]), 120) if m else '', 'dates': dates_limites(N.texte(corps))[-12:]}

def juger(avant, lu):
    """Compare la page d'aujourd'hui à celle du dernier passage."""
    r = {**lu, 'vu': JOUR}
    futures = [d for d in lu.get('dates', []) if d >= JOUR]
    if lu['etat'] == 'ok' and futures: r.update(signal='rouverte', date=futures[0])
    elif lu['etat'] == 'ok' and avant and avant.get('etat') == 'ok' and 'titre' in avant and (avant['titre'] != lu.get('titre') or avant.get('dates') != lu.get('dates')): r.update(signal='modifiee', change_le=JOUR)
    elif lu['etat'] == 'ok' and avant and avant.get('signal') == 'modifiee' and avant['change_le'] > (N.AUJ - timedelta(AFFICHE)).isoformat(): r.update(signal='modifiee', change_le=avant['change_le'])
    elif lu['etat'] in ('mort', 'deplace'): r['signal'] = 'mort'
    return r

def principal():
    avant = json.load(open(SORTIE, encoding='utf-8'))['liens'] if os.path.exists(SORTIE) else {}
    V = passees()
    faire = sorted(V, key=lambda k: avant.get(k, {}).get('vu', ''))[:MAX]
    with ThreadPoolExecutor(16) as p: lus = dict(zip(faire, p.map(lambda k: lire(V[k]), faire)))
    # Si presque rien ne répond, c'est la connexion du robot qui est en panne : on garde l'ancien contrôle
    if faire and sum(x['etat'] == 'ok' for x in lus.values()) < 0.2 * len(faire): sys.exit('Presque aucune page ne répond : l\'ancien contrôle est gardé.')
    liens = {k: juger(avant.get(k), lus[k]) if k in lus else avant[k] for k in V if k in lus or k in avant}
    n = {s: sum(x.get('signal') == s for x in liens.values()) for s in ('rouverte', 'modifiee', 'mort')}
    json.dump({'controle_le': datetime.now(timezone.utc).isoformat(timespec='seconds'), 'controles': len(faire), 'liens': liens}, open(SORTIE, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f"{len(faire)} pages rouvertes : {n['rouverte']} peut-être rouvertes, {n['modifiee']} modifiées, {n['mort']} introuvables")

if __name__ == '__main__': principal()
