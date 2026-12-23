// Simule les services Google et les API : node apps-script/tests/test.mjs
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const source = fs.readFileSync(new URL('../Repondeur.gs', import.meta.url), 'utf8');
const LUNDI_10H = Date.parse('2026-12-14T10:00:00+01:00');

function monde({ mails = {}, voxtral = () => 'Bonjour, je voudrais un rendez-vous.', openai = () => 200, telegram = () => 200, gmail = () => {}, base64 = false, duree = 6, sansContenu = false } = {}) {
  const w = { t: LUNDI_10H, props: { DEPUIS: String(LUNDI_10H - 3600e3), MISTRAL_API_KEY: 'm', OPENAI_API_KEY: 'o', TELEGRAM_BOT_TOKEN: 'SECRET' },
    envois: [], journal: [], suivi: [], supa: [], lignes: [], erreurs: null, alertes: [], appels: { voxtral: 0, openai: 0 }, triggers: [], verrou: true, logs: [] };
  const paris = (d, o) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour12: false, ...o }).formatToParts(d).reduce((a, p) => ((a[p.type] = p.value), a), {});
  const rep = (code, corps) => ({ getResponseCode: () => code, getContentText: () => (typeof corps === 'string' ? corps : JSON.stringify(corps)) });
  const feuille = (lignes, nom) => ({
    getSheetId: () => 0, getLastRow: () => lignes.length, getLastColumn: () => 5, getDisplayValues: () => lignes,
    setName() { return this; }, setFrozenRows() {}, appendRow(l) { lignes.push(l); }, getParent: () => classeur, nom,
    getRange() { return { getDisplayValues: () => lignes, setNumberFormat() { return this; }, setValues(v) { lignes.push(...v); } }; },
  });
  const msgs = feuille(w.journal); const suivi = feuille(w.suivi);
  const classeur = { getSheets: () => [msgs], insertSheet: (n) => (n === 'Erreurs' ? feuille((w.erreurs = [])) : suivi), getId: () => 'J', getUrl: () => 'url', getSheetByName: (n) => (n === 'Suivi' ? suivi : n === 'Erreurs' ? (w.erreurs && feuille(w.erreurs)) : msgs) };
  w.patients = [['Nom', 'Prénom', 'Date de naissance', 'Téléphone fixe', 'E-mail'], ['DUPONT', 'Marie', '', '0655555555', 'm@x.fr'], ['DUPONT', 'Léo', '', '655555555', '']];
  const plage = (l, c, nl, nc) => ({
    getDisplayValues: () => w.patients.slice(l - 1, l - 1 + nl).map((x) => x.slice(c - 1, c - 1 + nc)),
    setNumberFormat(f) { assert.equal(f, '@'); return this; },
    setValues(v) { assert.equal(v.length, nl); w.ecritures = (w.ecritures || 0) + 1; v.forEach((x, i) => { assert.equal(x.length, nc); w.patients[l - 1 + i] = [...x]; }); },
    clearContent() { assert.equal(w.patients.length, l - 1 + nl); w.patients.length = l - 1; },
  });
  let ajoutees = 0;
  const max = () => Math.max(w.patients.length, 3 + ajoutees);
  const patients = { getSheetId: () => 0, getLastRow: () => w.patients.length, getLastColumn: () => 5, getMaxRows: max, insertRowsAfter: (_a, n) => { ajoutees = max() + n - 3; },
    getRange: (l, c, nl, nc) => { assert.ok(l - 1 + nl <= max(), 'hors de la feuille'); return plage(l, c, nl, nc); } };
  const ctx = {
    console: { log: (m) => w.logs.push(m), warn: (m) => w.logs.push(m), error: (m) => w.logs.push(m) },
    Date: class extends Date { constructor(...a) { a.length ? super(...a) : super(w.t); } static now() { return w.t; } },
    CONFIG: { LIBELLE_GMAIL: 'L', FEUILLE_PATIENTS: 'P', TELEGRAM_CHAT_ID: '1', KINES: ['Jean Test', 'Anne Essai'], DOSSIER_IMPORT: 'D' },
    PropertiesService: { getScriptProperties: () => ({
      getProperty: (k) => w.props[k] ?? null, getProperties: () => ({ ...w.props }),
      setProperty: (k, v) => { assert.ok(Buffer.byteLength(v) <= 9000, 'propriété trop longue'); w.props[k] = v; }, deleteProperty: (k) => { delete w.props[k]; } }) },
    LockService: { getScriptLock: () => ({ tryLock: () => w.verrou, waitLock() {}, releaseLock() {} }) },
    Utilities: {
      sleep: (ms) => { w.t += ms; }, newBlob: (b) => ({ getBytes: () => Buffer.from(b), octets: b }), base64DecodeWebSafe: (s) => [...Buffer.from(s, 'base64url')],
      formatDate: (d, _z, f) => {
        if (f === 'u') return String(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(paris(d, { weekday: 'short' }).weekday) + 1);
        const p = paris(d, { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
        if (f === 'H') return String(Number(p.hour));
        const j = `${p.year}-${p.month}-${p.day}`;
        return f === 'yyyy-MM-dd' ? j : `${j} ${p.hour}:${p.minute}:${p.second}`;
      } },
    DriveApp: { getFolderById: () => { if (w.driveKo) throw new Error('Drive'); return { getFilesByName: () => { const l = [...(w.exports || [])]; return { hasNext: () => l.length > 0, next: () => l.shift() }; } }; } },
    SpreadsheetApp: { flush() {}, openById: (id) => (id === 'P' ? { getSheets: () => [patients] } : classeur), create: () => classeur },
    ScriptApp: { getProjectTriggers: () => [...w.triggers], deleteTrigger: (t) => w.triggers.splice(w.triggers.indexOf(t), 1),
      newTrigger: (f) => ({ timeBased: () => ({ everyMinutes: (n) => ({ create: () => w.triggers.push({ n, getHandlerFunction: () => f }) }) }) }) },
    Gmail: { Users: { Messages: {
      list: (_u, o) => { gmail(w); return { messages: Object.entries(mails).filter(([, m]) => !o.q || m.date / 1000 >= Number(o.q.slice(6))).sort((a, b) => b[1].date - a[1].date).slice(0, o.maxResults).map(([id]) => ({ id })) }; },
      get: (_u, id) => ({ internalDate: String(mails[id].date), snippet: 'un nouveau message vocal de ' + duree + ' seconde(s) déposé',
        payload: { headers: [{ name: 'Subject', value: mails[id].sujet ?? 'Message vocal déposé par le 06 55 55 55 55' }], mimeType: 'multipart/mixed',
          parts: [{ mimeType: 'text/html', body: {} }, ...(mails[id].sansAudio ? [] : [{ mimeType: 'audio/mpeg', filename: 'a.mp3', body: { attachmentId: id } }])] } }),
      Attachments: { get: (_u, id) => ({ data: base64 ? Buffer.from([1, 2, 3]).toString('base64url') : [1, 2, 3] }) },
    } } },
    UrlFetchApp: { fetch: (url, o) => {
      if (url.includes('audio/transcriptions')) {
        w.appels.voxtral++;
        assert.deepEqual([...o.payload.file.octets], [1, 2, 3]);
        const v = voxtral(w);
        if (v instanceof Error) throw v;
        return typeof v === 'number' ? rep(v, 'x') : rep(200, { text: v });
      }
      if (url.endsWith('/v1/responses')) {
        w.appels.openai++;
        const code = openai(w);
        const d = JSON.parse(o.payload);
        assert.equal(d.model, 'gpt-6-luna'); assert.equal(d.store, false);
        return rep(code, { output: [{ type: 'reasoning' }, { type: 'message', content: [{ type: 'output_text', text: JSON.stringify({ prenom_kine: 'Jean', message_type: 'Demande RDV kiné', transcript_highlighted: '**Je voudrais** <un> rdv & vite', resume: 'Veut un RDV', sans_contenu: sansContenu }) }] }] });
      }
      if (url.includes('api.telegram.org')) {
        const code = telegram(w);
        if (code instanceof Error) throw code;
        if (code === 200) { const x = JSON.parse(o.payload).text; (/⚠️|refonctionne/.test(x) ? w.alertes : w.envois).push((url.includes('ERR') ? 'ERR ' : '') + x); }
        return rep(code, {});
      }
      if (url.includes('supabase.co')) {
        const chemin = url.replace(/^https:\/\/[^/]+/, '');
        assert.equal(o.headers.apikey, 'sb_secret_X');
        if (w.supabaseKo) return rep(503, 'indisponible');
        w.supa.push((o.method || 'get') + ' ' + chemin.split('?')[0]);
        if (chemin.includes('/rpc/mailbox_increment')) { w.compte = (w.compte || 0) + 1; return rep(200, { count: w.compte, capacity: 50 }); }
        if (chemin.startsWith('/storage/')) return rep(200, { Key: chemin });
        if ((o.method || 'get') === 'get') { const a = decodeURIComponent(chemin.split('audio_path=eq.')[1]); return rep(200, w.lignes.filter((l) => l.audio_path === a)); }
        const ligne = JSON.parse(o.payload); ligne.table = chemin.split('/').pop(); w.lignes.push(ligne);
        if (w.couperApresInsertion) { w.couperApresInsertion = false; throw new Error('coupure'); }
        return rep(201, '');
      }
      return rep(200, {});
    } },
  };
  vm.createContext(ctx);
  vm.runInContext(source, ctx);
  // Chaque passage réel repart d'une mémoire vide
  w.passer = (minutes = 1) => { w.t += minutes * 60e3; vm.runInContext('patients_ = null; alertePerdue_ = ""; relever();', ctx); };
  w.faire = (code) => vm.runInContext(code, ctx);
  return w;
}
const mail = (x = {}) => ({ date: LUNDI_10H, ...x });
const entete = (n) => [['Nom', 'Prénom', 'Date de naissance', 'Téléphone fixe', 'E-mail'], ...Array.from({ length: n }, (_, i) => ['A' + i, 'B', '', '06' + String(i).padStart(8, '0'), ''])];
const exportClic = (n, plus = [], version = 1, abimer = (t) => t) => {
  const lignes = [...Array.from({ length: n }, (_, i) => ['N' + i, 'P', '', '', '06' + String(i).padStart(8, '0'), '']), ...plus.map(([a, b, fixe, portable]) => [a, b, '', portable, fixe, ''])];
  const texte = abimer(JSON.stringify({ colonnes: ['Nom', 'Prénom', 'Date de naissance', 'Téléphone portable', 'Téléphone fixe', 'E-mail'], lignes }));
  return { getId: () => 'f', getLastUpdated: () => new Date(LUNDI_10H + version), getBlob: () => ({ getDataAsString: () => texte }) };
};
const cas = {
  'message normal : un seul envoi, patient retrouvé, HTML échappé': () => {
    const w = monde({ mails: { a: mail() } }); w.passer(); w.passer(); w.passer();
    assert.equal(w.envois.length, 1);
    assert.match(w.envois[0], /TEST SCRIPT/); assert.match(w.envois[0], /<b>Je voudrais<\/b> &lt;un&gt; rdv &amp; vite/);
    assert.match(w.envois[0], /DUPONT Marie \/ DUPONT Léo/); assert.match(w.envois[0], /0655555555/);
    assert.equal(w.journal.at(-1)[4], 'texte'); assert.equal(JSON.parse(w.props.m_a).r, undefined);
  },
  'audio reçu en base64': () => { const w = monde({ mails: { a: mail() }, base64: true }); w.passer(); assert.equal(w.envois.length, 1); },
  'numéro masqué': () => { const w = monde({ mails: { a: mail({ sujet: 'Message vocal déposé par un numéro masqué' }) } }); w.passer(); assert.match(w.envois[0], /Numéro masqué/); },
  'vide deux fois et court : écarté de Telegram, gardé au journal': () => {
    const w = monde({ mails: { a: mail() }, voxtral: () => ' ... ' }); w.passer(); w.passer();
    assert.equal(w.appels.voxtral, 2); assert.equal(w.appels.openai, 0); assert.equal(w.envois.length, 0);
    assert.equal(w.journal.length, 2); assert.equal(w.journal[1][4], 'vide'); assert.equal(w.journal[1][7], '0655555555'); assert.equal(JSON.parse(w.props.m_a).e, 'fait');
  },
  'vide deux fois mais long : écarté aussi ; 2e passage en erreur : envoyé quand même': () => {
    let w = monde({ mails: { a: mail() }, voxtral: () => 'Thank you.', duree: 48 }); w.passer(); assert.equal(w.envois.length, 0); assert.equal(w.journal.at(-1)[4], 'vide');
    w = monde({ mails: { a: mail() }, voxtral: (x) => (x.appels.voxtral === 1 ? '' : 503) }); w.passer(); assert.equal(w.envois.length, 1);
  },
  'sans contenu : écarté seulement si court à lire et à écouter': () => {
    const essai = (texte, duree, sansContenu = true, openai = () => 200) => { const w = monde({ mails: { a: mail() }, voxtral: () => texte, duree, sansContenu, openai }); w.passer(); assert.equal(w.journal.length, 2); return w; };
    const w = essai('Hello? What is it?', 7); assert.equal(w.envois.length, 0); assert.equal(w.journal[1][4], 'ecarte'); assert.equal(w.journal[1][12], 'Hello? What is it?');
    assert.equal(essai('Oui.', 30).envois.length, 1); assert.equal(essai('un deux trois quatre cinq six sept huit neuf', 7).envois.length, 1);
    assert.equal(essai('Vous pouvez me rappeler ?', 4, false).envois.length, 1); assert.equal(essai('Oui.', 4, true, () => 500).envois.length, 1);
    assert.equal(essai('Oui.', '').envois.length, 1);
  },
  'vide puis texte : le patient n’est pas perdu': () => {
    const w = monde({ mails: { a: mail() }, voxtral: (x) => (x.appels.voxtral === 1 ? '' : 'Bonjour') }); w.passer();
    assert.equal(w.journal.at(-1)[4], 'texte'); assert.match(w.journal.at(-1)[5], /2e passage/);
  },
  'Voxtral en panne puis rétabli': () => {
    const w = monde({ mails: { a: mail() }, voxtral: (x) => (x.appels.voxtral < 3 ? 503 : 'Bonjour') });
    w.passer(); w.passer(1); assert.equal(w.appels.voxtral, 1); w.passer(3); w.passer(3);
    assert.equal(w.envois.length, 1); assert.equal(w.journal.at(-1)[4], 'texte');
  },
  'Voxtral en panne durable : 4 essais puis publication': () => {
    const w = monde({ mails: { a: mail() }, voxtral: () => new Error('réseau') }); for (let i = 0; i < 8; i++) w.passer(3);
    assert.equal(w.alertes.length, 1); assert.equal(w.erreurs.length, 5); assert.equal(w.appels.voxtral, 4); assert.equal(w.envois.length, 1); assert.match(w.envois[0], /Transcription impossible/);
  },
  'IA en panne : texte brut conservé': () => {
    const w = monde({ mails: { a: mail() }, openai: () => 500 }); w.passer();
    assert.equal(w.alertes.length, 1); assert.match(w.alertes[0], /Résumé OpenAI/); assert.equal(w.appels.openai, 3); assert.match(w.envois[0], /Bonjour, je voudrais un rendez-vous/); assert.match(w.envois[0], /Résumé indisponible/);
  },
  'Telegram en panne : repris plus tard, sans retranscrire ni divulguer le jeton': () => {
    const w = monde({ mails: { a: mail() }, telegram: (x) => (x.t < LUNDI_10H + 60 * 60e3 ? new Error('https://api.telegram.org/botSECRET/') : 200) });
    let mailsGoogle = 0;
    for (let i = 0; i < 90; i++) try { w.passer(); } catch (e) { mailsGoogle++; assert.match(e.message, /Alerte Telegram impossible/); }
    assert.ok(mailsGoogle >= 1); assert.equal(w.envois.length, 1); assert.equal(w.appels.voxtral, 1); assert.ok(!w.logs.join().includes('SECRET'));
  },
  'Gmail en panne : erreur visible, message rattrapé ensuite': () => {
    const w = monde({ mails: { a: mail() }, gmail: (x) => { if (x.t < LUNDI_10H + 5 * 60e3) throw new Error('Gmail'); } });
    assert.throws(() => w.passer(), /Gmail/); w.passer(10); assert.equal(w.envois.length, 1);
  },
  'Gmail en panne durable : une alerte au 3e échec, puis fin de panne, dans ERROR Orange': () => {
    const w = monde({ mails: { a: mail() }, gmail: (x) => { if (x.t < LUNDI_10H + 60 * 60e3) throw new Error('Gmail <KO>'); } });
    w.props.TELEGRAM_ERREUR_TOKEN = 'ERR';
    for (let i = 0; i < 70; i++) try { w.passer(); } catch (e) { assert.match(e.message, /Gmail/); }
    assert.equal(w.alertes.length, 2); assert.match(w.alertes[0], /^ERR .*\n⚠️ Relevé des messages\nGmail &lt;KO&gt;/); assert.match(w.alertes[1], /refonctionne/);
    assert.equal(w.envois.length, 1); assert.ok(!w.envois[0].startsWith('ERR')); assert.equal(w.props.PANNE, undefined);
  },
  'script arrêté 3 jours : tout est rattrapé, dans l’ordre': () => {
    const w = monde({ mails: { a: mail(), b: mail({ date: LUNDI_10H + 864e5, sujet: 'par le 01 02 03 04 05' }) } }); w.passer(3 * 1440);
    assert.equal(w.envois.length, 2); assert.match(w.envois[1], /0102030405/);
  },
  'messages antérieurs à l’installation ignorés': () => { const w = monde({ mails: { a: mail({ date: LUNDI_10H - 864e5 }) } }); w.passer(); assert.equal(w.envois.length, 0); },
  'mail sans audio': () => { const w = monde({ mails: { a: mail({ sansAudio: true }) } }); w.passer(); assert.match(w.envois[0], /Transcription impossible/); },
  'un message en erreur ne bloque pas les autres': () => {
    const w = monde({ mails: { a: mail(), b: mail({ date: LUNDI_10H + 1 }) }, telegram: (x) => { x.k = (x.k || 0) + 1; return x.k === 1 ? 400 : 200; } });
    w.passer(); assert.equal(w.envois.length, 1); w.passer(4); assert.equal(w.envois.length, 2);
  },
  'très long message : propriété sous la limite': () => { const w = monde({ mails: { a: mail() }, openai: () => 500, voxtral: () => 'é'.repeat(9000) }); w.passer(); assert.equal(w.envois.length, 1); },
  'deux passages simultanés impossibles': () => { const w = monde({ mails: { a: mail() } }); w.verrou = false; w.passer(); assert.equal(w.envois.length, 0); },
  'horaires : chaque minute en semaine 8 h-20 h, sinon 15 min': () => {
    const w = monde(); const d = (s) => Date.parse(s + '+01:00');
    const ok = (s, il_y_a) => w.faire(`estLeMoment(new Date(${d(s)}), ${d(s) - il_y_a * 60e3})`);
    assert.equal(ok('2026-12-14T08:00:00', 1), true); assert.equal(ok('2026-12-14T19:59:00', 1), true);
    assert.equal(ok('2026-12-14T07:59:00', 1), false); assert.equal(ok('2026-12-14T20:00:00', 5), false);
    assert.equal(ok('2026-12-14T23:00:00', 15), true); assert.equal(ok('2026-12-19T10:00:00', 5), false); assert.equal(ok('2026-12-19T10:00:00', 15), true);
  },
  'installation : clés absentes signalées, déclencheur unique, 3 derniers rejoués une fois': () => {
    const w = monde({ mails: Object.fromEntries([1, 2, 3, 4].map((i) => ['m' + i, mail({ date: LUNDI_10H - i * 1e6 })])) });
    delete w.props.DEPUIS; delete w.props.OPENAI_API_KEY;
    assert.throws(() => w.faire('installer()'), /OPENAI_API_KEY/);
    w.props.OPENAI_API_KEY = 'o'; w.faire('installer()'); assert.equal(w.envois.length, 4);
    w.faire('installer()'); assert.equal(w.envois.length, 5); assert.equal(w.triggers.length, 1); assert.equal(w.triggers[0].n, 1);
    w.passer(); assert.equal(w.envois.length, 5);
  },
  'import des patients : une seule fois, 0 gardés, deux numéros, doublons, surplus retiré': () => {
    const w = monde(); w.patients = entete(1200); w.exports = [exportClic(1100, [['MARTIN', 'Zoé', '611111111 / 02 99 11 11 11', ''], ['BIS', 'Jo', '0611111111', '+33 7 22 22 22 22'], ['VIDE', 'X', '', '']])];
    w.passer(); w.passer(); w.passer();
    assert.equal(w.ecritures, 1); assert.equal(w.patients.length, 1 + 1100 + 3); assert.equal(w.envois.length, 1); assert.match(w.envois[0], /1103 numéros \(1200 avant\)/);
    const par = Object.fromEntries(w.patients.slice(1).map((l) => [l[3], l[0]]));
    assert.equal(par['0611111111'], 'MARTIN'); assert.equal(par['0299111111'], 'MARTIN'); assert.equal(par['0722222222'], 'BIS');
    assert.deepEqual(w.patients[0], ['Nom', 'Prénom', 'Date de naissance', 'Téléphone fixe', 'E-mail']);
    w.exports = [exportClic(1500, [], 2)]; w.passer(); assert.equal(w.patients.length, 1501); assert.equal(w.envois.length, 2);
  },
  'import refusé : export incomplet, illisible ou sans colonne, liste intacte, une alerte': () => {
    for (const x of [exportClic(500), exportClic(1300, [], 1, (t) => t.slice(0, -50)), exportClic(1300, [], 1, (t) => t.replace('E-mail', 'Courriel'))]) {
      const w = monde(); w.patients = entete(1200); const copie = JSON.stringify(w.patients); w.exports = [x];
      for (let i = 0; i < 6; i++) w.passer();
      assert.equal(JSON.stringify(w.patients), copie); assert.equal(w.ecritures, undefined); assert.equal(w.alertes.length, 1); assert.match(w.alertes[0], /ancienne liste est conservée/);
    }
  },
  'Google Drive en panne : les messages continuent, une alerte après 10 minutes': () => {
    const w = monde({ mails: { a: mail() } }); w.driveKo = true; for (let i = 0; i < 9; i++) w.passer();
    assert.equal(w.envois.length, 1); assert.equal(w.alertes.length, 0); w.passer(); w.passer(); assert.equal(w.alertes.length, 1);
    w.driveKo = false; w.passer(); assert.equal(w.props.IMPORT_PANNE, undefined);
  },
  'application : compteur, MP3 puis message, une seule fois, dans la copie de test': () => {
    const w = monde({ mails: { a: mail() } }); w.props.SUPABASE_SECRET_KEY = 'sb_secret_X'; w.passer(); w.passer();
    assert.deepEqual(w.supa, ['post /rest/v1/rpc/mailbox_increment', 'post /storage/v1/object/audio-files/test/a_0.mp3', 'get /rest/v1/messages_test', 'post /rest/v1/messages_test']);
    assert.equal(w.lignes.length, 1); assert.equal(w.lignes[0].audio_path, 'audio-files/test/a_0.mp3'); assert.equal(w.lignes[0].name, 'DUPONT Marie / DUPONT Léo');
    assert.equal(w.lignes[0].phone, '0655555555'); assert.match(w.lignes[0].date, /^2026-12-14 10:00:00$/); assert.equal(w.envois.length, 1); assert.match(w.envois[0], /TEST SCRIPT/);
  },
  'application en production : vraie table, vrai compteur, sans en-tête de test': () => {
    const w = monde({ mails: { a: mail() } }); Object.assign(w.props, { SUPABASE_SECRET_KEY: 'sb_secret_X', MODE: 'prod' }); w.passer();
    assert.deepEqual(w.supa, ['post /rest/v1/rpc/mailbox_increment', 'post /storage/v1/object/audio-files/a_0.mp3', 'get /rest/v1/messages', 'post /rest/v1/messages']);
    assert.ok(!/TEST SCRIPT/.test(w.envois[0]));
  },
  'application : message vide compté mais rien de publié ni envoyé': () => {
    const w = monde({ mails: { a: mail() }, voxtral: () => '' }); w.props.SUPABASE_SECRET_KEY = 'sb_secret_X'; w.passer();
    assert.deepEqual(w.supa, ['post /rest/v1/rpc/mailbox_increment']); assert.equal(w.envois.length, 0);
  },
  'application : coupure après insertion, pas de doublon ni de double comptage': () => {
    const w = monde({ mails: { a: mail() } }); w.props.SUPABASE_SECRET_KEY = 'sb_secret_X'; w.couperApresInsertion = true; w.passer(); w.passer(5);
    assert.equal(w.lignes.length, 1); assert.equal(w.compte, 1); assert.equal(w.envois.length, 1); assert.equal(w.appels.voxtral, 1);
  },
  'application en panne : Telegram attend, alerte au 3e essai, puis rattrapage': () => {
    const w = monde({ mails: { a: mail() } }); w.props.SUPABASE_SECRET_KEY = 'sb_secret_X'; w.supabaseKo = true;
    for (let i = 0; i < 4; i++) w.passer(10);
    assert.equal(w.envois.length, 0); assert.equal(w.alertes.length, 1); assert.match(w.alertes[0], /Supabase a refusé/); assert.ok(!w.alertes[0].includes('sb_secret'));
    w.supabaseKo = false; w.passer(30); assert.equal(w.envois.length, 1); assert.equal(w.lignes.length, 1);
  },
  'compteur au-delà de 40 : rappel de vider la messagerie': () => {
    const w = monde({ mails: { a: mail() } }); w.props.SUPABASE_SECRET_KEY = 'sb_secret_X'; w.compte = 41; w.passer();
    assert.equal(w.envois.length, 2); assert.match(w.envois[0], /42 \/ 50/);
  },
  'rejeu vers la copie de test : une fois, sans Telegram, sans doublon avec le relevé': () => {
    const w = monde({ mails: { a: mail({ date: LUNDI_10H - 864e5 }), b: mail({ date: LUNDI_10H - 3600e3 }), c: mail({ date: LUNDI_10H + 30e3 }) } });
    w.props.DEPUIS = String(LUNDI_10H - 60e3); w.props.SUPABASE_SECRET_KEY = 'sb_secret_X'; w.faire("CONFIG.REJOUER_DEPUIS = '2026-12-13'");
    w.passer(); w.passer(); w.passer();
    assert.deepEqual(w.lignes.map((l) => l.audio_path).sort(), ['audio-files/test/a_0.mp3', 'audio-files/test/b_0.mp3', 'audio-files/test/c_0.mp3']);
    assert.equal(w.envois.length, 2); assert.match(w.envois[1], /Rejeu terminé/); assert.equal(w.props.REJEU_FINI, '2026-12-13');
    assert.ok(w.journal.some((l) => /rejoué/.test(l[5]))); w.passer(); assert.equal(w.lignes.length, 3); assert.equal(w.compte, 3);
    w.props.MODE = 'prod'; delete w.props.REJEU_FINI; w.passer(); assert.equal(w.lignes.length, 3);
  },
  'suivi quotidien et nettoyage': () => {
    const w = monde({ mails: { a: mail() } }); w.passer(); w.passer(1440); assert.equal(w.suivi.at(-1)[1], 1);
    w.passer(9 * 1440); assert.equal(w.props.m_a, undefined); assert.equal(w.envois.length, 1);
  },
};
let ko = 0;
for (const [nom, f] of Object.entries(cas)) {
  try { f(); console.log('ok  ', nom); } catch (e) { ko++; console.log('ÉCHEC', nom, '\n', e.stack.split('\n').slice(0, 4).join('\n')); }
}
console.log(`${Object.keys(cas).length - ko}/${Object.keys(cas).length}`);
process.exit(ko ? 1 : 0);
