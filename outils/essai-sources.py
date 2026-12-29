# Essai, une seule fois : quels flux et pages publics le robot des nouveautés pourra-t-il lire ? N'écrit rien, affiche le résultat.
import re, urllib.request, xml.etree.ElementTree as X
from concurrent.futures import ThreadPoolExecutor
U = '''https://www.investiraucameroun.com/component/obrss/fullrss
https://ecomatin.net/feed/
https://tchadinfos.com/feed/
https://zoom-eco.net/feed/
https://www.aip.ci/feed/
https://lesoleil.sn/feed/
https://www.socialnetlink.org/feed/
https://beninwebtv.com/feed/
https://businessday.ng/feed/
https://www.thereporterethiopia.com/feed/
https://www.agenceecofin.com/rss
https://www.financialafrik.com/feed/
https://theconversation.com/africa/articles.atom
https://news.un.org/feed/subscribe/fr/news/region/africa/feed/rss.xml
https://www.afro.who.int/rss.xml
https://africacdc.org/feed/
https://techcabal.com/feed/
https://www.universityworldnews.com/rss/africa
https://www.afdb.org/en/rss.xml
https://www.afdb.org/fr/rss.xml
https://www.auf.org/feed/
https://mastercardfdn.org/feed/
https://au.int/en/rss.xml
https://opportunitydesk.org/feed/
https://www.opportunitiesforafricans.com/feed/
https://www.scholars4dev.com/feed/
https://reliefweb.int/jobs/rss.xml
https://reliefweb.int/jobs/rss.xml?advanced-search=(C229)
https://careers.un.org/rss
https://jobs.unicef.org/en-us/rss
https://www.undp.org/africa/rss.xml
https://onape.td/feed/
https://onape.td/liste-des-offres-demploi/
https://fnecm.org/offres?page=1
https://www.acpe.cg/offres-emplois
https://www.publicservice.go.ke/index.php/feed
https://www.mygov.go.ke/feed
https://www.dpsa.gov.za/newsroom/psvc/
https://www.emploi-public.ma/fr/index.asp
https://www.emploi-public.ma/fr/concours-liste
https://recrutement.mifotra.gov.rw/
https://agenceemploijeunes.ci/site/offres-emplois
https://www.anpe.bj/feed/
https://www.anpe-mali.org/feed/
https://anpetogo.org/feed/
https://anpe-niger.ne/feed/
https://anpe.bf/feed/
https://www.anem.dz/feed/
https://www.emploi.nat.tn/
https://www.anpej.sn/feed/
https://psc.gov.gh/feed/
https://www.psc.go.ug/rss.xml
https://www.ajira.go.tz/
https://portal.ajira.go.tz/vacancies
https://psc.govmu.org/
https://www.aguipe.org/feed/
https://www.anem.gov.mg/feed/
https://www.fedcivilservice.gov.ng/feed/
https://api.worldbank.org/v2/country/TD/indicator/AG.YLD.CREL.KG?format=json&mrnev=1'''.split('\n')
H = {'User-Agent': 'Mozilla/5.0 (compatible; SYXAfrica-nouveautes/1.0; +https://syxafrica.com)', 'Accept-Language': 'fr,en;q=0.8'}
def f(u):
    try:
        with urllib.request.urlopen(urllib.request.Request(u, headers=H), timeout=20) as r: b = r.read(3000000)
    except Exception as e: return u, 'ECHEC', str(getattr(e, 'code', '') or getattr(e, 'reason', e))[:80]
    try:
        x = X.fromstring(b); it = [e for e in x.iter() if e.tag.split('}')[-1] in ('item', 'entry')]
        g = lambda e, *n: next(((c.text or c.get('href') or '').strip()[:90] for c in e if c.tag.split('}')[-1] in n), '')
        return u, f'FLUX {len(it)}', ' ## '.join(g(i, 'title') + ' | ' + g(i, 'pubDate', 'published', 'date', 'updated') for i in it[:2])
    except X.ParseError:
        s = b.decode('utf8', 'replace'); L = [l for l in re.findall(r'href="([^"]+)"', s) if re.search(r'offre|emploi|job|vacanc|concours', l)]
        return u, f'PAGE {len(b)} liens={len(L)}', ' '.join(L[8:14])[:400] + ' FLUX? ' + ' '.join(re.findall(r'<link[^>]+application/(?:rss|atom)\+xml[^>]*>', s))[:300]
with ThreadPoolExecutor(12) as p:
    for r in p.map(f, U): print(' || '.join(r), flush=True)
