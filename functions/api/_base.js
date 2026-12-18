// Outils partagés par les statistiques du site (base Cloudflare D1, liée sous le nom DB).
// La table se crée toute seule au premier appel : il suffit de créer la base et de la lier.

export const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store'}
});

let ready = false;
export const ensure = async db => {
  if (ready) return;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS evenements (
      id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER NOT NULL, jour TEXT NOT NULL, type TEXT NOT NULL,
      page TEXT, texte TEXT, nb INTEGER, langue TEXT, pays TEXT, visiteur TEXT)`),
    db.prepare('CREATE INDEX IF NOT EXISTS ev_type_jour ON evenements (type, jour)')
  ]);
  ready = true;
};
