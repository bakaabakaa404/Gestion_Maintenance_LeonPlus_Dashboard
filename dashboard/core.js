/* Maintenance dashboard core: workbook parsing, KPI computation, demo data.
 * Pure logic, no DOM. Works in the browser (window.GMCore) and in Node (require).
 * Dates are handled as Excel serial day numbers (days since 1899-12-30), like the source workbook.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GMCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // ---------- text & value helpers ----------
  const norm = (s) =>
    (s == null ? '' : String(s))
      .replace(/[œŒ]/g, 'oe')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();

  const str = (v) => (v == null ? '' : String(v).trim());
  const yes = (v) => v === true || v === 1 || /^(oui|yes|vrai|true|x|1|ok)$/i.test(str(v));

  const num = (v) => {
    if (v == null || v === '') return null;
    if (typeof v === 'number') return isFinite(v) ? v : null;
    const s = String(v).replace(/\s/g, '').replace(',', '.').replace(/[^0-9.\-]/g, '');
    if (!s) return null;
    const n = parseFloat(s);
    return isFinite(n) ? n : null;
  };

  const DAY_MS = 86400000;
  const serialFromUTC = (ms) => Math.floor(ms / DAY_MS) + 25569;
  const utcFromSerial = (s) => (s - 25569) * DAY_MS;

  const toSerial = (v) => {
    if (v == null || v === '') return null;
    if (typeof v === 'number') return v > 0 ? Math.floor(v) : null;
    if (v instanceof Date && !isNaN(v)) return serialFromUTC(Date.UTC(v.getFullYear(), v.getMonth(), v.getDate()));
    const s = String(v).trim();
    let m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})/);
    if (m) {
      let y = +m[3];
      if (y < 100) y += 2000;
      return serialFromUTC(Date.UTC(y, +m[2] - 1, +m[1]));
    }
    m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return serialFromUTC(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return null;
  };

  const toTime = (v) => {
    if (v == null || v === '') return null;
    if (typeof v === 'number') return v - Math.floor(v);
    if (v instanceof Date && !isNaN(v)) return (v.getHours() * 60 + v.getMinutes()) / 1440;
    const m = String(v).trim().match(/^(\d{1,2})[:hH](\d{2})/);
    return m ? (+m[1] * 60 + +m[2]) / 1440 : null;
  };

  const todaySerial = () => {
    const d = new Date();
    return serialFromUTC(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  };

  const addMonths = (serial, n) => {
    const d = new Date(utcFromSerial(serial));
    const day = d.getUTCDate();
    const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1));
    const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
    t.setUTCDate(Math.min(day, last));
    return serialFromUTC(t.getTime());
  };

  const fmtDate = (s) => {
    if (s == null) return '';
    const d = new Date(utcFromSerial(s));
    const p = (x) => String(x).padStart(2, '0');
    return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
  };

  const monthKey = (s) => {
    const d = new Date(utcFromSerial(s));
    return d.getUTCFullYear() * 12 + d.getUTCMonth();
  };
  const MONTHS_FR = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const monthLabel = (k) => `${MONTHS_FR[k % 12]} ${String(Math.floor(k / 12)).slice(2)}`;
  const monthStart = (k) => serialFromUTC(Date.UTC(Math.floor(k / 12), k % 12, 1));

  // ---------- schema (French headers of the SAMQ template + Leon extensions) ----------
  // [key, export label, aliases]. Aliases are matched on normalized headers: exact first,
  // then "starts with" for multi-word aliases. Column order in the file does not matter.
  const SCHEMA = {
    equipements: {
      sheet: '04_Equipements',
      must: ['code', 'name'],
      fields: [
        ['code', 'Code équipement', ['code equipement', 'code']],
        ['name', 'Désignation', ['designation', 'nom de l equipement', 'nom']],
        ['model', 'Modèle', ['modele', 'type d appareil']],
        ['serial', 'N° de série', ['n de serie', 'no de serie', 'numero de serie', 'serie']],
        ['family', 'Famille technique', ['famille technique']],
        ['zone', 'Zone / service', ['zone', 'zone service', 'zone ou atelier', 'service']],
        ['line', 'Ligne / salle', ['ligne de production', 'ligne salle', 'salle', 'ligne']],
        ['maker', 'Fabricant', ['fabricant']],
        ['ref', 'Référence', ['reference']],
        ['commissioned', 'Date de mise en service', ['date de mise en service']],
        ['crit', 'Criticité', ['criticite']],
        ['hours', 'Heures de fonctionnement (compteur)', ['heures de fonctionnement']],
        ['resp', 'Responsable', ['responsable']],
        ['status', "Statut de l'équipement", ['statut de l equipement', 'statut']],
        ['hpd', "Temps d'ouverture planifié (h/jour)", ['temps d ouverture planifie', 'temps d ouverture']],
        ['lastService', 'Date dernière maintenance annuelle', ['date derniere maintenance annuelle', 'derniere maintenance annuelle']],
      ],
    },
    pannes: {
      sheet: '02_Registre_Pannes',
      must: ['date', 'code', 'cause'],
      fields: [
        ['id', 'ID panne', ['id panne', 'id']],
        ['date', 'Date de panne', ['date de panne', 'date']],
        ['start', 'Heure de début', ['heure de debut']],
        ['end', 'Heure de remise en service', ['heure de remise en service']],
        ['code', 'Code équipement', ['code equipement', 'code']],
        ['name', "Nom de l'équipement", ['nom de l equipement', 'designation']],
        ['zone', 'Zone ou service', ['zone ou atelier', 'zone ou service', 'zone', 'service']],
        ['line', 'Ligne / salle', ['ligne de production', 'ligne salle', 'salle']],
        ['desc', 'Description de la panne', ['description de la panne', 'description']],
        ['cause', 'Cause de panne', ['cause de panne', 'cause']],
        ['family', 'Famille de panne (sous-ensemble)', ['famille de panne', 'sous ensemble']],
        ['type', "Type d'intervention", ['type d intervention']],
        ['downtime', "Temps d'arrêt (h)", ['temps d arret']],
        ['repair', 'Temps de réparation (h)', ['temps de reparation']],
        ['resp', "Responsable de l'intervention", ['responsable de l intervention', 'responsable', 'technicien']],
        ['comment', 'Commentaire', ['commentaire', 'commentaires']],
        ['restoreDate', 'Date de remise en service (si arrêt ≥ 24 h)', ['date de remise en service']],
        ['include', 'Inclure dans les KPI', ['inclure dans les kpi']],
        ['alarm', 'Code alarme', ['code alarme', 'alarme', 'code erreur']],
        ['part', 'Référence composant', ['reference composant', 'composant', 'reference piece']],
        ['partQty', 'Quantité de pièces', ['quantite de pieces', 'quantite']],
        ['axe', 'Axe de détection', ['axe de detection', 'axe']],
        ['status', 'Statut de la panne', ['statut de la panne', 'statut']],
        ['steps', 'Étapes de diagnostic réalisées', ['etapes de diagnostic']],
        ['recal', 'Recalibration effectuée', ['recalibration effectuee', 'recalibration']],
        ['autotest', 'Autotest final OK', ['autotest final ok', 'autotest final', 'autotest']],
      ],
    },
    interventions: {
      sheet: '03_Historique_Interventions',
      must: ['date', 'code', 'type'],
      fields: [
        ['id', 'ID intervention', ['id intervention', 'id']],
        ['date', 'Date', ['date', 'date d intervention']],
        ['code', 'Code équipement', ['code equipement', 'code']],
        ['type', "Type d'intervention", ['type d intervention', 'type de maintenance']],
        ['desc', 'Description des travaux', ['description des travaux', 'description']],
        ['cause', 'Cause identifiée', ['cause identifiee', 'cause']],
        ['action', 'Action réalisée', ['action realisee']],
        ['tech', 'Technicien', ['technicien', 'responsable']],
        ['dur', 'Durée de travail (h)', ['duree de travail']],
        ['downtime', "Temps d'arrêt associé (h)", ['temps d arret associe', 'temps d arret']],
        ['parts', 'Pièces de rechange utilisées', ['pieces de rechange utilisees', 'pieces de rechange', 'pieces']],
        ['partRef', 'Référence pièce', ['reference piece', 'reference composant', 'ref piece']],
        ['costMO', "Coût de main-d'œuvre", ['cout de main d oeuvre']],
        ['costParts', 'Coût des pièces', ['cout des pieces']],
        ['costTotal', 'Coût total', ['cout total']],
        ['status', 'Statut', ['statut']],
        ['comment', 'Commentaires', ['commentaires', 'commentaire']],
        ['costOther', 'Autres coûts (sous-traitance…)', ['autres couts']],
        ['panneRef', 'Réf. panne (optionnel)', ['ref panne']],
        ['name', 'Désignation équipement', ['designation equipement', 'designation']],
        ['zone', 'Zone', ['zone', 'service']],
      ],
    },
    preventif: {
      sheet: '05_Plan_Preventif',
      must: ['code', 'due'],
      fields: [
        ['id', 'ID tâche', ['id tache', 'id']],
        ['code', 'Code équipement', ['code equipement', 'code']],
        ['name', 'Désignation', ['designation']],
        ['op', 'Opération de maintenance', ['operation de maintenance', 'operation']],
        ['freq', 'Fréquence', ['frequence']],
        ['last', 'Dernière réalisation', ['derniere realisation']],
        ['due', 'Prochaine échéance', ['prochaine echeance', 'echeance']],
        ['dur', 'Durée prévue (h)', ['duree prevue']],
        ['resp', 'Responsable', ['responsable']],
        ['done', 'Date de réalisation effective', ['date de realisation effective', 'date de realisation']],
        ['status', 'Statut', ['statut']],
        ['comment', 'Commentaire', ['commentaire', 'commentaires']],
        ['zone', 'Zone', ['zone', 'service']],
      ],
    },
    ot: {
      sheet: '06_Ordres_Travail',
      must: ['id', 'planned'],
      fields: [
        ['id', 'Numéro OT', ['numero ot', 'n ot', 'ot']],
        ['created', 'Date de création', ['date de creation']],
        ['code', 'Code équipement', ['code equipement', 'code']],
        ['desc', 'Description du travail', ['description du travail', 'description']],
        ['prio', 'Priorité', ['priorite']],
        ['type', 'Type de maintenance', ['type de maintenance']],
        ['resp', 'Responsable', ['responsable']],
        ['planned', 'Date prévue', ['date prevue']],
        ['closed', 'Date de clôture', ['date de cloture']],
        ['estH', 'Temps estimé (h)', ['temps estime']],
        ['realH', 'Temps réel (h)', ['temps reel']],
        ['estCost', 'Coût estimé', ['cout estime']],
        ['realCost', 'Coût réel', ['cout reel']],
        ['status', 'Statut', ['statut']],
        ['comment', 'Commentaires', ['commentaires', 'commentaire']],
        ['late', 'En retard ?', ['en retard']],
        ['zone', 'Zone', ['zone', 'service']],
        ['panneRef', 'Réf. panne', ['ref panne']],
      ],
    },
    clients: {
      sheet: '12_Clients',
      must: ['name', 'city'],
      fields: [
        ['name', 'Nom du client', ['nom du client', 'raison sociale', 'client']],
        ['city', 'Ville', ['ville', 'gouvernorat']],
        ['contact', 'Interlocuteur', ['interlocuteur', 'contact']],
        ['phone', 'Téléphone', ['telephone']],
        ['email', 'E-mail', ['e mail', 'email', 'courriel']],
        ['contract', 'Type de contrat', ['type de contrat', 'contrat']],
        ['contractEnd', 'Fin du contrat', ['fin du contrat', 'fin de contrat']],
        ['notes', 'Remarques', ['remarques', 'notes']],
      ],
    },
    services: {
      sheet: '09_Services',
      must: ['name', 'site'],
      fields: [
        ['name', 'Nom du service', ['nom du service']],
        ['client', 'Client', ['client', 'nom du client']],
        ['site', 'Établissement / site', ['etablissement site', 'etablissement', 'site', 'hopital']],
        ['chef', 'Responsable du service', ['responsable du service', 'chef de service']],
        ['phone', 'Téléphone / poste', ['telephone poste', 'telephone', 'poste']],
        ['email', 'E-mail', ['e mail', 'email', 'courriel']],
        ['notes', 'Remarques', ['remarques', 'notes']],
      ],
    },
    equipe: {
      sheet: '10_Equipe',
      must: ['name', 'role'],
      fields: [
        ['name', 'Intitulé', ['intitule', 'nom et prenom', 'nom complet', 'intervenant']],
        ['role', 'Fonction', ['fonction', 'role', 'poste occupe']],
        ['habil', 'Habilitation Löwenstein', ['habilitation lowenstein', 'habilitation']],
        ['habilEnd', "Fin de validité de l'habilitation", ['fin de validite', 'validite habilitation']],
        ['phone', 'Téléphone', ['telephone']],
        ['email', 'E-mail', ['e mail', 'email', 'courriel']],
        ['active', 'Actif', ['actif', 'active']],
      ],
    },
    pieces: {
      sheet: '11_Pieces',
      must: ['ref', 'stock'],
      fields: [
        ['ref', 'Référence', ['reference piece', 'reference', 'ref']],
        ['name', 'Désignation', ['designation', 'libelle']],
        ['category', 'Catégorie', ['categorie', 'famille']],
        ['models', 'Modèles compatibles', ['modeles compatibles', 'modeles']],
        ['price', 'Prix unitaire', ['prix unitaire', 'prix']],
        ['stock', 'Stock disponible', ['stock disponible', 'stock', 'quantite en stock']],
        ['stockMin', 'Stock minimum', ['stock minimum', 'stock mini', 'seuil']],
        ['supplier', 'Fournisseur', ['fournisseur']],
      ],
    },
  };

  const KPI_DEFS = [
    { key: 'pannes', label: 'Nombre de pannes', match: 'nombre total de pannes', unit: 'pannes', higher: false, obj: 110, thr: 130 },
    { key: 'dispo', label: 'Disponibilité technique', match: 'disponibilite technique', unit: '%', higher: true, obj: 0.995, thr: 0.99 },
    { key: 'prev', label: 'Taux de réalisation du préventif', match: 'taux de realisation du preventif', unit: '%', higher: true, obj: 0.95, thr: 0.85 },
    { key: 'mtbf', label: 'MTBF', match: 'mtbf', unit: 'h', higher: true, obj: 550, thr: 450 },
    { key: 'mttr', label: 'MTTR', match: 'mttr', unit: 'h', higher: false, obj: 2, thr: 2.5 },
    { key: 'arret', label: "Temps d'arrêt total", match: 'temps d arret total', unit: 'h', higher: false, obj: 450, thr: 600 },
    { key: 'cout', label: 'Coût total de maintenance', match: 'cout total de maintenance', unit: 'devise', higher: false, obj: 450000, thr: 550000 },
    { key: 'otRetard', label: 'OT en retard', match: 'ot en retard', unit: 'OT', higher: false, obj: 0, thr: 3 },
  ];

  // ---------- workbook parsing ----------
  function matchHeaders(headerRow, fields) {
    const hs = headerRow.map(norm);
    const used = new Set();
    const map = {};
    for (const pass of [0, 1]) {
      for (const [key, , aliases] of fields) {
        if (key in map) continue;
        for (const a of aliases) {
          const na = norm(a);
          const idx = hs.findIndex(
            (h, i) => h && !used.has(i) && (pass === 0 ? h === na : na.includes(' ') && h.startsWith(na))
          );
          if (idx >= 0) {
            map[key] = idx;
            used.add(idx);
            break;
          }
        }
      }
    }
    return map;
  }

  function sheetRows(XLSX, ws) {
    return XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null, blankrows: true });
  }

  function parseWorkbook(XLSX, wb) {
    const report = { tables: {}, warnings: [], sheets: wb.SheetNames.slice() };
    const rowsBySheet = {};
    for (const name of wb.SheetNames) rowsBySheet[name] = sheetRows(XLSX, wb.Sheets[name]);

    const found = {};
    for (const [tkey, def] of Object.entries(SCHEMA)) {
      let best = null;
      for (const name of wb.SheetNames) {
        const rows = rowsBySheet[name];
        for (let r = 0; r < Math.min(rows.length, 20); r++) {
          const row = rows[r] || [];
          const map = matchHeaders(row, def.fields);
          if (!def.must.every((k) => k in map)) continue;
          const score = Object.keys(map).length;
          if (!best || score > best.score) best = { sheet: name, headerRow: r, map, score };
        }
      }
      if (best) found[tkey] = best;
    }
    // A sheet can host only one table: keep the best-scoring claim.
    const bySheet = {};
    for (const [t, f] of Object.entries(found)) {
      if (!bySheet[f.sheet] || bySheet[f.sheet].score < f.score) bySheet[f.sheet] = { t, score: f.score };
    }
    for (const [t, f] of Object.entries(found)) if (bySheet[f.sheet].t !== t) delete found[t];

    const raw = {};
    for (const tkey of Object.keys(SCHEMA)) {
      const f = found[tkey];
      raw[tkey] = [];
      if (!f) {
        report.tables[tkey] = null;
        continue;
      }
      const rows = rowsBySheet[f.sheet];
      for (let r = f.headerRow + 1; r < rows.length; r++) {
        const row = rows[r] || [];
        const o = {};
        let any = false;
        for (const [k, idx] of Object.entries(f.map)) {
          const v = row[idx];
          o[k] = v === '' ? null : v;
          if (o[k] != null) any = true;
        }
        if (any) raw[tkey].push(o);
      }
      const labels = SCHEMA[tkey].fields.filter(([k]) => k in f.map).map(([, l]) => l);
      const missing = SCHEMA[tkey].fields.filter(([k]) => !(k in f.map)).map(([, l]) => l);
      report.tables[tkey] = { sheet: f.sheet, headerRow: f.headerRow + 1, columns: labels, missing };
    }

    const assigned = new Set(Object.values(found).map((f) => f.sheet));
    const params = parseParams(wb.SheetNames.filter((n) => !assigned.has(n)).map((n) => rowsBySheet[n]));
    const data = normalizeData(raw, params);
    for (const t of Object.keys(SCHEMA)) {
      if (report.tables[t]) report.tables[t].rows = data[t].length;
    }
    if (!report.tables.pannes) report.warnings.push('Aucun registre des pannes reconnu : les KPI de pannes seront vides.');
    if (!report.tables.equipements)
      report.warnings.push('Aucune liste des équipements reconnue : MTBF et disponibilité ne peuvent pas être calculés.');
    return { data, report };
  }

  function parseParams(sheets) {
    const p = { joursSem: 6, devise: 'MAD', refDate: null, inclPrev: false, rate: null, targets: {} };
    const rightOf = (row, i, pred) => {
      for (let j = i + 1; j < row.length; j++) if (row[j] != null && row[j] !== '' && pred(row[j])) return row[j];
      return null;
    };
    for (const rows of sheets) {
      for (const row of rows) {
        if (!row) continue;
        for (let i = 0; i < row.length; i++) {
          const n = norm(row[i]);
          if (!n) continue;
          if (n.startsWith('jours d exploitation par semaine')) {
            const v = num(rightOf(row, i, (x) => num(x) != null));
            if (v) p.joursSem = v;
          } else if (n === 'devise') {
            const v = rightOf(row, i, (x) => typeof x === 'string' && x.length <= 6);
            if (v) p.devise = str(v);
          } else if (n === 'date de reference') {
            const v = rightOf(row, i, (x) => toSerial(x) != null && (typeof x !== 'number' || x > 30000));
            if (v != null) p.refDate = toSerial(v);
          } else if (n.startsWith('taux horaire')) {
            const v = num(rightOf(row, i, (x) => num(x) != null));
            if (v != null) p.rate = v;
          } else if (n.startsWith('arrets preventifs inclus')) {
            const v = rightOf(row, i, (x) => /^(oui|non)$/i.test(str(x)));
            if (v) p.inclPrev = /oui/i.test(v);
          } else {
            const def = KPI_DEFS.find((d) => n === d.match || n === norm(d.label));
            if (def && !p.targets[def.key]) {
              const nums = row.slice(i + 1).map(num).filter((x) => x != null);
              const sens = row.slice(i + 1).map(norm).find((x) => x.startsWith('plus haut') || x.startsWith('plus bas'));
              if (nums.length >= 2) {
                p.targets[def.key] = { obj: nums[0], thr: nums[1], higher: sens ? sens.startsWith('plus haut') : def.higher };
              }
            }
          }
        }
      }
    }
    return p;
  }

  function normalizeData(raw, params) {
    const equipements = raw.equipements
      .map((r) => ({
        code: str(r.code),
        name: str(r.name),
        model: str(r.model),
        serial: str(r.serial),
        family: str(r.family),
        zone: str(r.zone),
        line: str(r.line),
        maker: str(r.maker),
        ref: str(r.ref),
        commissioned: toSerial(r.commissioned),
        crit: str(r.crit),
        hours: num(r.hours),
        resp: str(r.resp),
        status: str(r.status),
        hpd: num(r.hpd),
        lastService: toSerial(r.lastService),
      }))
      .filter((e) => e.code);
    const eqBy = Object.fromEntries(equipements.map((e) => [e.code, e]));

    const pannes = raw.pannes
      .map((r) => {
        const date = toSerial(r.date);
        const start = toTime(r.start);
        const end = toTime(r.end);
        let downtime = num(r.downtime);
        if (downtime == null && date != null && start != null && end != null) {
          const restore = toSerial(r.restoreDate);
          const h = restore != null ? (restore + end - (date + start)) * 24 : (((end - start) % 1) + 1) % 1 * 24;
          downtime = Math.round(Math.max(0, h) * 100) / 100;
        }
        const code = str(r.code);
        const eq = eqBy[code];
        return {
          id: str(r.id),
          date,
          start,
          end,
          code,
          name: str(r.name) || (eq ? eq.name : ''),
          zone: str(r.zone) || (eq ? eq.zone : ''),
          line: str(r.line),
          desc: str(r.desc),
          cause: str(r.cause),
          family: str(r.family),
          type: str(r.type),
          downtime,
          repair: num(r.repair),
          resp: str(r.resp),
          comment: str(r.comment),
          include: norm(r.include) !== 'non',
          alarm: str(r.alarm),
          part: str(r.part),
          partQty: num(r.partQty),
          axe: str(r.axe),
          status: str(r.status),
          steps: str(r.steps),
          recal: yes(r.recal),
          autotest: yes(r.autotest),
        };
      })
      .filter((p) => p.date != null && p.code);

    const interventions = raw.interventions
      .map((r) => {
        const code = str(r.code);
        const eq = eqBy[code];
        const costMO = num(r.costMO);
        const costParts = num(r.costParts);
        const costOther = num(r.costOther);
        let costTotal = num(r.costTotal);
        if (costTotal == null && (costMO != null || costParts != null || costOther != null))
          costTotal = (costMO || 0) + (costParts || 0) + (costOther || 0);
        return {
          id: str(r.id),
          date: toSerial(r.date),
          code,
          type: str(r.type),
          desc: str(r.desc),
          cause: str(r.cause),
          action: str(r.action),
          tech: str(r.tech),
          dur: num(r.dur),
          downtime: num(r.downtime),
          parts: str(r.parts),
          partRef: str(r.partRef),
          costMO,
          costParts,
          costOther,
          costTotal,
          status: str(r.status),
          panneRef: str(r.panneRef),
          name: str(r.name) || (eq ? eq.name : ''),
          zone: str(r.zone) || (eq ? eq.zone : ''),
        };
      })
      .filter((i) => i.date != null && (i.code || i.type));

    const preventif = raw.preventif
      .map((r) => {
        const code = str(r.code);
        const eq = eqBy[code];
        return {
          id: str(r.id),
          code,
          name: str(r.name) || (eq ? eq.name : ''),
          op: str(r.op),
          freq: str(r.freq),
          last: toSerial(r.last),
          due: toSerial(r.due),
          dur: num(r.dur),
          resp: str(r.resp),
          done: toSerial(r.done),
          status: str(r.status),
          zone: str(r.zone) || (eq ? eq.zone : ''),
        };
      })
      .filter((t) => t.code && (t.due != null || t.op));

    const ot = raw.ot
      .map((r) => {
        const code = str(r.code);
        const eq = eqBy[code];
        return {
          id: str(r.id),
          created: toSerial(r.created),
          code,
          desc: str(r.desc),
          prio: str(r.prio),
          type: str(r.type),
          resp: str(r.resp),
          planned: toSerial(r.planned),
          closed: toSerial(r.closed),
          estH: num(r.estH),
          realH: num(r.realH),
          estCost: num(r.estCost),
          realCost: num(r.realCost),
          status: str(r.status),
          zone: str(r.zone) || (eq ? eq.zone : ''),
          panneRef: str(r.panneRef),
        };
      })
      .filter((o) => o.id && (o.created != null || o.code));

    const services = (raw.services || [])
      .map((r) => ({ name: str(r.name), client: str(r.client), site: str(r.site), chef: str(r.chef), phone: str(r.phone), email: str(r.email), notes: str(r.notes) }))
      .filter((x) => x.name);
    const equipe = (raw.equipe || [])
      .map((r) => ({
        name: str(r.name), role: str(r.role), habil: yes(r.habil), habilEnd: toSerial(r.habilEnd),
        phone: str(r.phone), email: str(r.email), active: r.active == null || str(r.active) === '' ? true : yes(r.active),
      }))
      .filter((x) => x.name);
    const pieces = (raw.pieces || [])
      .map((r) => ({
        ref: str(r.ref), name: str(r.name), category: str(r.category), models: str(r.models),
        price: num(r.price), stock: num(r.stock), stockMin: num(r.stockMin), supplier: str(r.supplier),
      }))
      .filter((x) => x.ref);

    const clients = (raw.clients || [])
      .map((r) => ({ name: str(r.name), city: str(r.city), contact: str(r.contact), phone: str(r.phone), email: str(r.email), contract: str(r.contract), contractEnd: toSerial(r.contractEnd), notes: str(r.notes) }))
      .filter((x) => x.name);

    return { equipements, pannes, interventions, preventif, ot, clients, services, equipe, pieces, params };
  }

  // ---------- Leon plus manufacturer service schedule (user manual rev. 3.11.18, ch. 13 & 16) ----------
  const isLeon = (e) => /\bleon\b/i.test(`${e.model} ${e.name} ${e.family}`);
  const ANNUAL_RE = /(annuel|annuelle|cst|stc|controle de securite|securite technique)/;

  function serviceInfo(e, data, ref) {
    if (!isLeon(e)) return null;
    let last = e.lastService;
    for (const t of data.preventif)
      if (t.code === e.code && t.done != null && ANNUAL_RE.test(norm(t.op)) && (last == null || t.done > last)) last = t.done;
    for (const i of data.interventions)
      if (i.code === e.code && ANNUAL_RE.test(norm(`${i.desc} ${i.action}`)) && norm(i.status) !== 'annulee' && (last == null || i.date > last))
        last = i.date;
    const nextAnnual = last != null ? addMonths(last, 12) : null;
    let annualState = 'unknown';
    if (nextAnnual != null) annualState = nextAnnual < ref ? 'late' : nextAnnual <= ref + 30 ? 'soon' : 'ok';

    let overhaul = null;
    if (e.commissioned != null) {
      let k = 1;
      while (addMonths(e.commissioned, 36 * k) < ref) k++;
      const date = addMonths(e.commissioned, 36 * k);
      const hoursNext = e.hours != null ? Math.floor(e.hours / 10000 + 1) * 10000 : null;
      overhaul = {
        date,
        kind: k % 2 === 0 ? '6 ans' : '3 ans',
        hoursNext,
        hoursKind: hoursNext != null ? (hoursNext % 20000 === 0 ? '6 ans / 20 000 h' : '3 ans / 10 000 h') : null,
        hoursLeft: hoursNext != null ? hoursNext - e.hours : null,
      };
    }
    return { lastAnnual: last, nextAnnual, annualState, overhaul };
  }

  /* Preventive maintenance reserved to technicians (user tasks such as water trap or filter changes are left out).
   * Sources: cahier des charges Medizin-Technik Service §4 (annual protocol) and the leon plus user manual
   * rev. 3.11.18, ch. 13 "Maintenance by authorised service technicians". The Service Manual itself is only
   * distributed to Löwenstein-authorised partners. */
  const ANNUAL_PROTOCOL = [
    { title: 'Avant l’intervention', items: ['STC initial : relever l’état réel de l’appareil (inspection, défauts existants)'] },
    { title: '1. Changement du kit de maintenance annuel', items: [
      'Membranes (valves inspiratoire / expiratoire, valve PEEP)',
      'Joints toriques',
      'Filtres bactériens / pneumatiques et filtre de ventilateur',
      'Valves',
      'Cellule O2 (si applicable)',
    ] },
    { title: '2. Calibration via le menu de service', items: [
      'Capteurs de pression',
      'Capteurs de débit inspiratoire et expiratoire',
      'Dosage des gaz (mélangeur de gaz frais)',
      'Cellule O2',
      'Mesure latérale des gaz (gaz d’étalonnage CO2 6 %, N2O 45 %, O2 45 %, desflurane 4 %)',
    ] },
    { title: '3. Contrôle qualité final', items: [
      'Test d’étanchéité du circuit (test système)',
      'Alarmes sonores et visuelles',
      'Batterie de secours',
      'Sécurité électrique DIN EN 62353 : terre ≤ 0,2 Ω, fuite ≤ 1,0 mA, isolement > 2 MΩ',
      'Sécurité mécanique : tuyaux de gaz, clavier, écran, bras, chariot et freins',
      'STC final et rapport de contrôle qualité signé (registre du dispositif médical)',
    ] },
  ];
  const REGULATOR_PROTOCOL = [
    { title: 'Détendeur haute pression', items: ['Inspection des dommages externes', 'Contrôle de fonctionnement et des pressions', 'Remplacement des pièces d’usure (révision 6 ans uniquement)'] },
  ];
  const PREV_OPS = [
    { op: 'Maintenance annuelle + STC (protocole en 3 étapes)', freq: '12 mois', dur: 4 },
    { op: 'Révision générale 3 ans / 10 000 h (inclut la maintenance annuelle)', freq: '36 mois', dur: 7 },
    { op: 'Révision générale 6 ans / 20 000 h (inclut les maintenances annuelle et 3 ans)', freq: '72 mois', dur: 9 },
    { op: 'Inspection du détendeur haute pression', freq: '12 mois', dur: 0.5 },
    { op: 'Remplacement et étalonnage de la cellule O2', freq: '', dur: 0.5 },
  ];
  function protocolFor(op) {
    const n = norm(op);
    if (/detendeur/.test(n)) return REGULATOR_PROTOCOL;
    if (/revision generale 6 ans|20 000 h|20000/.test(n))
      return ANNUAL_PROTOCOL.concat([{ title: 'Révision générale', items: ['Opérations de la maintenance 3 ans (Service Manual)', 'Opérations de la maintenance 6 ans (Service Manual)', 'Détendeur haute pression : remplacement des pièces d’usure'] }]);
    if (/revision generale|3 ans|10 000 h|10000/.test(n))
      return ANNUAL_PROTOCOL.concat([{ title: 'Révision générale', items: ['Opérations de la maintenance 3 ans (Service Manual)'] }]);
    if (/(annuel|annuelle|cst|stc|controle de securite)/.test(n)) return ANNUAL_PROTOCOL;
    if (/cellule o2/.test(n)) return [{ title: 'Cellule O2', items: ['Ventilation de 20 s puis arrêt, retrait du piège à eau', 'Remplacement de la cellule O2', 'Étalonnage et contrôle de la mesure O2'] }];
    return [{ title: 'Opération', items: ['Opération réalisée selon la gamme', 'Contrôle de fonctionnement après intervention'] }];
  }

  // Corrective maintenance: diagnostic tree of the cahier des charges §5
  const AXES = ['Autotest au démarrage', 'Panne de ventilation', 'Autre signalement'];
  const DIAG = {
    'Autotest au démarrage': {
      icon: 'monitor-check',
      intro: 'À chaque mise sous tension, l’anesthésiste lance l’autotest (≈ 5 min). Résultat « Test Not OK » : message d’erreur ou sous-ensemble défaillant signalé.',
      symptoms: ['Test d’étanchéité échoué (fuite)', 'Capteur hors tolérance', 'Étalonnage O2 / FiO2 refusé', 'Message d’erreur / code alarme', 'Sous-ensemble signalé défaillant'],
      steps: ['Message d’erreur relevé exactement', 'Manuel technique (Service Manual) consulté', 'Cause racine identifiée', 'Élément remplacé ou réparé'],
    },
    'Panne de ventilation': {
      icon: 'wind',
      intro: 'Dysfonctionnement de la fonction ventilatoire, pendant un test approfondi ou signalé par le service clinique.',
      symptoms: ['Absence d’insufflation', 'Perte de pression', 'Volume courant non atteint', 'Dérive de la PEP', 'Blocage du soufflet'],
      steps: ['Circuit patient et bloc compact vérifiés', 'Électrovannes proportionnelles et régulateurs de pression contrôlés', 'Capteurs de débit et cartes de commande du ventilateur testés', 'Pièce défectueuse remplacée'],
    },
    'Autre signalement': {
      icon: 'message-square-warning',
      intro: 'Anomalie signalée hors autotest et hors ventilation (écran, alimentation, mesure des gaz, utilisation…).',
      symptoms: ['Écran / IHM', 'Alimentation électrique ou batterie', 'Mesure des gaz', 'Alimentation en gaz', 'Mauvaise manipulation'],
      steps: ['Symptôme reproduit et vérifié', 'Cause identifiée', 'Correction effectuée'],
    },
  };
  const ROOT_CAUSES = ['Capteur hors tolérance', 'Fuite interne', 'Électrovanne bloquée', 'Défaut de carte électronique'];
  const CLOSE_CHECKS = ['Recalibration effectuée', 'Autotest complet OK'];

  const LEON_REFERENCE = {
    source: 'Cahier des charges Medizin-Technik Service (§4 et §5) et manuel utilisateur leon plus rév. 3.11.18, chap. 13 « Maintenance par des techniciens agréés »',
    intervals: [
      ['Tous les 12 mois', 'Maintenance annuelle : STC avant travaux, kit de maintenance, calibration système, STC de contrôle final', 'Technicien habilité'],
      ['Tous les 3 ans ou 10 000 h', 'Révision générale : maintenance annuelle + maintenance 3 ans', 'Technicien habilité'],
      ['Tous les 6 ans ou 20 000 h', 'Révision générale : maintenance annuelle + 3 ans + 6 ans', 'Technicien habilité'],
      ['Tous les 12 mois', 'Détendeur haute pression : inspection ; révision avec remplacement des pièces d’usure tous les 6 ans', 'Personnel qualifié'],
      ['Annuellement, ou en cas d’écart de mesure', 'Étalonnage de la mesure latérale des gaz et de la cellule O2', 'Technicien habilité'],
    ],
    calGas: [['CO2', '6 %', '± 0,06'], ['N2O', '45 %', '± 0,45'], ['O2', '45 %', '± 0,45'], ['Desflurane', '4 %', '± 0,04']],
    electrical: [['Résistance du conducteur de protection', '≤ 0,2 Ω'], ['Courant de fuite équivalent', '≤ 1,0 mA'], ['Résistance d’isolement (L + N / terre)', '> 2,0 MΩ']],
  };

  // ---------- computation ----------
  const TYPE_ALL = 'Tous';
  const isCorrectif = (t) => norm(t).startsWith('correctif');
  const isPlanned = (t) => {
    const n = norm(t);
    return n.startsWith('preventif') || n.startsWith('conditionnel');
  };
  const typeGroup = (t) => {
    const n = norm(t);
    if (n.startsWith('correctif')) return 'Correctif';
    if (n.startsWith('preventif')) return 'Préventif';
    if (n.startsWith('conditionnel') || n.startsWith('predictif')) return 'Conditionnel / Prédictif';
    return 'Autre';
  };
  const CRIT_ORDER = ['Critique', 'Élevée', 'Moyenne', 'Faible'];

  function kpiStatus(value, t) {
    if (value == null || !isFinite(value)) return 'na';
    if (t.higher) return value >= t.obj ? 'good' : value >= t.thr ? 'warn' : 'bad';
    return value <= t.obj ? 'good' : value <= t.thr ? 'warn' : 'bad';
  }

  function dataRange(data) {
    let min = null, max = null;
    const see = (s) => {
      if (s == null) return;
      if (min == null || s < min) min = s;
      if (max == null || s > max) max = s;
    };
    data.pannes.forEach((p) => see(p.date));
    data.interventions.forEach((i) => see(i.date));
    return { min, max };
  }

  function compute(data, f) {
    const P = data.params;
    const ref = f.ref != null ? f.ref : P.refDate != null ? P.refDate : todaySerial();
    const from = f.from;
    const to = f.to;
    const toEff = Math.min(to, ref);
    const days = Math.max(0, toEff - from + 1);
    const js = P.joursSem || 6;
    const type = f.type || TYPE_ALL;

    const eqBy = Object.fromEntries(data.equipements.map((e) => [e.code, e]));
    const eqOK = (e) =>
      (!f.eq || e.code === f.eq) &&
      (!f.zone || e.zone === f.zone) &&
      (!f.zones || f.zones.includes(e.zone)) &&
      (!f.crit || e.crit === f.crit) &&
      (!f.model || (e.model || e.name) === f.model);
    const recOK = (code, zone) => {
      if (f.eq && code !== f.eq) return false;
      const e = eqBy[code];
      if (f.zone && (zone || (e && e.zone)) !== f.zone) return false;
      if (f.zones && !f.zones.includes(e ? e.zone : zone)) return false;
      if (f.crit && (!e || e.crit !== f.crit)) return false;
      if (f.model && (!e || (e.model || e.name) !== f.model)) return false;
      return true;
    };
    const typeOK = (t) => type === TYPE_ALL || typeGroup(t) === type || t === type;
    const inP = (s) => s != null && s >= from && s <= to;

    const scopeEq = data.equipements.filter(eqOK);
    const activeEq = scopeEq.filter((e) => norm(e.status) !== 'reforme');
    const hpdSum = activeEq.reduce((a, e) => a + (e.hpd || 0), 0);

    const pannesOn = type === TYPE_ALL || type === 'Correctif';
    const pannesAll = data.pannes.filter((p) => pannesOn && inP(p.date) && recOK(p.code, p.zone));
    const pannes = pannesAll.filter((p) => p.include);
    const excluded = pannesAll.length - pannes.length;
    const interv = data.interventions.filter((i) => inP(i.date) && recOK(i.code, i.zone) && typeOK(i.type));
    const intervLive = interv.filter((i) => norm(i.status) !== 'annulee');
    const plannedStops = intervLive.filter((i) => isPlanned(i.type));

    const downP = pannes.reduce((a, p) => a + (p.downtime || 0), 0);
    const downPlan = plannedStops.reduce((a, i) => a + (i.downtime || 0), 0);
    const repairs = pannes.filter((p) => p.repair != null && p.repair >= 0);
    const mttr = repairs.length ? repairs.reduce((a, p) => a + p.repair, 0) / repairs.length : null;
    const open = hpdSum * days * js / 7;
    const run = Math.max(0, open - downP - downPlan);
    const hasEq = data.equipements.length > 0 && hpdSum > 0;
    const mtbf = hasEq && pannes.length ? run / pannes.length : null;
    const dispo = hasEq && run + downP > 0 ? (P.inclPrev ? run / (run + downP + downPlan) : run / (run + downP)) : null;

    const prevOn = type === TYPE_ALL || type === 'Préventif' || type === 'Conditionnel / Prédictif';
    const dueTasks = data.preventif.filter((t) => prevOn && t.due != null && t.due >= from && t.due <= toEff && recOK(t.code, t.zone));
    const doneTasks = dueTasks.filter((t) => t.done != null);
    const prevRate = dueTasks.length ? doneTasks.length / dueTasks.length : null;

    const cost = intervLive.reduce((a, i) => a + (i.costTotal || 0), 0);
    const otScope = data.ot.filter((o) => recOK(o.code, o.zone) && typeOK(o.type));
    const otOpen = otScope.filter((o) => !['cloture', 'annule'].includes(norm(o.status)));
    const otLate = otOpen.filter((o) => o.planned != null && o.planned < ref);

    const kv = {
      pannes: pannes.length,
      dispo,
      prev: prevRate,
      mtbf,
      mttr,
      arret: downP + downPlan,
      cout: cost,
      otRetard: otLate.length,
    };
    const kpis = KPI_DEFS.map((d) => {
      const t = Object.assign({ obj: d.obj, thr: d.thr, higher: d.higher }, P.targets[d.key] || {});
      return Object.assign({}, d, { value: kv[d.key], target: t, status: kpiStatus(kv[d.key], t) });
    });
    const details = {
      pannes: excluded ? `${excluded} exclue(s) des KPI` : `Sur ${days} jour(s) analysés`,
      dispo: hasEq ? `Arrêts sur pannes : ${round(downP, 1)} h` : 'Référentiel équipements requis',
      prev: `${doneTasks.length} réalisée(s) / ${dueTasks.length} due(s)`,
      mtbf: hasEq ? `Fonctionnement estimé : ${Math.round(run).toLocaleString('fr-FR')} h` : 'Référentiel équipements requis',
      mttr: `Sur ${repairs.length} réparation(s)`,
      arret: `Pannes ${round(downP, 1)} h · Planifié ${round(downPlan, 1)} h`,
      cout: 'Hors interventions annulées',
      otRetard: `Sur ${otOpen.length} OT ouvert(s)`,
    };
    kpis.forEach((k) => (k.detail = details[k.key]));

    // monthly series
    const months = [];
    if (days > 0) for (let k = monthKey(from); k <= monthKey(toEff); k++) months.push(k);
    const monthly = months.map((k) => {
      const ms = Math.max(from, monthStart(k));
      const me = Math.min(toEff, monthStart(k + 1) - 1);
      const d = Math.max(0, me - ms + 1);
      const mp = pannes.filter((p) => monthKey(p.date) === k);
      const down = mp.reduce((a, p) => a + (p.downtime || 0), 0);
      const plan = plannedStops.filter((i) => monthKey(i.date) === k).reduce((a, i) => a + (i.downtime || 0), 0);
      const o = hpdSum * d * js / 7;
      const r = Math.max(0, o - down - plan);
      const rep = mp.filter((p) => p.repair != null);
      return {
        key: k,
        label: monthLabel(k),
        pannes: mp.length,
        downtime: down,
        dispo: hasEq && r + down > 0 ? r / (r + down) : null,
        mttr: rep.length ? rep.reduce((a, p) => a + p.repair, 0) / rep.length : null,
      };
    });

    const groupSum = (rows, keyFn, valFn) => {
      const m = new Map();
      for (const r of rows) {
        const k = keyFn(r) || 'Non renseigné';
        m.set(k, (m.get(k) || 0) + valFn(r));
      }
      return [...m.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
    };

    const correctivePannes = pannes;
    const causes = groupSum(correctivePannes, (p) => p.cause, () => 1);
    const totalCauses = causes.reduce((a, c) => a + c.value, 0);
    let cum = 0;
    causes.forEach((c) => {
      cum += c.value;
      c.cumPct = totalCauses ? cum / totalCauses : 0;
      c.downtime = pannes.filter((p) => (p.cause || 'Non renseigné') === c.label).reduce((a, p) => a + (p.downtime || 0), 0);
    });

    const families = groupSum(pannes, (p) => p.family, () => 1);
    const eqLabel = (code) => {
      const e = eqBy[code];
      return e && (e.model || e.name) ? `${code} · ${e.model || e.name}` : code;
    };
    const downByEq = groupSum(pannes, (p) => eqLabel(p.code), (p) => p.downtime || 0);

    const critRows = CRIT_ORDER.concat(['Non renseignée']).map((c) => {
      const ps = pannes.filter((p) => {
        const e = eqBy[p.code];
        const v = e && e.crit ? e.crit : 'Non renseignée';
        return v === c;
      });
      return { label: c, pannes: ps.length, downtime: ps.reduce((a, p) => a + (p.downtime || 0), 0) };
    });
    const critData = critRows.filter((r, i) => i < 4 || r.pannes > 0);

    // cost by equipment (stacked)
    const costMap = new Map();
    for (const i of intervLive) {
      const k = eqLabel(i.code);
      const c = costMap.get(k) || { label: k, mo: 0, parts: 0, other: 0, total: 0 };
      c.mo += i.costMO || 0;
      c.parts += i.costParts || 0;
      c.other += i.costOther || 0;
      c.total += i.costTotal || 0;
      costMap.set(k, c);
    }
    const costByEq = [...costMap.values()].sort((a, b) => b.total - a.total);

    // workload by responsible (hours, stacked by maintenance type)
    const respMap = new Map();
    const TYPES = ['Correctif', 'Préventif', 'Conditionnel / Prédictif', 'Autre'];
    const addResp = (name, t, h, isInt) => {
      const k = name || 'Non renseigné';
      const r = respMap.get(k) || { label: k, hours: Object.fromEntries(TYPES.map((x) => [x, 0])), count: 0, total: 0 };
      r.hours[t] += h || 0;
      r.total += h || 0;
      if (isInt) r.count++;
      respMap.set(k, r);
    };
    if (intervLive.length) intervLive.forEach((i) => addResp(i.tech, typeGroup(i.type), i.dur, true));
    else pannes.forEach((p) => addResp(p.resp, 'Correctif', p.repair, true));
    const byResp = [...respMap.values()].sort((a, b) => b.total - a.total);

    // components / spare parts
    const partMap = new Map();
    for (const i of intervLive) {
      const label = i.parts || '';
      const refc = i.partRef || '';
      if (!label && !refc) continue;
      const k = `${refc}||${label}`;
      const c = partMap.get(k) || { ref: refc, label, qty: 0, cost: 0, eqs: new Set(), last: null };
      c.qty++;
      c.cost += i.costParts || 0;
      c.eqs.add(i.code);
      if (c.last == null || i.date > c.last) c.last = i.date;
      partMap.set(k, c);
    }
    if (!partMap.size) {
      for (const p of pannes) {
        if (!p.part) continue;
        const c = partMap.get(p.part) || { ref: p.part, label: '', qty: 0, cost: 0, eqs: new Set(), last: null };
        c.qty++;
        c.eqs.add(p.code);
        if (c.last == null || p.date > c.last) c.last = p.date;
        partMap.set(p.part, c);
      }
    }
    const parts = [...partMap.values()]
      .map((c) => Object.assign(c, { eqs: [...c.eqs].sort() }))
      .sort((a, b) => b.qty - a.qty || b.cost - a.cost);

    // equipment fleet table
    const fleet = scopeEq.map((e) => {
      const ps = pannes.filter((p) => p.code === e.code);
      const down = ps.reduce((a, p) => a + (p.downtime || 0), 0);
      const plan = plannedStops.filter((i) => i.code === e.code).reduce((a, i) => a + (i.downtime || 0), 0);
      const o = norm(e.status) === 'reforme' ? 0 : (e.hpd || 0) * days * js / 7;
      const r = Math.max(0, o - down - plan);
      const c = intervLive.filter((i) => i.code === e.code).reduce((a, i) => a + (i.costTotal || 0), 0);
      const last = ps.reduce((m, p) => (m == null || p.date > m ? p.date : m), null);
      return Object.assign({}, e, {
        pannes: ps.length,
        downtime: down,
        dispo: r + down > 0 ? r / (r + down) : null,
        mtbf: ps.length && o ? r / ps.length : null,
        cost: c,
        lastPanne: last,
        service: serviceInfo(e, data, ref),
      });
    });

    // preventive: overdue & upcoming (next 30 days), independent of the period filter
    const prevScope = data.preventif.filter((t) => recOK(t.code, t.zone));
    const prevLate = prevScope.filter((t) => t.done == null && t.due != null && t.due < ref).sort((a, b) => a.due - b.due);
    const prevSoon = prevScope.filter((t) => t.done == null && t.due != null && t.due >= ref && t.due <= ref + 30).sort((a, b) => a.due - b.due);

    const recentPannes = pannesAll.slice().sort((a, b) => b.date - a.date || (b.start || 0) - (a.start || 0));

    return {
      ref, from, to, toEff, days,
      kpis,
      monthly,
      causes,
      families,
      downByEq,
      critData,
      costByEq,
      byResp,
      respTypes: TYPES,
      parts,
      fleet,
      prevLate,
      prevSoon,
      otOpen: otOpen.slice().sort((a, b) => (a.planned || 0) - (b.planned || 0)),
      recentPannes,
      devise: P.devise,
      hasLeon: data.equipements.some(isLeon),
    };
  }

  const round = (v, d) => (v == null ? '—' : (Math.round(v * 10 ** d) / 10 ** d).toLocaleString('fr-FR', { maximumFractionDigits: d }));

  function filterOptions(data) {
    const uniq = (arr) => [...new Set(arr.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'fr'));
    const crits = uniq(data.equipements.map((e) => e.crit));
    return {
      equipements: data.equipements.map((e) => ({ value: e.code, label: e.name ? `${e.code} · ${e.name}` : e.code })),
      models: uniq(data.equipements.map((e) => e.model || e.name)),
      zones: uniq(data.equipements.map((e) => e.zone).concat(data.pannes.map((p) => p.zone))),
      crits: CRIT_ORDER.filter((c) => crits.includes(c)).concat(crits.filter((c) => !CRIT_ORDER.includes(c))),
      types: ['Correctif', 'Préventif', 'Conditionnel / Prédictif', 'Amélioratif', 'Autre'],
    };
  }

  // ---------- built-in data: client H.B., leon plus fleet, from the field notebook (photos of 06/12/2026) ----------
  function hbData() {
    const s = (d, m, y) => serialFromUTC(Date.UTC(y, m - 1, d));
    const CLIENT = 'H.B.', ZONE = 'Anesthésie (H.B.)', TECH = 'Technicien Medizin-Technik';
    const NAME = "Station d'anesthésie leon plus";
    const SERIALS = {
      HUL30907810: '020010HUL30907810', HUL30907834: '020010HUL30907834', HUL31708472: 'HUL31708472', HUL31107191: 'HUL31107191',
      HUL31107227: 'HUL31107227', HUL31197186: 'HUL31197186', HUL32010636: 'HUL32010636', HUL32010598: 'HUL32010598',
    };
    const equipements = Object.keys(SERIALS).map((code) => ({
      code, name: NAME, model: 'leon plus', serial: SERIALS[code], family: "Station d'anesthésie", zone: ZONE, line: '',
      maker: 'Löwenstein Medical', ref: '', commissioned: null, crit: 'Critique', hours: null, resp: TECH, status: 'En service', hpd: 8, lastService: null,
    }));

    // [date, SN, description, cause, sous-ensemble, pièce, qté, alarme, étapes, commentaire]
    const F = [
      [s(7, 10, 2026), 'HUL30907810', 'Valve bypass — mélangeur de gaz frais', 'Valve bypass du mélangeur de gaz frais défectueuse', 'Mélangeur de gaz frais', 'Valve bypass', 1,
        'Fresh gas blender: Flow out of permissible range',
        'Lecture erreur test système · contrôle pressions O2/AIR/N2O · remplacement valve bypass + joints · test d’étanchéité · test système · calibration O2 21 % / 100 %',
        'Carnet : « mélangeur de gaz frais (système …) »'],
      [s(7, 9, 2026), 'HUL30907810', 'Remplacement des 2 batteries', 'Batteries usées', 'Alimentation électrique / batterie', 'Batterie', 2,
        'Rechargeable battery failure',
        'Contrôle alarme batterie · remplacement des 2 batteries · charge complète · test d’autonomie sur batterie', ''],
      [s(18, 7, 2026), 'HUL30907834', 'Couvercle — mélangeur de gaz propulseur', 'Couvercle endommagé (fuite)', 'Mélangeur de gaz propulseur', 'Couvercle', 1,
        '', 'Inspection visuelle · remplacement couvercle + joint · test d’étanchéité / compliance · test système',
        'Carnet : « mélangeur de gaz propulseur »'],
      [s(24, 6, 2026), 'HUL30907834', 'Cellule O2 à remplacer', 'Cellule O2 en fin de vie', 'Cellule O2 / FiO2', 'Cellule O2', 1,
        'FiO2 Sensor Fail – Voltage O2 cell too low',
        'Calibration FiO2 (échec) · remplacement cellule · calibration 21 % puis 100 % · contrôle valeur affichée', ''],
      [s(2, 6, 2026), 'HUL31708472', 'Capteur de débit défectueux', 'Capteur de débit encrassé ou endommagé', 'LM Flowsensor', 'LM Flowsensor', 1,
        'No flow sensor', 'Contrôle câble/connexion · remplacement capteur · test système · contrôle Vt sur poumon test',
        'Année notée « 2021 » sur le carnet, probablement 2026 (à vérifier)'],
      [s(12, 10, 2026), 'HUL31107191', 'Remplacement des 2 batteries', 'Batteries usées', 'Alimentation électrique / batterie', 'Batterie', 2,
        'Rechargeable battery failure', 'Contrôle alarme batterie · remplacement des 2 batteries · charge complète · test d’autonomie',
        'Maintenance corrective · SN partiellement lisible sur le carnet (à vérifier)'],
      [s(17, 6, 2026), 'HUL31107227', 'Analyseur de gaz défectueux', 'Analyseur multigaz défectueux', 'Mesure des gaz', 'Module de mesure des gaz', 1,
        '', 'Changement piège à eau + ligne d’échantillonnage · contrôle aspiration · remplacement module multigaz · vérification au gaz étalon', ''],
      [s(11, 10, 2026), 'HUL31197186', 'Bocal à chaux sodée (absorbeur CO2)', 'Absorbeur CO2 endommagé', 'Absorbeur CO2', 'Bocal à chaux sodée', 1,
        'CO2 absorber was removed', 'Dépose absorbeur · remplacement bocal · remplissage chaux sodée · verrouillage · test d’étanchéité', ''],
      [s(11, 10, 2026), 'HUL32010636', 'Bocal à chaux sodée (absorbeur CO2)', 'Absorbeur CO2 endommagé', 'Absorbeur CO2', 'Bocal à chaux sodée', 1,
        'CO2 absorber was removed', 'Dépose absorbeur · remplacement bocal · remplissage chaux sodée · verrouillage · test d’étanchéité', ''],
      [s(11, 9, 2026), 'HUL32010598', 'Réparation module patient', 'Défaut du module patient', 'Système patient', 'Module patient', 1,
        '', 'Lecture erreurs test système · démontage module patient · remplacement membranes valves insp./exp./PEEP et joints · test système · test sur poumon test', ''],
    ].sort((a, b) => a[0] - b[0]);

    const pannes = [], interventions = [];
    F.forEach(([date, code, desc, cause, family, part, qty, alarm, steps, comment], i) => {
      const id = `PAN-${String(i + 1).padStart(4, '0')}`;
      pannes.push({
        id, date, start: null, end: null, code, name: NAME, zone: ZONE, line: '', desc, cause, family, type: 'Correctif curatif',
        downtime: null, repair: null, resp: TECH, comment, include: true, alarm, part, partQty: qty, axe: alarm ? 'Autotest au démarrage' : 'Autre signalement',
        status: 'Résolue', steps, recal: /calibration/i.test(steps), autotest: true,
      });
      interventions.push({
        date, code, type: 'Correctif', desc, cause, action: `Remplacement : ${part}${qty > 1 ? ` (×${qty})` : ''}, test système`, tech: TECH, dur: null, downtime: null,
        parts: part, partRef: '', costMO: null, costParts: null, costOther: null, costTotal: null, status: 'Terminée', panneRef: id, name: NAME, zone: ZONE, comment,
      });
    });

    // preventive maintenance kit (12 months): dates from the notebook; devices absent from it got generated dates (marked)
    const OP = PREV_OPS[0].op;
    const NOTE = {
      HUL30907810: [s(3, 6, 2025), s(8, 5, 2026)], HUL30907834: [s(3, 6, 2025), s(24, 6, 2026)],
      HUL31708472: [s(15, 8, 2026)], HUL31107191: [s(1, 10, 2026)],
    };
    const GEN = {
      HUL31107227: [s(18, 4, 2025), s(29, 4, 2026)], HUL31197186: [s(23, 7, 2025), s(23, 7, 2026)],
      HUL32010636: [s(2, 7, 2025), s(2, 7, 2026)], HUL32010598: [s(18, 8, 2025), s(13, 8, 2026)],
    };
    const preventif = [];
    let tid = 0;
    for (const [code, dates] of Object.entries(Object.assign({}, NOTE, GEN))) {
      const id = `PM-${String(++tid).padStart(2, '0')}`;
      const note = NOTE[code] ? 'Kit de maintenance préventive (carnet)' : 'Kit de maintenance préventive (date générée, absente du carnet)';
      let last = null;
      dates.forEach((done, k) => {
        const due = k === 0 ? done : addMonths(dates[k - 1], 12);
        preventif.push({ id, code, name: NAME, op: OP, freq: '12 mois', last, due, dur: 4, resp: TECH, done, status: 'Réalisée', zone: ZONE, comment: note });
        interventions.push({
          date: done, code, type: 'Préventif', desc: OP, cause: `Plan préventif ${id}`, action: 'Kit de maintenance préventive', tech: TECH, dur: 4, downtime: null,
          parts: 'Kit de maintenance annuel leon plus', partRef: '', costMO: null, costParts: null, costOther: null, costTotal: null, status: 'Terminée', panneRef: '', name: NAME, zone: ZONE, comment: note,
        });
        last = done;
      });
      const due = addMonths(last, 12);
      preventif.push({ id, code, name: NAME, op: OP, freq: '12 mois', last, due, dur: 4, resp: TECH, done: null, status: '', zone: ZONE, comment: '' });
      equipements.find((e) => e.code === code).lastService = last;
    }
    const ref = todaySerial();
    for (const t of preventif) if (!t.status) t.status = t.due < ref ? 'En retard' : t.due === ref ? "Aujourd'hui" : 'À venir';
    interventions.sort((a, b) => a.date - b.date).forEach((x, i) => (x.id = `INT-${String(i + 1).padStart(4, '0')}`));

    const partDefs = [
      ['Valve bypass', 'Électrovanne'], ['Batterie', 'Batterie'], ['Couvercle', 'Autre'], ['Cellule O2', 'Cellule O2 / FiO2'], ['LM Flowsensor', 'Capteur'],
      ['Module de mesure des gaz', 'Module électronique'], ['Bocal à chaux sodée', 'Absorbeur CO2'], ['Module patient', 'Autre'], ['Kit de maintenance annuel leon plus', 'Kit de maintenance'],
    ];
    const pieces = partDefs.map(([name, category]) => ({ ref: name, name, category, models: 'leon plus', price: null, stock: null, stockMin: null, supplier: 'Löwenstein Medical' }));

    return {
      equipements, pannes, interventions, preventif, ot: [],
      clients: [{ name: CLIENT, city: '', contact: '', phone: '', email: '', contract: '', contractEnd: null, notes: 'Données du carnet de maintenance (photos du 06/12/2026)' }],
      services: [{ name: ZONE, client: CLIENT, site: CLIENT, chef: '', phone: '', email: '', notes: '' }],
      equipe: [{ name: TECH, role: 'Technicien biomédical', habil: true, habilEnd: null, phone: '', email: '', active: true }],
      pieces,
      params: {
        joursSem: 6, devise: '', refDate: null, inclPrev: false, rate: null,
        targets: {
          pannes: { obj: 80, thr: 100, higher: false }, dispo: { obj: 0.99, thr: 0.98, higher: true }, prev: { obj: 0.95, thr: 0.85, higher: true },
          mtbf: { obj: 350, thr: 250, higher: true }, mttr: { obj: 1.5, thr: 2.5, higher: false }, arret: { obj: 250, thr: 400, higher: false },
          cout: { obj: 70000, thr: 90000, higher: false }, otRetard: { obj: 0, thr: 3, higher: false },
        },
      },
    };
  }

  // ---------- export to the Excel template (same sheet names/headers the parser reads) ----------
  function toAOA(tkey, rows) {
    const fields = SCHEMA[tkey].fields;
    const DATE_KEYS = new Set(['date', 'commissioned', 'lastService', 'last', 'due', 'done', 'created', 'planned', 'closed', 'restoreDate', 'habilEnd', 'contractEnd']);
    const BOOL_KEYS = new Set(['include', 'recal', 'autotest', 'habil', 'active']);
    const TIME_KEYS = new Set(['start', 'end']);
    const cell = (k, v) => {
      if (BOOL_KEYS.has(k) && typeof v === 'boolean') return v ? 'Oui' : 'Non';
      if (v == null || v === '') return null;
      if (DATE_KEYS.has(k) && typeof v === 'number') return new Date(utcFromSerial(v));
      if (TIME_KEYS.has(k) && typeof v === 'number') {
        const m = Math.round(v * 1440);
        return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
      }
      if (BOOL_KEYS.has(k)) return v ? 'Oui' : 'Non';
      return v;
    };
    return [fields.map(([, l]) => l)].concat(rows.map((r) => fields.map(([k]) => cell(k, r[k]))));
  }

  function buildWorkbook(XLSX, data) {
    const wb = XLSX.utils.book_new();
    const order = ['equipements', 'pannes', 'interventions', 'preventif', 'ot', 'clients', 'services', 'equipe', 'pieces'];
    for (const t of order) {
      const ws = XLSX.utils.aoa_to_sheet(toAOA(t, data && data[t] ? data[t] : []), { cellDates: true, dateNF: 'dd/mm/yyyy' });
      ws['!cols'] = SCHEMA[t].fields.map(([, l]) => ({ wch: Math.max(12, Math.min(40, l.length + 2)) }));
      XLSX.utils.book_append_sheet(wb, ws, SCHEMA[t].sheet);
    }
    const P = (data && data.params) || { joursSem: 6, devise: 'TND', targets: {} };
    const params = [
      ['PARAMÈTRES GÉNÉRAUX'],
      ['Date de référence', null, 'Vide = date du jour'],
      ['Devise', P.devise || 'TND'],
      ["Jours d'exploitation par semaine", P.joursSem || 6],
      ['Taux horaire main-d’œuvre', P.rate != null ? P.rate : null, 'Utilisé pour chiffrer les pannes saisies dans l’application'],
      ['Arrêts préventifs inclus dans la disponibilité ?', P.inclPrev ? 'Oui' : 'Non'],
      [],
      ['OBJECTIFS ET SEUILS'],
      ['Indicateur', 'Sens', 'Objectif', "Seuil d'alerte"],
    ];
    for (const d of KPI_DEFS) {
      const t = Object.assign({ obj: d.obj, thr: d.thr, higher: d.higher }, P.targets[d.key] || {});
      const label = { pannes: 'Nombre total de pannes', prev: 'Taux de réalisation du préventif', cout: 'Coût total de maintenance' }[d.key] || d.label;
      params.push([label, t.higher ? 'Plus haut = meilleur' : 'Plus bas = meilleur', t.obj, t.thr]);
    }
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(params), '07_Parametres');
    const guide = [
      ['MODE D’EMPLOI'],
      ['Une ligne par enregistrement, en-têtes sur la première ligne. L’ordre des colonnes est libre : le tableau de bord reconnaît les en-têtes par leur nom.'],
      ['Code équipement : identique dans toutes les feuilles (ex. LP-01).'],
      ['Dates au format jj/mm/aaaa ; heures au format hh:mm. Le temps d’arrêt est recalculé si la cellule est vide.'],
      ['Temps d’ouverture planifié (h/jour) est nécessaire pour le MTBF et la disponibilité.'],
      ['Date dernière maintenance annuelle (ou une tâche préventive « Maintenance annuelle / STC » réalisée) permet de calculer la prochaine échéance constructeur.'],
      ['Feuilles 12_Clients, 09_Services, 10_Equipe et 11_Pieces : référentiels gérés dans l’application (clients, services de chaque client, équipe, catalogue et stock). Facultatives : sans elles, ils sont reconstitués à partir de l’historique.'],
      ['Les fichiers du modèle SAMQ « Dashboard Maintenance Industrielle » sont également lus tels quels.'],
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(guide), '08_Guide');
    return wb;
  }

  return {
    norm, num, toSerial, toTime, todaySerial, addMonths, fmtDate, monthLabel,
    SCHEMA, KPI_DEFS, LEON_REFERENCE, CRIT_ORDER, ANNUAL_PROTOCOL, PREV_OPS, AXES, DIAG, ROOT_CAUSES, CLOSE_CHECKS, protocolFor, yes,
    parseWorkbook, compute, filterOptions, dataRange, hbData, demoData: hbData, buildWorkbook, isLeon, typeGroup,
  };
});
