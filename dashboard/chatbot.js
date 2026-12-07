/* Assistant pannes Leon plus — chatbot hors ligne (correspondance par mots-clés).
   Base de connaissances : ressources/pannes_questions_reponses.md */
(function () {
  'use strict';

  // ---------- base de connaissances ----------
  const KB = [
    {
      id: 'bypass', title: 'Valve bypass — mélangeur de gaz frais',
      keys: ['valve', 'bypass', 'by pass', 'valve bypass', 'system under pressure'],
      history: [['07/10/2026', 'HUL30907810']],
      symptom: 'Échec du test système « Fresh gas blender: Flow out of permissible range » ou « O2 calibration: System under pressure » ; débit de gaz frais instable ou incorrect.',
      cause: 'Valve bypass du mélangeur de gaz frais non étanche ou bloquée.',
      steps: [
        'Lire le message d’erreur du test système et le journal des alarmes.',
        'Vérifier les pressions d’alimentation O2 / AIR / N2O (central ou bouteilles).',
        'Mettre hors tension, débrancher le secteur et couper les gaz.',
        'Ouvrir l’accès au mélangeur de gaz frais.',
        'Démonter la valve bypass défectueuse.',
        'Monter la valve neuve avec des joints neufs.',
        'Faire un test d’étanchéité du circuit de gaz frais.',
        'Remettre sous tension et lancer le test système complet.',
        'Faire la calibration O2 (21 % puis 100 %).',
        'Comparer débits réglés et débits mesurés, puis remettre en service.'
      ]
    },
    {
      id: 'batteries', title: 'Remplacement des 2 batteries',
      keys: ['batterie', 'batteries', 'battery', 'autonomie', 'accu', 'deep', 'battery failure', 'charge'],
      history: [['07/09/2026', 'HUL30907810'], ['12/10/2026', 'HUL31107191 (?) — corrective']],
      symptom: 'Icône batterie rouge (« Battery failure »), alarme « Rechargeable battery failure – Please replace » ou « Battery deep », autonomie inférieure à 100 min.',
      cause: 'Batteries usées : tension inférieure à 21–22,5 V ou batteries qui ne tiennent plus la charge.',
      steps: [
        'Vérifier l’alarme et l’état de la batterie dans la barre de titre.',
        'Éteindre l’appareil et débrancher le secteur.',
        'Ouvrir le compartiment batteries.',
        'Débrancher les 2 batteries en notant la polarité et le câblage.',
        'Installer 2 batteries neuves de même référence (les deux en même temps).',
        'Reconnecter correctement, sinon l’alarme « Battery incorrectly connected » apparaît.',
        'Rebrancher le secteur et charger complètement.',
        'Test d’autonomie : débrancher le secteur, vérifier le passage sur batterie et le temps restant.',
        'Envoyer les anciennes batteries au recyclage (déchets spéciaux).'
      ]
    },
    {
      id: 'melangeur', title: 'Mélangeur de gaz frais',
      keys: ['melangeur', 'melangeur de gaz', 'melangeur de gaz frais', 'gaz frais', 'blender', 'fresh gas', 'flow out of permissible', 'debit gaz frais', 'gaz vecteur', 'air n2o'],
      history: [['07/10/2026', 'HUL30907810 — valve bypass']],
      symptom: 'Échec du test système « Fresh gas blender: Flow out of permissible range » ou « AIR and N2O not available » ; boutons AIR / N2O et débit grisés : seul l\u2019O2 de secours reste disponible.',
      cause: 'Valve du mélangeur défaillante, fuite (dosage O2 de secours non étanche), pression d\u2019alimentation trop basse ou occlusion dans la branche gaz frais.',
      steps: [
        'Lire l\u2019erreur du test système et le journal des alarmes.',
        'Vérifier les pressions O2 / AIR / N2O et les raccords (central ou bouteilles).',
        'En attendant la réparation : régler le débit avec le dosage O2 de secours et vérifier le réglage de l\u2019évaporateur.',
        'Mettre hors tension, débrancher le secteur et couper les gaz.',
        'Ouvrir l\u2019accès au mélangeur ; contrôler valves, joints et tuyaux (occlusion, fuite).',
        'Remplacer la valve ou le mélangeur défectueux avec des joints neufs.',
        'Faire un test d\u2019étanchéité du circuit de gaz frais.',
        'Lancer le test système complet puis la calibration O2 (21 % / 100 %).',
        'Comparer débits réglés et mesurés pour O2, AIR et N2O, puis remettre en service.'
      ]
    },
    {
      id: 'couvercle', title: 'Mélangeur de gaz propulseur — couvercle du boîtier',
      keys: ['couvercle', 'capot', 'boitier', 'melangeur de gaz propulseur', 'gaz propulseur', 'propulseur', 'drive gas'],
      history: [['18/07/2026', 'HUL30907834']],
      symptom: 'Couvercle du boîtier du mélangeur de gaz propulseur endommagé ; échec du test système (Respi › Ctrl gaz propulseur rouge ou « pressure rise at zero flow »).',
      cause: 'Couvercle du boîtier endommagé (choc, déformation, vis ou filetages abîmés).',
      steps: [
        'Mettre hors tension et couper les gaz.',
        'Repérer le boîtier en aluminium du mélangeur de gaz propulseur et inspecter le couvercle.',
        'Dévisser et déposer le couvercle endommagé.',
        'Contrôler la carte et le câble nappe.',
        'Monter le couvercle neuf et serrer toutes les vis.',
        'Lancer le test système (étanchéité / compliance).',
        'Valider et remettre en service.'
      ]
    },
    {
      id: 'cellule', title: 'Cellule O2 (cellule FiO2)',
      keys: ['cellule', 'o2', 'fio2', 'oxygene', 'oxygen', 'sensor fail', 'calibrate', 'calibration', 'exhausted', 'epuisee'],
      history: [['24/06/2026', 'HUL30907834']],
      symptom: 'Alarmes « FiO2 Sensor Fail – Voltage O2 cell too low », « O2 cell soon exhausted », « Calibrate FiO2 cell » ou « Signal too low / not stable ».',
      cause: 'Cellule O2 épuisée : environ 20 000 h à 100 % O2 pour la cellule FiO2, environ 10 000 h pour la cellule sidestream.',
      steps: [
        'Lancer la calibration FiO2 pour confirmer le défaut.',
        'Débrancher le câble du capteur à l’arrière de l’appareil.',
        'Retirer l’ancienne cellule de l’adaptateur sur le module patient LM.',
        'Installer la cellule neuve et rebrancher le câble.',
        'Attendre la stabilisation de la cellule.',
        'Calibrer à 21 % (air) puis à 100 % (O2).',
        'Vérifier « Passed » et la valeur affichée.',
        'Éliminer l’ancienne cellule en déchets spéciaux (électrolyte).'
      ]
    },
    {
      id: 'debit', title: 'Capteur de débit (LM Flowsensor)',
      keys: ['capteur de debit', 'capteur debit', 'debit', 'flow sensor', 'flowsensor', 'no flow', 'volume', 'vt'],
      history: [['02/06/2026 (?)', 'HUL31708472']],
      symptom: 'Alarme « No flow sensor » / « Flow and volume », volumes mesurés incohérents, ou échec du test système.',
      cause: 'Capteur encrassé, endommagé ou en fin de vie (garantie : 1 an ou 52 cycles de nettoyage).',
      steps: [
        'Contrôler le câble et la connexion du capteur.',
        'Retirer le capteur et l’inspecter (salissure, fil cassé).',
        'S’il est encrassé, le nettoyer selon le manuel ; s’il est endommagé, le remplacer.',
        'Monter le capteur neuf dans le bon sens.',
        'Lancer le test système (contrôle débit et volume).',
        'Vérifier le Vt mesuré par rapport au Vt réglé sur un poumon test.'
      ]
    },
    {
      id: 'analyseur', title: 'Analyseur de gaz (multi-gaz)',
      keys: ['analyseur', 'analyser', 'multi gaz', 'multigaz', 'co2 mesure', 'agent', 'piege a eau', 'dryline', 'ligne d echantillonnage', 'capnographie'],
      history: [['17/06/2026', 'HUL31107227']],
      symptom: 'Pas de mesure de CO2 ou d’agent anesthésique, message « Calibrating multi-gas analyser » qui se répète, ou alarme de l’analyseur.',
      cause: 'Piège à eau (DRYLINE) ou ligne d’échantillonnage bouché, ou module analyseur défectueux.',
      steps: [
        'Changer le piège à eau et la ligne d’échantillonnage (intervalle prévu : 1 mois).',
        'Vérifier l’aspiration et l’absence d’occlusion.',
        'Si le défaut persiste, remplacer ou réparer le module multi-gaz.',
        'Laisser l’auto-calibration se faire au démarrage.',
        'Vérifier avec un gaz étalon (CO2 / agent).',
        'Contrôler les alarmes de gaz (test des alarmes).'
      ]
    },
    {
      id: 'chaux', title: 'Bocal à chaux sodée (absorbeur CO2)',
      keys: ['chaux', 'sodee', 'soda', 'absorbeur', 'absorber', 'bocal', 'container', 'conteneur', 'co2 absorber', 'co2 inspire'],
      history: [['11/10/2026', 'HUL31197186'], ['11/10/2026', 'HUL32010636']],
      symptom: 'Alarme « CO2 absorber was removed / short-circuited », fuite au niveau de l’absorbeur, bocal fissuré, ou CO2 inspiré élevé.',
      cause: 'Bocal endommagé (garantie : 1 an ou 52 cycles), absorbeur mal verrouillé, ou chaux sodée épuisée (changement de couleur).',
      steps: [
        'Déverrouiller l’absorbeur (rotation sens horaire) et le retirer.',
        'Ouvrir le couvercle (tirer la pince) et vider la chaux. Porter gants et lunettes.',
        'Inspecter bocal et joint ; remplacer le bocal s’il est fissuré.',
        'Remplir de chaux neuve jusqu’au repère minimum (pas de chaux à base de potassium).',
        'Fermer le couvercle bien centré.',
        'Réinstaller (pince à l’avant) et verrouiller en tournant vers la gauche jusqu’à la butée.',
        'Vérifier que l’alarme a disparu et lancer le test d’étanchéité.'
      ]
    },
    {
      id: 'module', title: 'Réparation du module patient (LM Patientmodul)',
      keys: ['module patient', 'module', 'patient', 'patientmodul', 'peep', 'membrane', 'valve inspiratoire', 'valve expiratoire', 'fuite', 'soufflet', 'perte de pression', 'pression non atteinte', 'etancheite', 'leak', 'compliance'],
      history: [['11/09/2026', 'HUL32010598']],
      symptom: 'Échec du test système (fuite, valves inspiratoire / expiratoire, valve PEEP), ou pressions et volumes incorrects.',
      cause: 'Membranes de valves usées ou déchirées, joints non étanches, connecteurs endommagés.',
      steps: [
        'Lire les erreurs du test système.',
        'Démonter le module patient (soufflet, dôme, absorbeur).',
        'Contrôler et remplacer les membranes des valves insp./exp. et de la valve PEEP.',
        'Contrôler les joints, verres de regard et connecteurs.',
        'Nettoyer et désinfecter selon le manuel.',
        'Remonter et lancer le test système complet.',
        'Tester sur poumon test : pression, Vt et PEEP.'
      ]
    },
    {
      id: 'preventif', title: 'Kit de maintenance préventive (révision annuelle)',
      keys: ['preventif', 'preventive', 'kit', 'maintenance', 'revision', 'entretien', 'annuel', 'frequence', '10000', '20000', 'intervalle'],
      history: [['03/06/2025', 'HUL30907810'], ['08/05/2026', 'HUL30907810'], ['03/06/2025', 'HUL30907834'], ['24/06/2026', 'HUL30907834'],
        ['15/08/2026', 'HUL31708472'], ['01/10/2026', 'HUL31107191'],
        ['18/04/2025', 'HUL31107227'], ['29/04/2026', 'HUL31107227'], ['23/07/2025', 'HUL31197186'], ['23/07/2026', 'HUL31197186'],
        ['02/07/2025', 'HUL32010636'], ['02/07/2026', 'HUL32010636'], ['18/08/2025', 'HUL32010598'], ['13/08/2026', 'HUL32010598']],
      symptom: 'Contrôle de sécurité technique et révision tous les 12 mois ; révision « 10 000 h » tous les 3 ans (au plus tard 10 000 h) ; révision « 20 000 h » tous les 6 ans (exigences du constructeur).',
      cause: null,
      steps: [
        'Remplacer la membrane de la valve PEEP.',
        'Remplacer les membranes des valves inspiratoire / expiratoire.',
        'Remplacer le filtre du ventilateur (fan filter pad).',
        'Remplacer les joints du module patient.',
        'Nettoyer l’appareil et faire une inspection visuelle.',
        'Vérifier les batteries (autonomie).',
        'Calibrer FiO2 / O2.',
        'Lancer le test système complet et le test des alarmes.',
        'Contrôle de sécurité électrique (EN 60601-1).',
        'Remplir le rapport et étiqueter la date de la prochaine révision.'
      ],
      symptomLabel: 'Fréquence'
    }
  ];

  const GENERAL = [
    { keys: ['plus de pannes', 'plus d intervention', 'appareil le plus', 'equipement le plus', 'le plus en panne'],
      html: '<p>Le <b>SN HUL30907810</b> : valve bypass, 2 batteries et 2 maintenances préventives.</p><p>Le <b>SN HUL30907834</b> a aussi plusieurs interventions : couvercle, cellule O2 et 2 maintenances préventives.</p>' },
    { keys: ['plus frequente', 'panne la plus', 'frequent', 'souvent', 'recurrente'],
      html: '<p>La panne la plus fréquente est <b>la cellule O2 (cellule FiO2)</b> : c\u2019est une pièce d\u2019usure qui s\u2019épuise avec le temps (environ 20 000 h à 100 % O2).</p><p><button type="button" class="cb-link" data-q="Cellule O2">Voir les symptômes, causes et étapes</button></p>' },
    { keys: ['type de maintenance', 'corrective', 'domine', 'combien', 'nombre', 'total', 'statistique'],
      html: '<p><b>10</b> pannes correctives contre <b>14</b> interventions préventives (kit de maintenance), sur 8 appareils.</p>' },
    { keys: ['liste', 'toutes les pannes', 'historique', 'pannes'],
      html: null } // rempli dynamiquement
  ];

  // ---------- utilitaires ----------
  const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[''`]/g, ' ').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const wants = (q) => ({
    steps: /\b(etape|etapes|comment|procedure|reparer|reparation|remplacer|changer|faire)\b/.test(q),
    cause: /\b(cause|pourquoi|origine|raison)\b/.test(q),
    symptom: /\b(symptome|symptomes|signe|alarme|message|erreur|reconnaitre)\b/.test(q),
    history: /\b(quand|date|historique|sn|serie|appareil)\b/.test(q)
  });

  function scoreEntry(entry, q) {
    let s = 0;
    for (const k of entry.keys) {
      const nk = norm(k);
      if ((' ' + q + ' ').includes(' ' + nk + ' ')) s += nk.includes(' ') ? 3 : 2;
      else if (nk.length > 4 && q.includes(nk)) s += 1;
    }
    return s;
  }

  // ---------- liens vers le module « Guides de réparation » (guides.js) ----------
  const GG = () => window.GMGuides || null;
  const guideOf = (id) => (window.GMMedia && window.GMMedia.guides[id]) || null;
  const indList = (ids) => ids.map((id) => (GG() ? GG().indLabel(id) : id)).map(esc).join(', ');
  const guideLink = (id, label) => `<a class="btn primary cb-guide-btn" href="#/guides/${encodeURIComponent(id)}"><i data-lucide="book-open-check" aria-hidden="true"></i>${esc(label || 'Ouvrir le guide illustré')}</a>`;

  function testAnswer() {
    return '<p class="cb-title">Écran du test système</p>' +
      '<p><b>Vert</b> : test réussi. <b>Jaune</b> : appareil utilisable, défaut à corriger. <b>Rouge</b> : panne non résolue, ne pas remettre en service.</p>' +
      '<p>Une panne est résolue quand, après réparation, ses voyants sont verts et que « Test complet › Accepté en dernier » affiche la date du jour.</p>' +
      '<p><a class="btn primary cb-guide-btn" href="#/guides"><i data-lucide="monitor-check" aria-hidden="true"></i>Ouvrir le diagnostic par l’écran de test</a></p>' +
      '<p class="cb-meta">Reproduisez les voyants de la machine : le guide adapté s’affiche.</p>';
  }

  // panne enregistrée (texte libre) → guide le plus proche
  function resolvedWhen(p) {
    const m = GG() && GG().match([p.desc, p.cause, p.alarm, p.family].filter(Boolean).join(' '))[0];
    const g = m && guideOf(m.id);
    if (!g) return '<br><span class="cb-meta">Résolue quand le test système complet passe (voyants verts, date du jour).</span>';
    return `<br><span class="cb-meta">Résolue quand ${indList(g.verify)} ${g.verify.length > 1 ? 'sont verts' : 'est vert'} au test système · </span><a class="cb-link" href="#/guides/${encodeURIComponent(m.id)}">guide</a>`;
  }

  function entryHtml(e, w) {
    const all = !w.steps && !w.cause && !w.symptom && !w.history;
    let h = `<p class="cb-title">${esc(e.title)}</p>`;
    if (all || w.symptom) h += `<p><b>${e.symptomLabel || 'Symptôme'} :</b> ${esc(e.symptom)}</p>`;
    if (e.cause && (all || w.cause)) h += `<p><b>Cause :</b> ${esc(e.cause)}</p>`;
    const guide = guideOf(e.id);
    if (guide) {
      h += `<p>${guideLink(e.id, `Ouvrir le guide illustré (${guide.steps.length} étapes)`)}</p>`;
      h += `<p class="cb-meta">Panne résolue quand ${indList(guide.verify)} ${guide.verify.length > 1 ? 'sont verts' : 'est vert'} au test système.</p>`;
    } else if (all || w.steps) h += '<p><b>Étapes :</b></p><ol>' + e.steps.map((s) => `<li>${esc(s)}</li>`).join('') + '</ol>';
    if (all || w.history) h += '<p class="cb-meta">Historique : ' + e.history.map(([d, sn]) => `${esc(d)} — ${esc(sn)}`).join(' · ') + '</p>';
    return h;
  }

  // ---------- recherche par numéro de série (données en direct du tableau de bord) ----------
  const liveData = () => (window.GMApp && window.GMApp.data) || null;
  const fmtD = (v) => (v == null ? '—' : window.GMCore ? window.GMCore.fmtDate(v) : String(v));
  const isOpen = (p) => (window.GMStore ? window.GMStore.isOpenPanne(p) : !/resolue|cloture/.test(norm(p.status)));
  const today = () => (window.GMCore ? window.GMCore.todaySerial() : 0);

  function findEquipment(raw, D) {
    const compact = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (compact.length < 5) return [];
    const tokens = (raw.toUpperCase().match(/[A-Z]*\d[A-Z0-9]{4,}/g) || []).map((t) => t.replace(/[^A-Z0-9]/g, ''));
    return D.equipements.filter((e) => {
      const ids = [e.code, e.serial].filter(Boolean).map((x) => x.toUpperCase().replace(/[^A-Z0-9]/g, ''));
      return ids.some((id) => compact.includes(id) || tokens.some((t) => t.length >= 6 && id.includes(t)));
    });
  }

  function equipmentReport(e, D) {
    const ref = today();
    const pannes = D.pannes.filter((p) => p.code === e.code).sort((x, y) => y.date - x.date);
    const open = pannes.filter(isOpen);
    const prev = D.preventif.filter((t) => t.code === e.code);
    const done = prev.filter((t) => t.done != null).sort((x, y) => y.done - x.done);
    const next = prev.filter((t) => t.done == null && t.due != null).sort((x, y) => x.due - y.due)[0];
    const sn = e.serial || e.code;

    let h = `<p class="cb-title">${esc(sn)} · ${esc(e.model || e.name)}</p>`;
    h += `<p class="cb-meta">${esc([e.zone, e.line].filter(Boolean).join(' · '))}${e.status ? ` · ${esc(e.status)}` : ''}</p>`;

    if (open.length) {
      h += `<div class="cb-alert bad"><b>${open.length === 1 ? '1 panne non résolue' : `${open.length} pannes non résolues`}</b><ul>` +
        open.map((p) => `<li>${esc(fmtD(p.date))} — ${esc(p.desc || p.cause || 'Panne')} <span class="cb-st">${esc(p.status || 'Ouverte')}</span>${p.alarm ? `<br><span class="cb-meta">Alarme : ${esc(p.alarm)}</span>` : ''}${resolvedWhen(p)}</li>`).join('') +
        '</ul></div>';
    } else {
      h += '<div class="cb-alert good"><b>Aucune panne en cours</b> : toutes les pannes de cet appareil sont résolues.</div>';
    }

    h += nextBlock(next, ref);
    h += `<p><b>Historique des pannes (${pannes.length})</b></p>`;
    h += pannes.length
      ? '<ul>' + pannes.map((p) => `<li>${esc(fmtD(p.date))} — ${esc(p.desc || p.cause || 'Panne')} <span class="cb-st ${isOpen(p) ? 'open' : ''}">${esc(isOpen(p) ? p.status || 'Ouverte' : 'Résolue')}</span></li>`).join('') + '</ul>'
      : '<p class="cb-meta">Aucune panne enregistrée.</p>';

    h += `<p><b>Maintenance préventive (${done.length} réalisée${done.length > 1 ? 's' : ''})</b></p>`;
    if (done.length) h += '<ul>' + done.map((t) => `<li>${esc(fmtD(t.done))} — ${esc(t.op || 'Maintenance préventive')}</li>`).join('') + '</ul>';
    if (!done.length) h += '<p class="cb-meta">Aucune maintenance préventive réalisée.</p>';

    h += `<p><a class="cb-link" href="#/equipements/${encodeURIComponent(e.code)}">Ouvrir la fiche de l’appareil</a></p>`;
    return h;
  }

  const inDays = (due, ref) => (due < ref ? `en retard de ${ref - due} j` : due === ref ? 'aujourd’hui' : `dans ${due - ref} j`);
  function nextBlock(next, ref) {
    if (!next) return '<div class="cb-alert info"><b>Prochaine maintenance préventive :</b> aucune planifiée.</div>';
    return `<div class="cb-alert ${next.due < ref ? 'bad' : 'info'}"><b>Prochaine maintenance préventive : ${esc(fmtD(next.due))}</b> (${esc(inDays(next.due, ref))})<br><span class="cb-meta">${esc(next.op || 'Maintenance préventive')}</span></div>`;
  }

  function nextPreventiveAll() {
    const D = liveData();
    if (!D) return null;
    const ref = today();
    const rows = D.equipements.map((e) => {
      const next = D.preventif.filter((t) => t.code === e.code && t.done == null && t.due != null).sort((a, b) => a.due - b.due)[0];
      return { e, next };
    }).sort((a, b) => (a.next ? a.next.due : Infinity) - (b.next ? b.next.due : Infinity));
    if (!rows.length) return '<p>Aucun appareil dans le tableau de bord.</p>';
    return '<p class="cb-title">Prochaines maintenances préventives</p><ul>' + rows.map(({ e, next }) => {
      const sn = e.serial || e.code;
      const when = next ? `<b>${esc(fmtD(next.due))}</b> <span class="cb-st ${next.due < ref ? 'open' : ''}">${esc(inDays(next.due, ref))}</span>` : '<span class="cb-meta">aucune planifiée</span>';
      return `<li>${when} — <button type="button" class="cb-link" data-q="${esc(sn)}">${esc(sn)}</button></li>`;
    }).join('') + '</ul>';
  }

  function snLookup(raw) {
    const D = liveData();
    if (D) {
      const eqs = findEquipment(raw, D);
      if (eqs.length) return eqs.map((e) => equipmentReport(e, D)).join('<hr class="cb-sep">');
    }
    const m = raw.toUpperCase().replace(/\s+/g, '').match(/HUL\d{5,}/);
    if (!m) return null;
    return `<p>Aucun appareil avec le numéro de série <b>${esc(m[0])}</b> dans le tableau de bord.</p>`;
  }

  function openPannesAll() {
    const D = liveData();
    if (!D) return null;
    const open = D.pannes.filter(isOpen).sort((a, b) => b.date - a.date);
    if (!open.length) return '<div class="cb-alert good"><b>Aucune panne non résolue</b> sur l’ensemble du parc.</div>';
    const serial = (code) => { const e = D.equipements.find((x) => x.code === code); return (e && e.serial) || code; };
    return `<div class="cb-alert bad"><b>${open.length === 1 ? '1 panne non résolue' : `${open.length} pannes non résolues`}</b><ul>` +
      open.map((p) => `<li>${esc(fmtD(p.date))} — <button type="button" class="cb-link" data-q="${esc(serial(p.code))}">${esc(serial(p.code))}</button> — ${esc(p.desc || p.cause || 'Panne')} <span class="cb-st">${esc(p.status || 'Ouverte')}</span>${resolvedWhen(p)}</li>`).join('') +
      '</ul></div>';
  }

  function listAll() {
    return '<p class="cb-title">Pannes enregistrées (client H.B.)</p><ul>' +
      KB.filter((e) => e.id !== 'preventif').map((e) => `<li><button type="button" class="cb-link" data-q="${esc(e.title)}">${esc(e.title)}</button></li>`).join('') +
      `</ul><p><button type="button" class="cb-link" data-q="maintenance préventive">Maintenance préventive</button></p>`;
  }

  function answer(raw) {
    const q = norm(raw);
    if (!q) return null;
    if (/^(bonjour|salut|hello|bonsoir|hi|aide|help)\b/.test(q))
      return '<p>Bonjour ! Posez une question sur une panne du Leon plus (ex. « étapes pour changer la cellule O2 »), ou tapez un numéro de série (HUL…) pour voir son historique et ses pannes non résolues.</p>';

    const sn = snLookup(raw);
    if (sn && !KB.some((e) => scoreEntry(e, q) >= 2)) return sn;
    if (/(prochaine?s?|suivante?s?|a venir|echeances?)/.test(q) && /(maintenance|preventi|echeance|revision|entretien)/.test(q)) { const n = nextPreventiveAll(); if (n) return n; }
    if (/\b(non resolue?s?|pas (encore )?resolue?s?|en cours|ouvertes?|pannes? actives?)\b/.test(q)) { const o = openPannesAll(); if (o) return o; }

    for (const g of GENERAL.slice(0, 3)) if (g.keys.some((k) => q.includes(norm(k)))) return g.html;
    if (/(test systeme|test syst|auto ?test|voyants?|feux?|indicateurs?|ecran de test|ecran du test|traffic light)/.test(q) && !KB.some((e) => scoreEntry(e, q) >= 2)) return testAnswer();

    const ranked = KB.map((e) => [scoreEntry(e, q), e]).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]);
    if (ranked.length) {
      const w = wants(q);
      let h = entryHtml(ranked[0][1], w);
      if (sn) h += sn;
      const others = ranked.slice(1, 3).filter(([s]) => s >= ranked[0][0] - 1);
      if (others.length) h += '<p class="cb-meta">Voir aussi : ' + others.map(([, e]) => `<button type="button" class="cb-link" data-q="${esc(e.title)}">${esc(e.title)}</button>`).join(' · ') + '</p>';
      return h;
    }
    if (GENERAL[3].keys.some((k) => q.includes(norm(k)))) return listAll();
    return '<p>Je n’ai pas trouvé de réponse. Essayez avec un mot-clé : <i>batterie, cellule O2, capteur de débit, chaux sodée, valve bypass, mélangeur, analyseur, module patient, couvercle, préventif</i>, ou un numéro de série.</p>' + listAll();
  }

  // ---------- interface ----------
  const SUGGESTIONS = [{ label: 'Guides de réparation', href: '#/guides' }, 'Voyants du test système', 'Pannes non résolues', 'Maintenances préventives suivantes', 'Liste des pannes', 'Mélangeur de gaz frais', 'Étapes changement batteries', 'Cellule O2 : symptômes', 'Fréquence maintenance préventive', 'Panne la plus fréquente'];

  function build() {
    const fab = document.createElement('button');
    fab.type = 'button'; fab.className = 'cb-fab'; fab.id = 'cbFab';
    fab.setAttribute('aria-label', 'Ouvrir l’assistant pannes'); fab.setAttribute('aria-expanded', 'false'); fab.setAttribute('aria-controls', 'cbPanel');
    fab.innerHTML = '<i data-lucide="message-circle" aria-hidden="true"></i>';

    const panel = document.createElement('section');
    panel.className = 'cb-panel'; panel.id = 'cbPanel'; panel.hidden = true;
    panel.setAttribute('aria-label', 'Assistant pannes');
    panel.innerHTML = `
      <header class="cb-head">
        <div class="cb-head-ic"><i data-lucide="bot" aria-hidden="true"></i></div>
        <div><strong>Assistant pannes</strong><span>Leon plus · réponses hors ligne</span></div>
        <button type="button" class="icon-btn cb-size" aria-label="Agrandir l’assistant" aria-pressed="false" title="Agrandir"><i data-lucide="maximize-2" aria-hidden="true"></i></button>
        <button type="button" class="icon-btn cb-close" aria-label="Fermer l’assistant"><i data-lucide="x" aria-hidden="true"></i></button>
      </header>
      <div class="cb-log" role="log" aria-live="polite"></div>
      <div class="cb-chips"></div>
      <form class="cb-form" autocomplete="off">
        <label class="sr-only" for="cbInput">Votre question</label>
        <input id="cbInput" type="text" placeholder="Posez votre question…" maxlength="300">
        <button type="submit" class="btn primary icon-only" aria-label="Envoyer"><i data-lucide="send" aria-hidden="true"></i></button>
      </form>`;

    document.body.append(fab, panel);
    const log = panel.querySelector('.cb-log');
    const input = panel.querySelector('input');
    const chips = panel.querySelector('.cb-chips');

    SUGGESTIONS.forEach((s) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'cb-chip';
      if (typeof s === 'string') { b.textContent = s; b.dataset.q = s; } else { b.textContent = s.label; b.dataset.href = s.href; b.classList.add('guide'); }
      chips.append(b);
    });

    const add = (who, html) => {
      const m = document.createElement('div');
      m.className = 'cb-msg ' + who;
      if (who === 'me') m.textContent = html; else m.innerHTML = html;
      log.append(m);
      if (who === 'bot' && window.lucide) window.lucide.createIcons();
      // réponses longues : afficher le début de la réponse, pas la fin
      log.scrollTop = who === 'bot' ? Math.max(0, m.offsetTop - log.offsetTop - 8) : log.scrollHeight;
    };

    const ask = (text) => {
      text = text.trim();
      if (!text) return;
      add('me', text);
      add('bot', answer(text));
    };

    // agrandir / réduire (mémorisé pour ce navigateur)
    const sizeBtn = panel.querySelector('.cb-size');
    const setExpanded = (on, persist = true) => {
      panel.classList.toggle('expanded', on);
      sizeBtn.setAttribute('aria-pressed', String(on));
      const label = on ? 'Réduire' : 'Agrandir';
      sizeBtn.setAttribute('aria-label', `${label} l’assistant`);
      sizeBtn.title = label;
      sizeBtn.innerHTML = `<i data-lucide="${on ? 'minimize-2' : 'maximize-2'}" aria-hidden="true"></i>`;
      if (window.lucide) window.lucide.createIcons();
      if (persist) try { localStorage.setItem('cbExpanded', on ? '1' : '0'); } catch (_) { /* stockage indisponible */ }
    };
    let saved = false;
    try { saved = localStorage.getItem('cbExpanded') === '1'; } catch (_) { /* stockage indisponible */ }
    setExpanded(saved);
    sizeBtn.addEventListener('click', () => setExpanded(!panel.classList.contains('expanded')));

    const toggle = (open) => {
      panel.hidden = !open;
      document.documentElement.classList.toggle('cb-open', open);
      fab.setAttribute('aria-expanded', String(open));
      fab.classList.toggle('open', open);
      if (open) {
        if (!log.childElementCount) add('bot', '<p>Bonjour ! Je réponds aux questions sur les pannes du <b>Leon plus</b> : symptômes, causes et étapes de réparation. Choisissez une suggestion ou écrivez votre question.</p>');
        input.focus();
      } else fab.focus();
    };

    fab.addEventListener('click', () => toggle(panel.hidden));
    panel.querySelector('.cb-close').addEventListener('click', () => toggle(false));
    panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') toggle(false); });
    panel.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); ask(input.value); input.value = ''; });
    // un lien vers une page (guide, panne…) : sur téléphone ou en grand, fermer l'assistant pour voir la page
    const leave = () => { if (matchMedia('(max-width: 640px)').matches || panel.classList.contains('expanded')) toggle(false); };
    panel.addEventListener('click', (e) => {
      const nav = e.target.closest('[data-href]');
      if (nav) { location.hash = nav.dataset.href; return leave(); }
      if (e.target.closest('a[href^="#/"]')) return leave();
      const t = e.target.closest('[data-q]');
      if (t) ask(t.dataset.q);
    });

    if (window.lucide) window.lucide.createIcons();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();

  window.ChatbotPannes = { answer }; // pour tests
})();
