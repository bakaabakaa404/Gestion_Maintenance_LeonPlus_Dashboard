/* Module « Guides de réparation » : liste des guides, simulateur de l'écran de test, lecteur pas à pas.
   Données : media.js (images, guides, voyants). Page enregistrée dans app.js (route #/guides[/id[/étape]]). */
(function () {
  'use strict';

  const M = () => window.GMMedia;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = (name) => `<i data-lucide="${name}" aria-hidden="true"></i>`;
  const paint = () => { if (window.lucide) window.lucide.createIcons(); };
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/['’`]/g, ' ').replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();

  // ---------- classement des guides ----------
  const CATS = [
    ['circuit', 'Circuit patient', 'wind'],
    ['gaz', 'Gaz et mélangeurs', 'flask-conical'],
    ['mesure', 'Mesure O2 et gaz', 'activity'],
    ['elec', 'Alimentation électrique', 'battery-charging'],
    ['prev', 'Maintenance préventive', 'calendar-check']
  ];
  // tech = intervention réservée à un technicien habilité Löwenstein
  const META = {
    chaux: { cat: 'circuit', keys: ['chaux', 'sodee', 'soda', 'absorbeur', 'absorber', 'bocal', 'co2 absorber', 'co2 inspire'] },
    module: { cat: 'circuit', keys: ['module patient', 'patientmodul', 'peep', 'membrane', 'valve inspiratoire', 'valve expiratoire', 'fuite', 'soufflet', 'perte de pression', 'pression non atteinte', 'etancheite', 'leak', 'compliance', 'dome', 'systeme patient'] },
    debit: { cat: 'circuit', keys: ['capteur de debit', 'capteur debit', 'flow sensor', 'flowsensor', 'no flow', 'volume', 'calibrage debit', 'contaminated', 'disconnected'] },
    melangeur: { cat: 'gaz', tech: true, keys: ['melangeur', 'melangeur de gaz frais', 'gaz frais', 'blender', 'fresh gas', 'flow out of permissible', 'air n2o', 'electrovanne', 'alimentation en gaz'] },
    bypass: { cat: 'gaz', tech: true, keys: ['valve bypass', 'bypass', 'by pass', 'system under pressure'] },
    couvercle: { cat: 'gaz', tech: true, keys: ['couvercle', 'melangeur de gaz propulseur', 'gaz propulseur', 'propulseur', 'drive gas', 'boitier', 'capot'] },
    cellule: { cat: 'mesure', keys: ['cellule', 'cellule o2', 'fio2', 'oxygene', 'oxygen', 'sensor fail', 'calibrate', 'exhausted', 'epuisee', 'etalonner'] },
    analyseur: { cat: 'mesure', keys: ['analyseur', 'multi gaz', 'multigaz', 'mesure des gaz', 'mesure gaz', 'piege a eau', 'dryline', 'ligne d echantillonnage', 'capnographie', 'co2 mesure'] },
    batteries: { cat: 'elec', tech: true, keys: ['batterie', 'batteries', 'battery', 'autonomie', 'accu', 'battery failure', 'alimentation electrique'] },
    preventif: { cat: 'prev', tech: true, keys: ['preventif', 'preventive', 'kit', 'revision', 'entretien', 'annuel', 'maintenance annuelle'] }
  };

  /** Guides correspondant à un texte libre (symptôme, cause, alarme…), du plus probable au moins probable. */
  function match(text) {
    const q = ' ' + norm(text) + ' ';
    if (!q.trim()) return [];
    return Object.entries(META).map(([id, m]) => {
      let s = 0;
      m.keys.forEach((k) => {
        const nk = norm(k);
        if (q.includes(' ' + nk + ' ')) s += nk.includes(' ') ? 3 : 2;
        else if (nk.length > 4 && q.includes(nk)) s += 1;
      });
      return { id, score: s };
    }).filter((r) => r.score >= 2 && M().guides[r.id]).sort((a, b) => b.score - a.score);
  }

  const guideHref = (id, step) => `#/guides/${encodeURIComponent(id)}${step ? `/${step}` : ''}`;
  const indLabel = (id) => (M().test.ind[id] || {}).label || id;

  // ---------- écran du test système ----------
  const COLORS = ['red', 'yellow', 'green'];
  const COLOR_FR = { red: 'rouge', yellow: 'jaune', green: 'vert' };
  const CYCLE = [null, 'green', 'yellow', 'red'];
  const lights = (state) => `<span class="ts-lights" aria-hidden="true">${COLORS.map((c) => `<i class="${c === state ? c : ''}"></i>`).join('')}</span>`;
  const indChips = (ids, state = 'green') => ids.map((id) => `<span class="ts-chip">${lights(state)}${esc(indLabel(id))}</span>`).join(' ');

  /** Réplique de l'écran « Test Syst ». sim = état du simulateur (lignes cliquables), sinon lignes hi en surbrillance. */
  function screenHtml({ hi = [], state = null, sim = null, caption = '' } = {}) {
    const T = M().test;
    const cols = T.layout.map((col) => '<div class="ts-col">' + col.map((b) => {
      const relevant = b.rows.some(([id]) => hi.includes(id));
      if (!sim && !relevant && /option/.test(b.title)) return ''; // bloc FiO2 : seulement s'il est concerné
      return `<div class="ts-block"><div class="ts-bt">${esc(b.title)}</div>` + b.rows.map(([id, label, unit]) => {
        // lignes de valeurs (Compliance, Fuite) : pas de voyant, comme sur la machine
        if (id === '=') return `<div class="ts-row ts-val"><span class="ts-l">${esc(label)}</span><span class="ts-unit">${esc(unit)} <b>–</b></span></div>`;
        if (sim) {
          const key = `${id}|${label}`;
          const st = sim[key] || null;
          return `<button type="button" class="ts-row${st ? ' set' : ''}" data-row="${esc(key)}" aria-label="${esc(b.title)} › ${esc(label)} : ${st ? COLOR_FR[st] : 'non renseigné'}. Appuyer pour changer.">` +
            `<span class="ts-l">${esc(label)}</span>${lights(st)}</button>`;
        }
        const on = hi.includes(id);
        return `<div class="ts-row${on ? ' hi' : ''}"><span class="ts-l">${esc(label)}</span>${lights(on ? state : null)}</div>`;
      }).join('') + '</div>';
    }).join('') + '</div>').join('');
    const summary = hi.length ? `Écran Test Syst : ${hi.map(indLabel).join(', ')}${state ? ` en ${COLOR_FR[state]}` : ''}` : 'Écran Test Syst';
    const foot = sim ? 'Test complet · Accepté en dernier' : `Test complet · Accepté en dernier : <b>${state === 'green' ? 'date du jour' : state ? 'ancienne date' : '—'}</b>`;
    return `<figure class="ts"><div class="ts-screen"${sim ? '' : ` role="img" aria-label="${esc(summary)}"`}><div class="ts-title">Test Syst</div>` +
      `<div class="ts-grid">${cols}</div><div class="ts-foot">${foot}</div></div>${caption ? `<figcaption>${caption}</figcaption>` : ''}</figure>`;
  }

  // ---------- simulateur : voyants saisis → guides probables ----------
  const sim = {};
  let simMsg = '';

  function allMessages() {
    const out = [];
    Object.entries(M().test.ind).forEach(([ind, d]) => d.msgs.forEach(([m, c]) => { if (!/^Voyant/.test(m)) out.push({ ind, m, c }); }));
    return out;
  }

  function diagnose() {
    const T = M().test;
    const rank = { green: 1, yellow: 2, red: 3 };
    const worst = {};
    Object.entries(sim).forEach(([key, st]) => {
      const ind = key.split('|')[0];
      if (st && (!worst[ind] || rank[st] > rank[worst[ind]])) worst[ind] = st;
    });
    const cand = {};
    const add = (g, w, why) => {
      if (!M().guides[g]) return;
      const c = cand[g] || (cand[g] = { id: g, score: 0, why: [], inds: new Set() });
      c.score += w;
      if (!c.why.includes(why)) c.why.push(why);
    };
    Object.entries(worst).forEach(([ind, st]) => {
      if (st === 'green') return;
      const d = T.ind[ind];
      const list = (st === 'yellow' && d.yellowPannes) || d.pannes;
      list.forEach((g, i) => { add(g, (3 - i) * (st === 'red' ? 1 : 0.8), `${d.label} : ${COLOR_FR[st]}`); cand[g] && cand[g].inds.add(ind); });
    });
    const msg = simMsg && allMessages().find((x) => norm(x.m) === norm(simMsg));
    if (msg) {
      const g = (match(msg.m + ' ' + msg.c)[0] || {}).id || T.ind[msg.ind].pannes[0];
      add(g, 4, `Message « ${msg.m} »`);
      if (cand[g]) cand[g].inds.add(msg.ind);
    }
    const set = Object.values(worst);
    return {
      results: Object.values(cand).sort((a, b) => b.score - a.score).slice(0, 3),
      anySet: set.length > 0 || !!msg, allGreen: set.length > 0 && set.every((s) => s === 'green') && !msg,
      anyRed: set.includes('red'), msg, worst
    };
  }

  // messages d'erreur à chercher à l'écran pour un guide : couleur du voyant + messages propres au guide
  function msgsFor(gid, inds, worst) {
    const list = [...inds].flatMap((ind) => {
      const all = M().test.ind[ind].msgs.filter(([m]) => !/^Voyant/.test(m));
      const yellowOnes = all.filter(([m]) => /jaune/.test(m));
      return worst[ind] === 'yellow' && yellowOnes.length ? yellowOnes : all.filter(([m]) => !/jaune/.test(m));
    });
    const own = list.filter(([m, c]) => match(m + ' ' + c).some((r) => r.id === gid));
    return (own.length ? own : list).map(([m]) => m.replace(/ \(jaune\)$/, '')).slice(0, 3);
  }

  function simOutHtml() {
    const r = diagnose();
    if (!r.anySet) return `<div class="gd-empty">${icon('mouse-pointer-click')}<p>Touchez chaque voyant pour reproduire l’écran de la machine : <b>vide → vert → jaune → rouge</b>. Les guides probables s’affichent ici.</p></div>`;
    if (r.allGreen) return `<div class="notice good">${icon('circle-check')}<div><b>Tous les tests renseignés sont verts.</b> Aucune panne détectée par le test système : si c’est après une réparation, la panne peut être clôturée (vérifier que « Accepté en dernier » affiche la date du jour).</div></div>`;
    let h = r.anyRed ? `<div class="notice warn">${icon('shield-alert')}<div><b>Voyant rouge :</b> panne non résolue, ne pas remettre l’appareil en service.</div></div>` : '';
    if (r.msg) h += `<p class="gd-msg"><b>Causes possibles pour « ${esc(r.msg.m)} » :</b> ${esc(r.msg.c)}</p>`;
    h += '<ol class="gd-results">' + r.results.map((c, i) => {
      const g = M().guides[c.id];
      const msgs = msgsFor(c.id, c.inds, r.worst);
      return `<li class="gd-result"><div class="gd-rank">${i + 1}</div><div class="gd-rbody">` +
        `<a class="gd-rtitle" href="${guideHref(c.id)}">${esc(g.title)}</a>` +
        `<p class="gd-why">${c.why.map(esc).join(' · ')}</p>` +
        (msgs.length ? `<p class="gd-why">Messages possibles à l’écran : ${msgs.map((m) => `<code>${esc(m)}</code>`).join(' ')}</p>` : '') +
        `</div><a class="btn ${i === 0 ? 'primary' : ''} gd-open" href="${guideHref(c.id)}">${icon('book-open-check')}<span>Ouvrir</span></a></li>`;
    }).join('') + '</ol>';
    return h;
  }

  // ---------- visionneuse d'image ----------
  let lb = null;
  function openImage(id) {
    const m = M().get(id);
    if (!m) return;
    if (!lb) {
      lb = document.createElement('dialog');
      lb.className = 'cb-lightbox';
      lb.setAttribute('aria-label', 'Image agrandie');
      lb.innerHTML = `<button type="button" class="icon-btn cb-lb-close" aria-label="Fermer l’image">${icon('x')}</button><div class="cb-lb-scroll"><img alt=""></div><p class="cb-lb-cap"></p>`;
      document.body.append(lb);
      lb.querySelector('.cb-lb-close').addEventListener('click', () => lb.close());
      lb.addEventListener('click', (e) => {
        if (e.target.tagName === 'IMG') lb.classList.toggle('zoomed');
        else if (e.target === lb || e.target.classList.contains('cb-lb-scroll')) lb.close();
      });
      paint();
    }
    const img = lb.querySelector('img');
    lb.classList.remove('zoomed');
    img.src = m.src; img.alt = m.alt; img.width = m.w; img.height = m.h;
    lb.querySelector('.cb-lb-cap').innerHTML = `${esc(m.caption)} <span>· ${esc(credit(m))} · touchez l’image pour zoomer</span>`;
    lb.showModal();
  }
  const credit = (m) => (m.kind === 'manuel' ? `Manuel utilisateur leon plus, p. ${m.page}` : 'Photo terrain');

  function figure(id) {
    const m = M().get(id);
    if (!m) return '';
    const srcset = m.kind === 'photo' ? ` srcset="${esc(m.sm)} 480w, ${esc(m.src)} 1600w" sizes="(max-width: 860px) 92vw, 520px"` : '';
    return `<figure class="cb-fig"><button type="button" data-img="${esc(id)}" aria-label="Agrandir l’image : ${esc(m.alt)}"><img src="${esc(m.src)}"${srcset} alt="${esc(m.alt)}" width="${m.w}" height="${m.h}" decoding="async"></button>` +
      `<figcaption>${esc(m.caption)} <span class="muted">· ${esc(credit(m))}</span></figcaption></figure>`;
  }

  // ---------- pannes ouvertes liées à un guide ----------
  function openPannesFor(id) {
    const D = window.GMApp && window.GMApp.data;
    const isOpen = window.GMStore && window.GMStore.isOpenPanne;
    if (!D || !isOpen) return [];
    return D.pannes.filter((p) => isOpen(p) && (match([p.desc, p.cause, p.alarm, p.family].filter(Boolean).join(' '))[0] || {}).id === id);
  }

  // ---------- page : liste + simulateur ----------
  function indexPage() {
    const G = M().guides;
    const msgs = allMessages();
    const cards = CATS.map(([cat, label, ic]) => {
      const ids = Object.keys(META).filter((id) => META[id].cat === cat && G[id]);
      if (!ids.length) return '';
      return `<div class="gd-cat" data-cat="${cat}"><h3>${icon(ic)}${esc(label)}</h3><div class="gd-grid">` + ids.map((id) => {
        const g = G[id];
        const first = g.steps.flatMap((s) => s.media || [])[0];
        const m = first && M().get(first);
        const open = openPannesFor(id).length;
        return `<a class="gd-card" href="${guideHref(id)}" data-search="${esc(norm(g.title + ' ' + META[id].keys.join(' ')))}">` +
          `<span class="gd-thumb">${m ? `<img src="${esc(m.sm)}" alt="" width="${m.w}" height="${m.h}" loading="lazy" decoding="async">` : icon('book-open-check')}</span>` +
          `<span class="gd-cbody"><strong>${esc(g.title)}</strong><span class="gd-meta">${g.steps.length} étapes${META[id].tech ? ' · <span class="tag">Technicien habilité</span>' : ''}${open ? ` · <span class="badge bad">${open} panne${open > 1 ? 's' : ''} ouverte${open > 1 ? 's' : ''}</span>` : ''}</span>` +
          `<span class="gd-res">Résolu quand ${g.verify.map((v) => `<span class="ts-dot"></span>${esc(indLabel(v).split(' › ')[1] || indLabel(v))}`).join(', ')} au vert</span></span></a>`;
      }).join('') + '</div></div>';
    }).join('');

    const html = `
      <section class="card gd-sim" aria-labelledby="sim-t">
        <div class="card-h"><div><h2 id="sim-t">Diagnostic par l’écran de test</h2><p>Reproduisez les voyants affichés par la machine (écran « Test Syst ») : les guides adaptés s’affichent.</p></div>
          <button type="button" class="btn" id="simReset">${icon('rotate-ccw')}<span>Réinitialiser</span></button></div>
        <div class="card-b gd-sim-body">
          <div class="gd-sim-screen">
            <div id="simScreen">${screenHtml({ sim })}</div>
            <label class="gd-msg-field" for="simMsg">Message d’erreur affiché (facultatif)</label>
            <input type="search" id="simMsg" list="simMsgs" placeholder="Ex. Fresh gas blender: Flow out of permissible range" value="${esc(simMsg)}" autocomplete="off">
            <datalist id="simMsgs">${msgs.map((x) => `<option value="${esc(x.m)}"></option>`).join('')}</datalist>
          </div>
          <div class="gd-sim-out" id="simOut" aria-live="polite">${simOutHtml()}</div>
        </div>
      </section>
      <section class="card" aria-labelledby="gl-t">
        <div class="card-h"><div><h2 id="gl-t">Tous les guides</h2><p>Procédures illustrées pas à pas, avec les voyants à contrôler en fin de réparation.</p></div>
          <div class="search gd-search">${icon('search')}<label class="sr-only" for="gdSearch">Rechercher un guide</label><input type="search" id="gdSearch" placeholder="Rechercher : batterie, fuite, cellule…"></div></div>
        <div class="card-b">${cards}<p class="muted gd-none" id="gdNone" hidden>Aucun guide ne correspond à cette recherche.</p></div>
      </section>`;

    const mount = () => {
      const screen = document.getElementById('simScreen');
      const out = document.getElementById('simOut');
      const refresh = (focusKey) => {
        screen.innerHTML = screenHtml({ sim });
        out.innerHTML = simOutHtml();
        paint();
        if (focusKey) { const b = screen.querySelector(`[data-row="${CSS.escape(focusKey)}"]`); if (b) b.focus(); }
      };
      screen.addEventListener('click', (e) => {
        const b = e.target.closest('[data-row]');
        if (!b) return;
        const k = b.dataset.row;
        sim[k] = CYCLE[(CYCLE.indexOf(sim[k] || null) + 1) % CYCLE.length];
        if (!sim[k]) delete sim[k];
        refresh(k);
      });
      document.getElementById('simReset').addEventListener('click', () => {
        Object.keys(sim).forEach((k) => delete sim[k]);
        simMsg = '';
        document.getElementById('simMsg').value = '';
        refresh();
      });
      document.getElementById('simMsg').addEventListener('input', (e) => { simMsg = e.target.value; out.innerHTML = simOutHtml(); paint(); });
      const search = document.getElementById('gdSearch');
      search.addEventListener('input', () => {
        const q = norm(search.value);
        let any = false;
        document.querySelectorAll('.gd-cat').forEach((cat) => {
          let n = 0;
          cat.querySelectorAll('.gd-card').forEach((c) => { const ok = !q || c.dataset.search.includes(q); c.hidden = !ok; if (ok) n++; });
          cat.hidden = !n;
          any = any || n > 0;
        });
        document.getElementById('gdNone').hidden = any;
      });
    };
    return { html, mount };
  }

  // ---------- page : lecteur d'un guide ----------
  let view = null; // { id, idx } du guide affiché

  function stepHtml(g, i) {
    const s = g.steps[i];
    return `<h3 class="gd-step-title"><span class="cb-step-n">${i + 1}</span>${esc(s.title)}</h3><p>${esc(s.text)}</p>` +
      (s.warn ? `<div class="notice warn">${icon('triangle-alert')}<div><b>Attention :</b> ${esc(s.warn)}</div></div>` : '') +
      (s.tip ? `<div class="notice">${icon('info')}<div>${esc(s.tip)}</div></div>` : '') +
      (s.media && s.media.length ? `<div class="cb-guide-media${s.media.length > 1 ? ' multi' : ''}">${s.media.map(figure).join('')}</div>` : '') +
      (s.screen ? screenHtml({ hi: s.screen.ids, state: s.screen.state, caption: `Au test système : ${s.screen.ids.map(indLabel).map(esc).join(', ')} en <b>${COLOR_FR[s.screen.state]}</b>.` }) : '') +
      (s.verify ? screenHtml({ hi: g.verify, state: 'green', caption: '<b>Attendu après réparation :</b> ' + g.verify.map(indLabel).map(esc).join(', ') + ' au vert. Jaune = utilisable, défaut à corriger. Rouge = panne non résolue.' }) : '') +
      (s.link ? `<p><a class="btn" href="${guideHref(s.link.guide)}">${icon('arrow-right')}<span>${esc(s.link.label)}</span></a></p>` : '');
  }

  function guidePage(id, stepParam) {
    const g = M().guides[id];
    if (!g) return { html: `<section class="card"><div class="card-b"><p>Ce guide n’existe pas.</p><p><a class="btn" href="#/guides">${icon('arrow-left')}<span>Tous les guides</span></a></p></div></section>`, mount() {} };
    const idx = Math.min(Math.max(0, (parseInt(stepParam, 10) || 1) - 1), g.steps.length - 1);
    view = { id, idx };
    const cat = CATS.find((c) => c[0] === META[id].cat);
    const open = openPannesFor(id);
    const html = `
      <div class="gd-view">
        <a class="gd-back" href="#/guides">${icon('arrow-left')}<span>Tous les guides</span></a>
        <section class="card gd-head">
          <div class="card-b">
            <p class="gd-meta">${cat ? `${esc(cat[1])} · ` : ''}${g.steps.length} étapes${META[id].tech ? ' · <span class="tag">Technicien habilité</span>' : ''}</p>
            <h2>${esc(g.title)}</h2>
            <p class="gd-resolved"><b>Panne résolue quand ces voyants sont verts</b> au test système : ${indChips(g.verify)}</p>
            ${open.length ? `<div class="notice warn">${icon('triangle-alert')}<div><b>${open.length === 1 ? '1 panne ouverte' : `${open.length} pannes ouvertes`} concernée${open.length > 1 ? 's' : ''} :</b> ${open.map((p) => `<a href="#/pannes/${encodeURIComponent(p.id)}">${esc(p.code)} — ${esc(p.desc || 'Panne')}</a>`).join(' · ')}</div></div>` : ''}
          </div>
        </section>
        <div class="gd-layout">
          <nav class="card gd-steps" aria-label="Étapes du guide"><ol>${g.steps.map((s, i) => `<li><button type="button" data-step="${i}"${i === idx ? ' aria-current="step"' : ''}><span class="n">${i + 1}</span><span class="t">${esc(s.title)}</span></button></li>`).join('')}</ol></nav>
          <section class="card gd-step" aria-labelledby="gdStepTitle">
            <div class="gd-progress" aria-hidden="true"><span></span></div>
            <div class="card-b" id="gdStep" tabindex="-1"></div>
            <div class="gd-nav">
              <button type="button" class="btn" id="gdPrev">${icon('chevron-left')}<span>Précédent</span></button>
              <span class="gd-count" id="gdCount" aria-live="polite"></span>
              <button type="button" class="btn primary" id="gdNext"></button>
            </div>
          </section>
        </div>
      </div>`;

    const mount = () => {
      const body = document.getElementById('gdStep');
      const go = (i, focus) => {
        if (i >= g.steps.length) { location.hash = '#/guides'; return; }
        view.idx = Math.min(Math.max(0, i), g.steps.length - 1);
        body.innerHTML = stepHtml(g, view.idx);
        const t = body.querySelector('.gd-step-title');
        if (t) t.id = 'gdStepTitle';
        document.getElementById('gdCount').textContent = `Étape ${view.idx + 1} sur ${g.steps.length}`;
        document.querySelector('.gd-progress span').style.width = `${((view.idx + 1) / g.steps.length) * 100}%`;
        document.getElementById('gdPrev').disabled = view.idx === 0;
        const last = view.idx === g.steps.length - 1;
        document.getElementById('gdNext').innerHTML = last ? `${icon('check')}<span>Terminer</span>` : `<span>Suivant</span>${icon('chevron-right')}`;
        document.querySelectorAll('.gd-steps [data-step]').forEach((b) => (Number(b.dataset.step) === view.idx ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
        const cur = document.querySelector('.gd-steps [aria-current]');
        if (cur) cur.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        history.replaceState(null, '', guideHref(id, view.idx + 1));
        paint();
        if (focus) {
          body.focus({ preventScroll: true });
          const top = document.querySelector('.gd-step').getBoundingClientRect().top;
          if (top < 0 || top > window.innerHeight * 0.5) document.querySelector('.gd-step').scrollIntoView({ block: 'start' });
        }
      };
      go(view.idx, false);
      document.getElementById('gdPrev').addEventListener('click', () => go(view.idx - 1, true));
      document.getElementById('gdNext').addEventListener('click', () => go(view.idx + 1, true));
      document.querySelector('.gd-steps').addEventListener('click', (e) => { const b = e.target.closest('[data-step]'); if (b) go(Number(b.dataset.step), true); });
      // balayage horizontal au doigt
      let sx = null; let sy = 0;
      body.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
      body.addEventListener('touchend', (e) => {
        if (sx == null) return;
        const dx = e.changedTouches[0].clientX - sx; const dy = e.changedTouches[0].clientY - sy;
        sx = null;
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5 && !(dx < 0 && view.idx === g.steps.length - 1)) go(view.idx + (dx < 0 ? 1 : -1), true);
      });
      view.go = go;
    };
    return { html, mount, title: g.title };
  }

  // flèches du clavier dans le lecteur (sauf dans un champ ou une fenêtre ouverte)
  document.addEventListener('keydown', (e) => {
    if (!view || !view.go || !document.querySelector('.gd-view') || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest('input, textarea, select, dialog') || document.querySelector('dialog[open]')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); view.go(view.idx + 1, true); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); view.go(view.idx - 1, true); }
  });
  // agrandissement des images (délégation : fonctionne sur toutes les pages)
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-img]');
    if (b && !b.closest('.cb-panel')) openImage(b.dataset.img);
  });

  /** Rendu de la page, appelé par app.js : route.param = id du guide, route.sub = numéro d'étape. */
  function page(route) {
    view = null;
    return route && route.param ? guidePage(route.param, route.sub) : indexPage();
  }

  window.GMGuides = { page, match, guideHref, indLabel, screenHtml, openImage, meta: META };
})();
