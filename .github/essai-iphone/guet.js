// posé dans la page : relève à chaque image la place et l'opacité de chaque élément qui porte un texte ou une icône
(() => {
  const G = window.__guet = { sauts: [], clics: [], ecran: '', images: 0, lents: 0, vus: {} };
  const nom = e => { let s = e.tagName.toLowerCase(); if (e.id) return '#' + e.id; if (e.classList.length) s += '.' + [...e.classList].slice(0, 2).join('.'); for (const a of ['data-act', 'data-m', 'data-a', 'data-go']) if (e.getAttribute(a)) s += `[${a}=${e.getAttribute(a)}]`; const p = e.closest('[id]'); return (p ? '#' + p.id + ' ' : '') + s; };
  G.nom = nom;
  const ids = new WeakMap(); let n = 0, avant = null, tAv = 0, dernier = '', tClic = 0;
  document.addEventListener('click', e => { const b = e.target.closest('button,a,[role=button],[role=switch],[data-act],input,select,label') || e.target; if (b && b.nodeType === 1) { dernier = nom(b); tClic = performance.now(); G.clics.push(dernier); } }, true);
  addEventListener('popstate', () => { dernier = 'retour'; tClic = performance.now(); }, true);
  const opac = e => { let o = 1; for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden') return 0; o *= +c.opacity; if (o < .02) return 0; } return o; };
  const prendre = () => { const m = new Map(), W = innerWidth, H = innerHeight;
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); const r = document.createRange(); let x, k = 0;
    while ((x = w.nextNode()) && k < 900) { const t = x.data.trim(); if (!t) continue; const p = x.parentElement; if (!p || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|OPTION)$/.test(p.tagName) || p.closest('.sr,#toast,svg')) continue;
      if (!p.checkVisibility()) continue; r.selectNodeContents(x); const b = r.getBoundingClientRect(); if (b.width < 2 || b.bottom < 0 || b.top > H || b.right < 0 || b.left > W) continue;
      const o = opac(p); if (o < .05) continue; let id = ids.get(x); if (!id) { id = ++n; ids.set(x, id); } k++;
      m.set(id, { t: t.slice(0, 26), x: b.left, y: b.top, o, p, n: x, fs: b.height }); }
    return m; };
  let h2 = null, h1 = null;                                       // deux images plus tôt, une image plus tôt
  const cle = (S, t) => S.t + '|' + t;
  const mc = new MessageChannel(); let tt = 0; mc.port1.onmessage = () => suite(tt); const boucle = t => { requestAnimationFrame(boucle); tt = t; mc.port2.postMessage(0); };
  const suite = t => { if (!document.body || G.pause) return; G.images++;
    const dt = t - tAv; tAv = t; if (dt > 60) G.lents++;
    const c = prendre(); const depuis = Math.round(t - tClic);
    if (h1 && h2 && dt < 70) {
      const lot = [];
      for (const [id, a] of h1.m) { const b = c.get(id), z = h2.m.get(id); if (!b || !z) continue;
        const v0 = Math.hypot(a.x - z.x, a.y - z.y), v1 = Math.hypot(b.x - a.x, b.y - a.y);
        // un mot bien visible, immobile, qui change de place d'une image à l'autre
        if (v0 < 1.5 && v1 > 9 && a.o > .25 && b.o > .25) lot.push({ id, t: a.t, dx: Math.round(b.x - a.x), dy: Math.round(b.y - a.y), o: +a.o.toFixed(2), e: nom(a.p) }); }
      if (lot.length) G.att = { lot, t0: t, depuis, dernier, ecran: G.ecran, c };
      // un mot qui disparaît d'un coup puis revient : clignotement
      for (const [id, a] of h1.m) if (!c.has(id) && a.o > .6) disp.set(cle(a, Math.round(a.y / 6)), { t, a });
      for (const [id, b] of c) if (!h1.m.has(id) && b.o > .6) { const k = cle(b, Math.round(b.y / 6)), d = disp.get(k); if (d && t - d.t > 20 && t - d.t < 700) G.sauts.push({ g: 'clignote', ecran: G.ecran, apres: dernier, ms: depuis, trou: Math.round(t - d.t), mots: [b.t], e: nom(b.p) }); disp.delete(k); }
    }
    // confirmation : à l'image suivante le mot s'est arrêté (sinon c'est le début d'un glissement)
    if (G.att && G.att.t0 !== t) { const L = G.att.lot.filter(l => { const p = G.att.c.get(l.id), b = c.get(l.id); return p && b && Math.hypot(b.x - p.x, b.y - p.y) < Math.hypot(l.dx, l.dy) * .25; });
      if (L.length) G.sauts.push({ g: 'saute', ecran: G.att.ecran, apres: G.att.dernier, ms: G.att.depuis, nb: L.length, mots: L.slice(0, 4).map(l => `${l.t} (${l.dx},${l.dy})`), e: L[0].e, h: Math.round(scrollY) }); G.att = null; }
    h2 = h1; h1 = { m: c }; };
  const disp = new Map(); G.raz = () => { h1 = h2 = null; G.att = null; disp.clear(); };
  requestAnimationFrame(boucle);
  setInterval(() => { try { const s = JSON.stringify(G.sauts.slice(-60)); if (G.sauts.length && s !== G.mis) { G.mis = s; localStorage.setItem('tee.guet' + (G.k ||= Date.now()), s); } } catch (e) {} }, 700);
  addEventListener('error', e => { G.sauts.push({ g: 'ERREUR', mots: [String(e.message)], e: '' }); });
  G.boutons = () => [...document.querySelectorAll('button,a[href],[role=button],[role=switch],input,select')].filter(e => { if (!e.checkVisibility() || e.disabled) return false; const b = e.getBoundingClientRect(); return b.width > 4 && b.bottom > 0 && b.top < innerHeight && b.left < innerWidth && b.right > 0 && opac(e) > .1; }).map(e => { const b = e.getBoundingClientRect(); const x = Math.min(innerWidth - 2, Math.max(1, b.left + b.width / 2)), y = Math.min(innerHeight - 2, Math.max(1, b.top + b.height / 2)); const h = document.elementFromPoint(x, y); return { n: nom(e), t: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 30), couvert: b.width>=innerWidth-2&&false?'':!(h && (e.contains(h) || h.contains(e))) ? (h ? nom(h) : 'rien') : '', w: Math.round(b.width), h: Math.round(b.height) }; });
})();
