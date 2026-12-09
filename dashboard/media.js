/* Médiathèque Leon plus : photos terrain + figures du manuel utilisateur, et guides illustrés.
   Source unique pour le chatbot, les fiches appareils et les checklists.
   Photos : media/photos/<id>.webp (1600 px) et <id>-sm.webp (480 px).
   Figures manuel : media/manuel/<id>.webp (manuel utilisateur leon plus 0300v311, v3.11.18). */
(function () {
  'use strict';

  // [id, largeur, hauteur, texte alternatif, légende]
  const PHOTOS = [
    ['facade-avant', 904, 1600, 'Façade avant du Leon plus', 'Façade : O2 Safety Flow, sortie gaz frais externe, module patient'],
    ['module-patient-absorbeur', 904, 1600, 'Module patient avec l’absorbeur CO2 rempli de chaux sodée', 'Module patient en place, absorbeur CO2 en dessous'],
    ['module-patient-depose', 1600, 1200, 'Module patient déposé sur l’établi', 'Module patient (LM Patientmodul) déposé'],
    ['module-patient-platine-joints', 1200, 1600, 'Platine de fixation du module patient avec joints toriques rouges', 'Platine du module patient : emplacement des joints'],
    ['cellule-o2-artema', 904, 1600, 'Cellule O2 Artema OXIMA, REF 60-10351-00', 'Cellule O2 galvanique Artema OXIMA'],
    ['ecran-mesure-gaz', 1200, 1600, 'Écran de mesure des gaz affichant O2 à 92 %', 'Contrôle de la mesure O2 à l’écran'],
    ['ecran-test-systeme', 904, 1600, 'Écran Test Système du Leon plus', 'Écran « Test Syst » : résultats par bloc'],
    ['interieur-carte-frontale', 1600, 904, 'Intérieur de l’appareil, carte du module frontal', 'Intérieur : carte frontale et câblage'],
    ['melangeur-gaz-frais', 904, 1600, 'Carte adaptateur des valves du mélangeur de gaz frais avec raccords pneumatiques', 'Mélangeur de gaz frais : carte adaptateur des valves'],
    ['gaz-propulseur-carte', 1600, 904, 'Carte du mélangeur de gaz propulseur avec son câble nappe', 'Mélangeur de gaz propulseur : carte et câble nappe'],
    ['gaz-propulseur-boitier', 904, 1600, 'Boîtier en aluminium fermé contenant la carte du mélangeur de gaz propulseur', 'Mélangeur de gaz propulseur : boîtier (couvercle vissé)'],
    ['kit-joints-boite', 1600, 904, 'Boîte de joints toriques du kit de maintenance', 'Kit de maintenance : joints toriques'],
    ['kit-etiquette-pieces', 1600, 904, 'Étiquette du kit de maintenance 12 mois avec références', 'Kit 12 mois : liste des pièces (étiquette)'],
    ['outils-pince-circlips', 1600, 904, 'Pince à circlips, circlips et disques de piston', 'Outils : pince à circlips'],
    ['filtre-ventilateur', 1600, 904, 'Grille, mousse filtrante et tamis du ventilateur', 'Filtre du ventilateur (fan filter pad)'],
    ['piston-joints', 1600, 904, 'Piston et joints toriques à côté du cylindre', 'Piston et ses joints toriques'],
    ['cellule-o2-oxima-main', 1200, 1600, 'Cellule O2 OXIMA neuve tenue en main', 'Cellule O2 OXIMA neuve, prête à monter'],
    ['cellule-o2-oxima-dessous', 1200, 1600, 'Cellule O2 OXIMA vue de dessous, côté connecteur', 'Cellule O2 OXIMA : côté connecteur'],
    ['module-patient-cable-fio2', 904, 1600, 'Module patient avec le câble du capteur FiO2 branché sur l’adaptateur', 'Capteur FiO2 en place sur le module patient, câble branché'],
    ['cellule-o2-panneau-options', 904, 1600, 'Panneau d’options avec la cellule O2 dans le logement du piège à eau', 'Variante : cellule O2 dans le logement du piège à eau'],
    ['capteurs-debit-neufs', 1200, 1600, 'Deux capteurs de débit LM neufs dans leurs sachets', 'Capteurs de débit LM neufs (insp. et exp.)'],
    ['module-patient-raccords', 1200, 1600, 'Module patient en place, raccords laiton sous les valves', 'Module patient en place : raccords sous les valves'],
    ['valve-bypass-cartouche', 1600, 904, 'Cartouche de valve 2 voies normalement fermée Clippard', 'Valve bypass : cartouche 2 voies N/C (Clippard)'],
    ['valve-bypass-sachet', 1200, 1600, 'Cartouche de valve 2 voies N/C neuve dans son sachet', 'Valve bypass neuve dans son sachet'],
    ['absorbeur-chaux-remplie', 904, 1600, 'Bocal de l’absorbeur CO2 rempli de chaux sodée', 'Bocal de l’absorbeur rempli de chaux sodée'],
    ['membrane-top', 1200, 1600, 'Membrane bleue neuve marquée TOP avec disque central', 'Membrane neuve : repère TOP vers le haut'],
    ['verre-regard-neuf', 1200, 1600, 'Verre de regard de valve neuf dans son sachet', 'Verre de regard neuf'],
    ['joint-torique-orange', 1200, 1600, 'Grand joint torique orange du kit', 'Joint torique du kit 12 mois'],
    ['module-piece-50', 1200, 1600, 'Pièce en aluminium marquée 50 avec ses joints toriques', 'Pièce du module avec ses joints toriques'],
    ['filtre-ventilateur-monte', 1200, 1600, 'Grille du filtre de ventilateur remontée sur la face arrière', 'Filtre du ventilateur remonté à l’arrière'],
    ['analyseur-gaz-module', 1600, 904, 'Intérieur de l’appareil, module analyseur de gaz dans son boîtier orange', 'Analyseur de gaz : boîtier orange à l’intérieur de l’appareil']
  ];

  // [id, largeur, hauteur, texte alternatif, légende, page du manuel]
  const MANUEL = [
    ['co2-retrait-verrouillage', 677, 899, 'Schéma : absorbeur CO2 sous le module patient, flèches de rotation pour fermer et ouvrir', '(1) pince · (2) fermer · (3) ouvrir', 81],
    ['co2-ouverture-couvercle', 661, 678, 'Schéma : couvercle de l’absorbeur soulevé, pince tirée vers l’extérieur', '(1) couvercle · (2) pince', 82],
    ['co2-joint-tamis', 677, 540, 'Schéma : joint et tamis du couvercle, faces correctes et incorrectes', '(1) joint UNTEN/DOWN · (2) joint OBEN/TOP · (3) dessous du tamis avec entretoises · (4) faces supérieures (correct) · (5) faces inférieures (faux)', 83],
    ['co2-preparation-remplissage', 530, 545, 'Schéma : bocal posé dans le creux du couvercle retourné', '(1) capuchon de protection · (2) arrivée de gaz', 83],
    ['co2-niveaux-min-max', 676, 496, 'Schéma : repères de remplissage min et max sur le bocal', '(1) max · (2) min', 83],
    ['co2-fermeture-couvercle', 669, 545, 'Schéma : trois bocaux, couvercle aligné correct et deux couvercles décalés incorrects', '(1) correct · (2) faux · (3) faux', 84],
    ['face-arriere', 900, 810, 'Schéma de la face arrière avec ses connexions numérotées', '(6) ventilateurs · (13) prise du capteur FiO2 (cellule O2 externe) · (2) raccords gaz ACG · (5) bouteilles de réserve', 65],
    ['panneau-options', 675, 667, 'Schéma du panneau d’options avec dosage O2 de secours et piège à eau', '(1) dosage O2 de secours (bague rouge) · (2) piège à eau · (3) débitmètre sortie O2 externe · (4) sortie O2 externe', 60],
    ['module-station-levier', 646, 433, 'Schéma : levier de verrouillage de la station d’accueil du module patient', '(1) station d’accueil · (2) levier de verrouillage · (3) ouvrir dans le sens de la flèche', 66],
    ['module-depose-loquet', 677, 832, 'Schéma : loquet du module patient déplié puis poignée verticale', '(1) poignée du loquet dépliée · (2) module patient · (3) joints toriques · (4) poignée verticale', 66],
    ['module-dessous-supports', 669, 479, 'Schéma du dessous du module patient', '(1) support de l’absorbeur CO2 · (2) support du dôme · (3) couvercle de la membrane PEEP · (4) raccord du soufflet', 68],
    ['module-capteurs-peep', 654, 395, 'Schéma : capteurs de débit et membrane PEEP sur le module patient', '(1) écrou · (2) capteur de débit LM · (3) couvercle PEEP · (4) membrane PEEP', 68],
    ['capteur-debit-retrait', 673, 474, 'Schéma : retrait des capteurs de débit LM du module patient', '(1) écrou · (2) capteur de débit LM · (3) support du capteur', 270],
    ['peep-retrait', 681, 519, 'Schéma : retrait du couvercle et de la membrane PEEP', '(1) support de la membrane PEEP · (2) couvercle PEEP · (3) membrane PEEP', 271],
    ['peep-montage', 490, 446, 'Schéma : membrane PEEP avec son disque métallique et son couvercle', '(1) membrane PEEP · (2) disque métallique · (3) couvercle PEEP', 271],
    ['valves-membranes-retrait', 677, 489, 'Schéma : membranes des valves inspiratoire et expiratoire', '(1) membrane · (2) verre de regard · (3) joint torique · (4) tige · (5) siège sur le module patient', 272],
    ['valves-membranes-montage', 680, 297, 'Schéma : mise en place de la membrane de valve', '(1) tiges de la membrane · (2) trous du siège · (3) tige du siège · (4) siège de membrane', 273],
    ['fio2-capteur-module', 681, 588, 'Schéma : capteur FiO2 monté sur le module patient avec son câble', '(1) câble · (2) capteur FiO2 · (3) adaptateur (à la place du verre de regard inspiratoire)', 85],
    ['fio2-calibration-invite', 682, 290, 'Écran : invite de calibration O2, exposer la cellule à l’air ambiant', 'Calibration O2 : « Exposer la cellule O2 à l’air ambiant », puis OK', 134],
    ['fio2-calibration-ok', 683, 313, 'Écran : calibration FiO2 réussie, voyant vert et date', 'Calibration FiO2 réussie : voyant vert + date de la dernière calibration', 134],
    ['cellule-o2-dryline', 621, 650, 'Schéma : cellule O2 dans le piège à eau DRYLINE', 'Variante : (1) cellule O2 dans le piège à eau DRYLINE (tourner avec une pièce)', 280],
    ['piege-eau-ouverture', 670, 527, 'Schéma : piège à eau DRYLINE, languettes et couvercle', '(1) languette · (2) languette · (3) couvercle', 269],
    ['melangeur-ecran-ok', 405, 783, 'Écran : mélangeur de gaz frais intact avec barres O2, Air, N2O', 'Mélangeur intact : boutons Air / N2O, O2 % et débit actifs', 196],
    ['melangeur-ecran-defaut', 399, 775, 'Écran : mélangeur de gaz frais endommagé, boutons grisés', 'Mélangeur endommagé : Air, N2O, O2 % et débit grisés, seul le dosage O2 de secours reste', 197],
    ['pressions-alimentation', 433, 293, 'Écran : pressions d’alimentation O2, Air et N2O', 'Pressions d’alimentation (kPa × 100) : minimum 1,1 pour que le gaz soit utilisable', 197],
    ['test-circuit-patient', 682, 508, 'Écran : bloc LM Patientmodul du test système avec voyant jaune', 'Bloc circuit patient : jaune = utilisable mais non étanche pour le bas débit', 130],
    ['test-echec-detail', 678, 515, 'Écran : test système échoué avec fenêtre de diagnostic', 'Test échoué : la fenêtre liste les points à contrôler ; « Repeat » relance le test complet', 130],
    ['batterie-icones', 340, 921, 'Les cinq états de l’icône batterie dans la barre de titre', 'Charge (%) · sur batterie (min) · faible (jaune) · défaillance (rouge, 0 min) · non connectée (barrée)', 202]
  ];

  const items = {};
  PHOTOS.forEach(([id, w, h, alt, caption]) => {
    items[id] = { id, kind: 'photo', src: `media/photos/${id}.webp`, sm: `media/photos/${id}-sm.webp`, w, h, alt, caption };
  });
  MANUEL.forEach(([id, w, h, alt, caption, page]) => {
    items[id] = { id, kind: 'manuel', src: `media/manuel/${id}.webp`, sm: `media/manuel/${id}.webp`, w, h, alt, caption, page };
  });

  // ---------- écran du test système (Test Syst) : voyants et pannes associées ----------
  // Feux : gauche = rouge, milieu = jaune, droite = vert (comme à l'écran).
  // Sources : manuel leon plus p. 124-133 (test système) et p. 245-254 (recherche d'erreurs).
  const TEST = {
    layout: [
      [{ title: 'Alim. gaz', rows: [['alim', 'Air'], ['alim', 'O2']] }, { title: 'Tst int.', rows: [['hp', 'Ht-parleur'], ['batt', 'Batt.'], ['mesure-gaz', 'Mesure gaz']] }],
      [{ title: 'Mesure débit', rows: [['calib-debit', 'Calibrage débit']] }, { title: 'Respi', rows: [['ctrl-melangeur', 'Ctrl mélangeur gaz'], ['ctrl-propulseur', 'Ctrl gaz propulseur']] }],
      [{ title: 'Circuit patient (LM Patientmodul)', rows: [['tub-systeme', 'Tub système'], ['=', 'Compliance', 'ml/mbar'], ['=', 'Fuite', 'ml/min'], ['systeme-complet', 'Système complet']] }, { title: 'Mesure FiO2 (option)', rows: [['fio2', 'Calibration']] }]
    ],
    ind: {
      alim: {
        label: 'Alim. gaz › Air / O2 / N2O', tests: 'Pressions d’alimentation (réseau ACG ou bouteilles), mises à jour en continu.',
        red: 'Gaz non raccordé ou pression trop basse.', yellow: 'Pression limite.', page: 245,
        msgs: [['Voyant rouge', 'Raccord mural ACG débranché, pression ACG trop basse']],
        pannes: ['melangeur']
      },
      hp: {
        label: 'Tst int. › Ht-parleur', tests: 'Haut-parleur des alarmes (autotest au démarrage).',
        red: 'Haut-parleur ou câblage endommagé.', yellow: null, page: 245, msgs: [], pannes: []
      },
      batt: {
        label: 'Tst int. › Batt.', tests: 'Batteries internes (autotest au démarrage : relancé seulement en redémarrant l’appareil).',
        red: 'Batterie ou câblage endommagé.', yellow: 'Tension de batterie faible.', page: 245,
        msgs: [['Voyant jaune', 'Tension batterie basse'], ['Voyant rouge', 'Batterie ou câblage endommagé']],
        pannes: ['batteries']
      },
      'mesure-gaz': {
        label: 'Tst int. › Mesure gaz', tests: 'Analyseur de gaz (autotest au démarrage).',
        red: 'Analyseur, câblage ou tuyau endommagé.', yellow: null, page: 245,
        msgs: [['Voyant rouge', 'Module endommagé, câblage ou tuyau d’échantillonnage endommagé']],
        pannes: ['analyseur']
      },
      'calib-debit': {
        label: 'Mesure débit › Calibrage débit', tests: 'Calibration des capteurs de débit LM (inspiratoire et expiratoire). Rouge ou vert uniquement.',
        red: 'Capteur débranché, encrassé ou défectueux, ou débit parasite.', yellow: null, page: 250,
        msgs: [['Flow not 0', 'Mélangeur de gaz frais non étanche, capteur de débit défectueux'], ['Disconnected', 'Prise ou câblage du capteur défectueux'],
          ['Contaminated (insp./exp. wire)', 'Capteur insp. ou exp. encrassé'], ['Failed (insp./exp. wire)', 'Capteur insp. ou exp. défectueux']],
        pannes: ['debit', 'melangeur']
      },
      'ctrl-melangeur': {
        label: 'Respi › Ctrl mélangeur gaz', tests: 'Contrôle du mélangeur de gaz frais et calibration de sa cellule O2 (21 % / 100 %).',
        red: 'Débit hors plage, mélangeur non étanche ou cellule O2 défaillante.', yellow: 'Cellule O2 bientôt épuisée.', page: 247,
        msgs: [['Fresh gas blender: Flow out of permissible range', 'Valve du mélangeur défaillante, dosage O2 de secours non étanche, pression ACG trop basse, occlusion branche gaz frais'],
          ['O2 calibration: System under pressure', 'Mélangeur de gaz frais non étanche (ex. valve bypass)'],
          ['O2 calibration: O2 cell soon exhausted (jaune)', 'Cellule O2 bientôt épuisée'],
          ['O2 calibration: Signal too low / too high / Data not stable', 'Cellule O2 défaillante (ou mélangeur non étanche si signal trop haut)'],
          ['AIR and N2O not available', 'AIR / N2O mal raccordés']],
        pannes: ['melangeur', 'bypass', 'cellule'], yellowPannes: ['cellule']
      },
      'ctrl-propulseur': {
        label: 'Respi › Ctrl gaz propulseur', tests: 'Contrôle du générateur de gaz propulseur (ventilateur). Rouge ou vert uniquement.',
        red: 'Débit de gaz propulseur hors plage, fuite ou blocage.', yellow: null, page: 249,
        msgs: [['Drive gas blender: Flow out of permissible range', 'Valve d’air de secours, capteur de débit insp., valve du générateur, valve plateau, membrane de découplage, verre de regard, joint du port gaz propulseur, module non verrouillé, dôme mal adapté, évaporateur, membrane PEEP'],
          ['Drive gas blender: insp./exp. differ', 'Capteurs de débit défectueux, pièce en Y pas sur l’adaptateur de test'],
          ['Drive gas blender: Pressure too high', 'Résistance après le capteur insp., valve PEEP bloquée']],
        pannes: ['couvercle', 'module', 'debit']
      },
      'tub-systeme': {
        label: 'LM Patientmodul › Tub système', tests: 'Compliance et fuite du système de tuyaux et du module patient (valeurs affichées sous le voyant : Compliance en ml/mbar, Fuite en ml/min).',
        red: 'Fuite importante, pression non atteinte ou valve insp. non étanche.', yellow: 'Fuite > 300 ml/min : utilisable, mais pas en bas débit (vert : < 150 ml/min étanche, ≤ 300 ml/min pas en débit minimal).', page: 251,
        msgs: [['Compl.: pressure not reached / leak too large', 'Valve d’air de secours, capteur de débit, tuyaux, verres de regard, module non verrouillé, dôme ou joint du dôme, câble de mesure gaz, pièce en Y, valve PEEP, membrane de découplage'],
          ['Compl.: pressure rise at zero flow', 'Mélangeur de gaz propulseur non étanche, tiroir auto/manuel'],
          ['Compl.: inspiratory non-return valve leaking', 'Membrane bleue de la valve insp. absente, abîmée ou mal montée']],
        pannes: ['module', 'debit', 'couvercle'], yellowPannes: ['module', 'debit']
      },
      'systeme-complet': {
        label: 'LM Patientmodul › Système complet', tests: 'Fuite du système complet (ballon, APL, absorbeur, soufflet).',
        red: 'Fuite importante ou pression non atteinte.', yellow: 'Fuite > 1000 ml/min : utilisable, mais pas en bas débit (vert : < 500 ml/min étanche, ≤ 1000 ml/min pas en débit minimal).', page: 252,
        msgs: [['Compl.: pressure not reached / leak too large', 'Ballon ou tuyau du ballon, valve plateau, absorbeur CO2 non étanche ou mal adapté, membrane d’excès, APL, joint du tiroir auto/manuel'],
          ['Compl.: pressure rise at zero flow', 'Mélangeur de gaz frais non étanche, port de pression de la membrane d’excès'],
          ['Leak, APL / Leak, bellows', 'APL pas à 20 mbar ou défectueux, dôme mal vissé, joint du support de dôme, soufflet absent']],
        pannes: ['chaux', 'module', 'bypass'], yellowPannes: ['chaux', 'module']
      },
      fio2: {
        label: 'Mesure FiO2 › Calibration', tests: 'Calibration de la cellule FiO2 externe (bloc affiché seulement avec cette option).',
        red: 'Cellule FiO2 défaillante.', yellow: 'Cellule FiO2 bientôt épuisée.', page: 254,
        msgs: [['O2 calibration: O2 cell soon exhausted (jaune)', 'Cellule bientôt épuisée'], ['O2 calibration: signal too low / too high / data not stable', 'Cellule défaillante']],
        pannes: ['cellule']
      }
    },
    states: [
      ['empty', 'Feux vides', 'Test pas encore lancé'],
      ['run', 'Feux blancs alternés', 'Test en cours'],
      ['green', 'Vert', 'Réussi : panne résolue pour ce bloc'],
      ['yellow', 'Jaune', 'Réussi mais avec réserve : appareil utilisable, défaut à corriger'],
      ['red', 'Rouge', 'Échec : panne non résolue, l’appareil ne doit pas être remis en service']
    ]
  };

  // ---------- guides illustrés (clé = id de la panne dans le chatbot) ----------
  // Étape : title, text, media[], warn, tip, screen {ids, state}, link {guide, label}.
  // verify = voyants qui doivent passer au vert pour considérer la panne résolue.
  const S = (ids, state) => ({ ids, state });
  const VERIFY_TXT = 'Relancer le test système complet. La panne est résolue quand ces voyants sont verts et que « Test complet › Accepté en dernier » affiche la date du jour.';
  const guides = {
    chaux: {
      title: 'Changer la chaux sodée de l’absorbeur CO2',
      verify: ['systeme-complet'],
      steps: [
        { title: 'Avant de commencer', text: 'Mettre gants et lunettes : la chaux sodée est corrosive pour les yeux et la peau. Repérer l’absorbeur sous le module patient.',
          warn: 'Pendant une ventilation, faire vite : absorbeur retiré, le circuit est court-circuité (risque de réinhalation de CO2). L’alarme « CO2 absorber removed » est alors normale.', media: ['module-patient-absorbeur'] },
        { title: 'Déverrouiller et retirer l’absorbeur', text: 'Le module patient doit être sur sa station d’accueil. Tourner l’absorbeur dans le sens horaire (3) pour le déverrouiller, puis le sortir de son support.', media: ['co2-retrait-verrouillage'] },
        { title: 'Ouvrir le couvercle', text: 'Retourner l’absorbeur couvercle vers le haut. Tirer la pince (2) vers l’extérieur, relever le couvercle (1) à la verticale dans son guide, puis le sortir.', media: ['co2-ouverture-couvercle'] },
        { title: 'Vider et inspecter le bocal', text: 'Vider la chaux usée. Inspecter le bocal et le joint : remplacer le bocal s’il est fissuré (garantie : 1 an ou 52 cycles). Faire retraiter le bocal (nettoyage / désinfection).', media: ['absorbeur-chaux-remplie'],
          tip: 'Chaux changée de couleur ou CO2 inspiré élevé = capacité d’absorption épuisée.' },
        { title: 'Contrôler le joint et le tamis du couvercle', text: 'Le tamis et le joint doivent être présents et bien montés, face supérieure vers le haut : le joint montre l’inscription OBEN/TOP, le dessous du tamis porte les entretoises.',
          warn: 'Un joint monté à l’envers (UNTEN/DOWN visible) provoque une fuite au test système.', media: ['co2-joint-tamis'] },
        { title: 'Préparer le remplissage', text: 'Poser le couvercle, face intérieure vers le bas, sur un plan ferme et désinfecté. Placer le bocal dans le creux du couvercle, bien aligné. Vérifier que le capuchon de protection (1) est sur l’arrivée de gaz.', media: ['co2-preparation-remplissage'] },
        { title: 'Remplir de chaux neuve', text: 'Remplir au moins jusqu’au repère min (2) et au plus jusqu’au repère max (1).', warn: 'Ne pas utiliser de chaux à base de potassium.', media: ['co2-niveaux-min-max', 'absorbeur-chaux-remplie'] },
        { title: 'Fermer le bocal', text: 'Sortir le bocal du creux du couvercle. Accrocher le couvercle à la verticale dans le guide, le rabattre et fermer avec la pince.',
          warn: 'Le couvercle doit être parfaitement aligné (1), ni décalé ni tordu (2, 3).', media: ['co2-fermeture-couvercle'] },
        { title: 'Réinstaller et verrouiller', text: 'Remettre l’absorbeur dans son support, pince visible à l’avant. Verrouiller en tournant vers la gauche (2) jusqu’à la butée.', media: ['co2-retrait-verrouillage', 'module-patient-absorbeur'] },
        { title: 'Vérifier', text: 'L’alarme « CO2 absorber removed » doit disparaître. ' + VERIFY_TXT, verify: true }
      ]
    },

    bypass: {
      title: 'Remplacer la valve bypass du mélangeur de gaz frais',
      verify: ['ctrl-melangeur', 'systeme-complet'],
      steps: [
        { title: 'Lire l’erreur du test système', text: 'Le voyant Respi › Ctrl mélangeur gaz est rouge, avec « Fresh gas blender: Flow out of permissible range » ou « O2 calibration: System under pressure ». Noter le message et consulter le journal des alarmes.',
          media: ['test-echec-detail'], screen: S(['ctrl-melangeur'], 'red') },
        { title: 'Vérifier les pressions d’alimentation', text: 'Les voyants Alim. gaz doivent être verts et les pressions O2 / AIR / N2O d’au moins 1,1 kPa × 100 (réseau ou bouteilles). Écarter d’abord un problème d’alimentation.',
          media: ['pressions-alimentation'], screen: S(['alim'], 'green') },
        { title: 'Mettre en sécurité', text: 'Mettre hors tension, débrancher le secteur et couper les gaz (réseau et bouteilles).', warn: 'Intervention réservée à un technicien formé : circuit de gaz sous pression.' },
        { title: 'Accéder au mélangeur de gaz frais', text: 'Ouvrir l’appareil et repérer le mélangeur de gaz frais et sa carte adaptateur des valves.', media: ['melangeur-gaz-frais'],
          tip: 'Ne pas confondre avec le mélangeur de gaz propulseur, dont la carte est enfermée dans un boîtier en aluminium.' },
        { title: 'Déposer la valve bypass', text: 'Photographier ou noter le câblage et les raccords, puis démonter la valve bypass défectueuse.', media: ['valve-bypass-cartouche'] },
        { title: 'Monter la valve neuve', text: 'Monter la valve neuve avec des joints neufs et rebrancher exactement comme noté.', media: ['valve-bypass-sachet', 'valve-bypass-cartouche'] },
        { title: 'Test d’étanchéité du circuit de gaz frais', text: 'Refermer, rétablir les gaz et vérifier l’absence de fuite sur le circuit de gaz frais.' },
        { title: 'Calibration O2', text: 'Remettre sous tension : la calibration O2 du mélangeur (21 % puis 100 %) se fait pendant le test système, dans le bloc Respi.' },
        { title: 'Vérifier', text: 'Comparer les débits réglés et mesurés, et vérifier que l’écran du mélangeur est normal (boutons actifs). ' + VERIFY_TXT, media: ['melangeur-ecran-ok'], verify: true }
      ]
    },

    melangeur: {
      title: 'Dépanner le mélangeur de gaz frais',
      verify: ['ctrl-melangeur', 'calib-debit', 'systeme-complet'],
      steps: [
        { title: 'Reconnaître le défaut', text: 'Respi › Ctrl mélangeur gaz est rouge. À l’écran de ventilation, les boutons Air, N2O, O2 % et débit sont grisés : seul le dosage O2 de secours reste disponible.',
          media: ['melangeur-ecran-defaut'], screen: S(['ctrl-melangeur'], 'red') },
        { title: 'Vérifier l’alimentation en gaz', text: 'Contrôler les voyants Alim. gaz et les pressions (au moins 1,1 kPa × 100 par gaz), ainsi que les raccords muraux ou les bouteilles.', media: ['pressions-alimentation'], screen: S(['alim'], 'green') },
        { title: 'En attendant la réparation', text: 'Régler le débit avec le dosage O2 de secours (bague rouge du panneau d’options) et vérifier le réglage de l’évaporateur, car le débit de gaz frais a changé.', media: ['panneau-options'] },
        { title: 'Mettre en sécurité', text: 'Mettre hors tension, débrancher le secteur et couper les gaz.', warn: 'Intervention réservée à un technicien formé.' },
        { title: 'Contrôler le mélangeur', text: 'Ouvrir l’accès au mélangeur de gaz frais : contrôler la carte adaptateur des valves, les connecteurs, les raccords et les tuyaux (occlusion, fuite).', media: ['melangeur-gaz-frais'],
          tip: 'Ne pas confondre avec le mélangeur de gaz propulseur (boîtier en aluminium), traité dans un guide séparé.' },
        { title: 'Remplacer la pièce défectueuse', text: 'Remplacer la valve ou le mélangeur défectueux. Pour une valve bypass, suivre le guide dédié.', link: { guide: 'bypass', label: 'Guide : valve bypass' } },
        { title: 'Test d’étanchéité du circuit de gaz frais', text: 'Rétablir les gaz et vérifier l’absence de fuite.' },
        { title: 'Vérifier', text: 'Comparer débits réglés et mesurés pour O2, AIR et N2O ; l’écran du mélangeur doit être normal. ' + VERIFY_TXT, media: ['melangeur-ecran-ok'], verify: true }
      ]
    },

    couvercle: {
      title: 'Mélangeur de gaz propulseur : remplacer le couvercle du boîtier',
      verify: ['ctrl-propulseur', 'tub-systeme'],
      steps: [
        { title: 'Reconnaître le défaut', text: 'Respi › Ctrl gaz propulseur est rouge (« Drive gas blender: Flow out of permissible range ») ou le circuit patient signale « Compl.: pressure rise at zero flow » (mélangeur de gaz propulseur non étanche).',
          screen: S(['ctrl-propulseur', 'tub-systeme'], 'red') },
        { title: 'Mettre en sécurité', text: 'Mettre hors tension, débrancher le secteur et couper les gaz.', warn: 'Intervention réservée à un technicien formé.' },
        { title: 'Repérer le boîtier', text: 'Ouvrir l’appareil : la carte du mélangeur de gaz propulseur est enfermée dans un boîtier en aluminium fermé par un couvercle vissé.', media: ['gaz-propulseur-boitier'],
          tip: 'Ne pas confondre avec le mélangeur de gaz frais (carte adaptateur des valves à raccords pneumatiques, sans boîtier).' },
        { title: 'Inspection visuelle', text: 'Rechercher fissures, déformation, vis manquantes ou filetages abîmés sur le couvercle.' },
        { title: 'Démonter le couvercle', text: 'Dévisser toutes les vis du couvercle et le déposer.' },
        { title: 'Contrôler la carte', text: 'Vérifier que la carte n’est pas endommagée et que le câble nappe est bien enfiché.', media: ['gaz-propulseur-carte'] },
        { title: 'Monter le couvercle neuf', text: 'Poser le couvercle neuf et serrer toutes les vis, sans pincer le câble nappe.', media: ['gaz-propulseur-boitier'] },
        { title: 'Vérifier', text: VERIFY_TXT, verify: true }
      ]
    },

    cellule: {
      title: 'Remplacer et calibrer la cellule O2 (FiO2)',
      verify: ['fio2', 'ctrl-melangeur'],
      steps: [
        { title: 'Reconnaître le défaut', text: 'Alarmes « FiO2 Sensor Fail », « O2 cell soon exhausted » ou « Calibrate FiO2 cell ». Au test système : voyant jaune = cellule bientôt épuisée, rouge = cellule défaillante (signal trop bas / trop haut / instable).',
          media: ['ecran-mesure-gaz'], screen: S(['fio2', 'ctrl-melangeur'], 'yellow') },
        { title: 'Confirmer par une calibration', text: 'Lancer la calibration FiO2 pour confirmer le défaut avant de changer la cellule.', media: ['fio2-calibration-invite'] },
        { title: 'Débrancher le câble à l’arrière', text: 'Débrancher le câble du capteur sur la prise FiO2 de la face arrière (13).', media: ['face-arriere'] },
        { title: 'Retirer l’ancienne cellule', text: 'Retirer la cellule de son adaptateur sur le module patient (placé à la place du verre de regard inspiratoire).', media: ['fio2-capteur-module', 'module-patient-cable-fio2', 'cellule-o2-panneau-options'],
          tip: 'Variante « cellule dans le piège à eau DRYLINE » : retirer le piège à eau, puis tourner la cellule dans le sens antihoraire avec une pièce.', },
        { title: 'Installer la cellule neuve', text: 'Monter la cellule neuve (Artema OXIMA, REF 60-10351-00 sur vos appareils) et rebrancher le câble.', media: ['cellule-o2-oxima-main', 'cellule-o2-oxima-dessous', 'cellule-o2-artema'] },
        { title: 'Laisser la cellule se stabiliser', text: 'Exposer la cellule à l’air ambiant et attendre que la mesure soit stable.' },
        { title: 'Calibrer à 21 % puis 100 %', text: 'Lancer la calibration : 21 % (air ambiant) puis 100 % (O2). Suivre les invites à l’écran et confirmer avec OK.', media: ['fio2-calibration-invite'] },
        { title: 'Vérifier', text: 'Le bloc de calibration doit afficher le voyant vert et la date du jour, et la mesure O2 doit être cohérente. ' + VERIFY_TXT, media: ['fio2-calibration-ok'], verify: true },
        { title: 'Éliminer l’ancienne cellule', text: 'La cellule contient un électrolyte : l’éliminer en déchets spéciaux.' }
      ]
    },

    debit: {
      title: 'Nettoyer ou remplacer les capteurs de débit LM',
      verify: ['calib-debit', 'ctrl-propulseur'],
      steps: [
        { title: 'Reconnaître le défaut', text: 'Mesure débit › Calibrage débit est rouge avec « Disconnected », « Contaminated » ou « Failed » (insp. ou exp.). Les capteurs sont calibrés à chaque test système.', screen: S(['calib-debit'], 'red') },
        { title: 'Retirer l’absorbeur CO2', text: 'Déverrouiller l’absorbeur (sens horaire) et le sortir.', media: ['co2-retrait-verrouillage'] },
        { title: 'Sortir le module patient', text: 'Tourner le levier de la station d’accueil vers la gauche pour la déverrouiller, puis retirer le module patient.', media: ['module-station-levier'], link: { guide: 'module', label: 'Détail : déposer le module patient' } },
        { title: 'Repérer les capteurs', text: 'Poser le module sur un plan ferme. Les deux capteurs de débit (2) sont tenus par des écrous (1).', media: ['module-capteurs-peep', 'module-patient-raccords'] },
        { title: 'Retirer les capteurs', text: 'Dévisser les écrous (sens antihoraire) et sortir les capteurs de leur support.', media: ['capteur-debit-retrait'] },
        { title: 'Inspecter', text: 'Rechercher salissure, fil de mesure cassé, boîtier fissuré, prise ou joint torique abîmé. Capteur encrassé : nettoyer selon le manuel ; endommagé : remplacer (garantie : 1 an ou 52 cycles).', media: ['capteurs-debit-neufs'] },
        { title: 'Remonter les capteurs', text: 'Insérer chaque capteur côté joint torique dans le module, la prise guidée dans la rainure du support, puis serrer les écrous.',
          warn: 'Une prise mal engagée donne « Disconnected » au test suivant.' },
        { title: 'Remonter module et absorbeur', text: 'Remettre le module sur la station d’accueil, la verrouiller, puis réinstaller l’absorbeur.' },
        { title: 'Vérifier', text: 'Contrôler aussi le Vt mesuré par rapport au Vt réglé sur un poumon test. ' + VERIFY_TXT, verify: true }
      ]
    },

    analyseur: {
      title: 'Dépanner l’analyseur de gaz (piège à eau, ligne)',
      verify: ['mesure-gaz'],
      steps: [
        { title: 'Reconnaître le défaut', text: 'Pas de mesure de CO2 ou d’agent, « Calibrating multi-gas analyser » qui se répète, ou Tst int. › Mesure gaz rouge au démarrage.', screen: S(['mesure-gaz'], 'red') },
        { title: 'Repérer le piège à eau', text: 'Le piège à eau DRYLINE (2) est sur le panneau d’options, en haut à gauche de l’appareil.', media: ['panneau-options'] },
        { title: 'Changer le piège à eau', text: 'Appuyer sur les languettes (1, 2), sortir le piège, ouvrir le couvercle (3) et vider. Le jeter s’il a plus d’un mois.', media: ['piege-eau-ouverture'],
          tip: 'Nouveau-nés : piège et ligne à codage bleu. Adultes et enfants : sans codage bleu.' },
        { title: 'Remettre le piège', text: 'Enfoncer le piège par l’avant jusqu’au clic des deux côtés.' },
        { title: 'Changer la ligne d’échantillonnage', text: 'Raccorder une ligne neuve (luer lock) au piège et à l’adaptateur patient, posé côté patient sur la pièce en Y.' },
        { title: 'Contrôler l’aspiration', text: 'Vérifier qu’il n’y a ni occlusion ni pli sur la ligne.' },
        { title: 'Si le défaut persiste', text: 'Le module multi-gaz (boîtier orange à l’intérieur de l’appareil) est à réparer ou remplacer par le service technique.', media: ['analyseur-gaz-module'] },
        { title: 'Calibration', text: 'Laisser l’auto-calibration se faire au démarrage. Contrôle annuel au gaz étalon : CO2 6 %, N2O 45 %, O2 45 %, desflurane 4 %.' },
        { title: 'Vérifier', text: 'Redémarrer l’appareil (l’autotest Mesure gaz n’est relancé qu’au démarrage), puis faire le test des alarmes de gaz. ' + VERIFY_TXT, verify: true }
      ]
    },

    batteries: {
      title: 'Remplacer les 2 batteries',
      verify: ['batt'],
      steps: [
        { title: 'Reconnaître le défaut', text: 'Icône batterie rouge « 0 min » (défaillance), jaune (faible) ou barrée (non connectée). À l’autotest : Tst int. › Batt. jaune = tension faible, rouge = batterie ou câblage endommagé.',
          media: ['batterie-icones', 'ecran-test-systeme'], screen: S(['batt'], 'yellow') },
        { title: 'Mettre en sécurité', text: 'Éteindre l’appareil et débrancher le secteur.' },
        { title: 'Ouvrir le compartiment batteries', text: 'Accéder au compartiment des 2 batteries.' },
        { title: 'Débrancher les batteries', text: 'Photographier ou noter la polarité et le câblage, puis débrancher les 2 batteries.' },
        { title: 'Installer les batteries neuves', text: 'Monter 2 batteries neuves de même référence, toujours les deux en même temps.' },
        { title: 'Reconnecter', text: 'Rebrancher exactement comme noté.', warn: 'Mauvais branchement = alarme « Battery incorrectly connected ».' },
        { title: 'Charger', text: 'Rebrancher le secteur et charger complètement : icône verte avec le pourcentage.' },
        { title: 'Test d’autonomie', text: 'Débrancher le secteur : l’appareil passe sur batterie (icône blanche avec les minutes restantes). Viser au moins 100 min d’autonomie.' },
        { title: 'Vérifier', text: 'Redémarrer l’appareil : l’autotest Batt. n’est relancé qu’au démarrage. Le voyant doit être vert. Envoyer les anciennes batteries au recyclage (déchets spéciaux).', verify: true }
      ]
    },

    module: {
      title: 'Réviser le module patient (LM Patientmodul)',
      verify: ['tub-systeme', 'systeme-complet', 'ctrl-propulseur'],
      steps: [
        { title: 'Lire l’erreur', text: 'LM Patientmodul › Tub système ou Système complet rouge (ou jaune = fuite), ou Respi › Ctrl gaz propulseur rouge. Lire le message, par exemple « Compl.: leak too large » ou « inspiratory non-return valve leaking ».',
          media: ['test-circuit-patient'], screen: S(['tub-systeme', 'systeme-complet'], 'red') },
        { title: 'Retirer l’absorbeur CO2', text: 'Tourner l’absorbeur dans le sens horaire et le sortir.', media: ['co2-retrait-verrouillage'], warn: 'Le module ne doit jamais être soulevé avec l’absorbeur en place.' },
        { title: 'Déverrouiller la station d’accueil', text: 'Tourner le levier (2) vers la gauche et basculer la station d’accueil vers l’avant.', media: ['module-station-levier'] },
        { title: 'Déposer le module', text: 'Déplier la poignée du loquet (1), la tourner dans le sens antihoraire jusqu’à la verticale (4), puis soulever le module verticalement.',
          warn: 'Ne pas s’appuyer sur le module ni utiliser la valve APL comme poignée.', media: ['module-depose-loquet', 'module-patient-depose'] },
        { title: 'Repérer les éléments', text: 'Module retourné sur un plan ferme : supports de l’absorbeur (1) et du dôme (2), couvercle PEEP (3), raccord du soufflet (4).', media: ['module-dessous-supports'] },
        { title: 'Remplacer la membrane PEEP', text: 'Tourner le couvercle PEEP (baïonnette) dans le sens antihoraire, retirer la membrane, poser la neuve dans le couvercle : le disque métallique doit être visible par le trou du couvercle.', media: ['peep-retrait', 'peep-montage', 'membrane-top'] },
        { title: 'Remplacer les membranes insp. / exp.', text: 'Dévisser le verre de regard (sens antihoraire), retirer le siège, arracher l’ancienne membrane, tirer les deux tiges de la neuve à travers les trous du siège, puis couper les tiges au ras.',
          warn: 'Une membrane retirée ne doit jamais être réutilisée. La membrane inspiratoire bleue mal montée donne « inspiratory non-return valve leaking ».', media: ['valves-membranes-retrait', 'valves-membranes-montage', 'verre-regard-neuf'] },
        { title: 'Contrôler les joints', text: 'Contrôler joints toriques, verres de regard et connecteurs ; remplacer ceux qui sont écrasés ou fendus.', media: ['module-patient-platine-joints', 'module-piece-50'] },
        { title: 'Nettoyer et désinfecter', text: 'Nettoyer et désinfecter selon le manuel avant le remontage.' },
        { title: 'Remonter', text: 'Reposer le module sur la station d’accueil, la pivoter à fond, puis verrouiller. Remettre soufflet, dôme (sens antihoraire) et absorbeur.', warn: 'Station mal pivotée avant verrouillage = risque d’endommager le module.' },
        { title: 'Vérifier', text: 'Tester ensuite sur poumon test : pression, Vt et PEEP. ' + VERIFY_TXT, verify: true }
      ]
    },

    preventif: {
      title: 'Maintenance préventive annuelle (kit 12 mois)',
      verify: ['calib-debit', 'ctrl-melangeur', 'ctrl-propulseur', 'tub-systeme', 'systeme-complet'],
      steps: [
        { title: 'Préparer kit et outils', text: 'Kit 12 mois (joints, membranes, filtre) et outillage, dont la pince à circlips. Vérifier les références avec l’étiquette du kit.', media: ['kit-joints-boite', 'outils-pince-circlips', 'kit-etiquette-pieces'],
          tip: 'Intervalles constructeur : 12 mois (révision + contrôle de sécurité) · 3 ans ou 10 000 h · 6 ans ou 20 000 h.' },
        { title: 'Déposer le module patient', text: 'Retirer l’absorbeur, déverrouiller la station d’accueil et déposer le module.', media: ['module-depose-loquet'], link: { guide: 'module', label: 'Guide : module patient' } },
        { title: 'Membrane PEEP', text: 'Remplacer la membrane PEEP (disque métallique visible par le trou du couvercle).', media: ['peep-retrait', 'peep-montage', 'membrane-top'] },
        { title: 'Membranes insp. / exp.', text: 'Remplacer les deux membranes ; couper les tiges au ras du siège.', media: ['valves-membranes-retrait', 'valves-membranes-montage', 'verre-regard-neuf'] },
        { title: 'Joints du module patient', text: 'Remplacer les joints toriques de la platine et du module.', media: ['module-patient-platine-joints', 'module-patient-depose', 'joint-torique-orange'] },
        { title: 'Piston et joints', text: 'Remplacer les joints toriques du piston avec la pince à circlips (pièces du kit).', media: ['piston-joints', 'outils-pince-circlips'] },
        { title: 'Filtre du ventilateur', text: 'À l’arrière (6) : tirer la grille de protection vers le haut, changer la mousse filtrante, remettre la grille.', media: ['filtre-ventilateur', 'filtre-ventilateur-monte', 'face-arriere'] },
        { title: 'Absorbeur CO2', text: 'Contrôler bocal, joint et tamis du couvercle ; changer la chaux si nécessaire.', link: { guide: 'chaux', label: 'Guide : absorbeur CO2' } },
        { title: 'Batteries', text: 'Contrôler l’autonomie (au moins 100 min) ; remplacer les 2 batteries si besoin.', link: { guide: 'batteries', label: 'Guide : batteries' } },
        { title: 'Calibrations', text: 'Calibrer la cellule FiO2 / O2 et contrôler l’analyseur de gaz.', link: { guide: 'cellule', label: 'Guide : cellule O2' } },
        { title: 'Test système et test des alarmes', text: 'Remonter le module, lancer le test système complet puis le test des alarmes. ' + VERIFY_TXT, verify: true },
        { title: 'Sécurité électrique et rapport', text: 'Contrôle de sécurité électrique (EN 60601-1), nettoyage, inspection visuelle, puis rapport et étiquette de la prochaine révision.' }
      ]
    }
  };

  window.GMMedia = { items, guides, test: TEST, get: (id) => items[id] || null };
})();
