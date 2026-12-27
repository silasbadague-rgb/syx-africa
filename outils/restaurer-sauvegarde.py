#!/usr/bin/env python3
"""Transforme une sauvegarde « SYX-Africa-sauvegarde-AAAA-MM-JJ.json » (espace fondateur, bouton « Tout sauvegarder »)
en un fichier .sql à charger dans une base Cloudflare D1.

  1. Ouvrir une fois le site branché sur la nouvelle base, pour que ses tables se créent
  2. python3 outils/restaurer-sauvegarde.py SYX-Africa-sauvegarde-2027-01-04.json
  3. npx wrangler d1 execute NOM_DE_LA_BASE --remote --file SYX-Africa-sauvegarde-2027-01-04.sql

Une ligne déjà présente avec le même numéro est remplacée ; les autres ne sont pas touchées.
Les mots de passe ne sont pas dans la sauvegarde : chaque membre en choisit un nouveau avec un code reçu par e-mail.
Ne jamais déposer une sauvegarde sur GitHub : le dépôt est public."""
import json, re, sys
from pathlib import Path

NOM = re.compile(r'[a-z][a-z0-9_]*\Z')

def valeur(v):
    if v is None: return 'NULL'
    if isinstance(v, bool): return str(int(v))
    if isinstance(v, (int, float)): return repr(v)
    return "'" + str(v).replace("'", "''") + "'"

def main():
    if len(sys.argv) != 2: sys.exit(__doc__)
    src = Path(sys.argv[1]); s = json.loads(src.read_text(encoding='utf-8'))
    if s.get('site') != 'SYX Africa' or not isinstance(s.get('tables'), dict): sys.exit('Ce fichier n’est pas une sauvegarde de SYX Africa.')
    out, n = [], 0
    for table, lignes in s['tables'].items():
        if not NOM.match(table): sys.exit(f'Nom de table inattendu : {table!r}')
        for x in lignes:
            if not all(NOM.match(k) for k in x): sys.exit(f'Colonne inattendue dans {table}')
            out.append(f'INSERT OR REPLACE INTO "{table}" ({", ".join(chr(34) + k + chr(34) for k in x)}) VALUES ({", ".join(map(valeur, x.values()))});'); n += 1
    dst = src.with_suffix('.sql'); dst.write_text('\n'.join(out) + '\n', encoding='utf-8')
    print(f'{n} lignes, {len(s["tables"])} tables : {dst}')

if __name__ == '__main__': main()
