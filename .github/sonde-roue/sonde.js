// PROVISOIRE (fil « Faire vibrer les numéros du Repérage ») : posé dans la page de l'app du simulateur seulement.
// Note ce qui arrive à la ligne des numéros du Repérage quand un doigt la fait tourner : touchers, défilements, vibrations demandées, réponse du téléphone.
// Le journal part dans la mémoire de la page (tee.sonde), que le téléphone recopie dans memoire.json : le script le relit à la fin.
(() => {
  const J = [], dire = m => { J.push(`${Date.now()} ${m}`); sale = performance.now(); };
  let sale = 0, ecrit = 0, n = 0;
  window.__sonde = { J, dire };
  setInterval(() => { if (!sale || sale === ecrit || performance.now() - sale < 600) return; ecrit = sale; try { localStorage.setItem('tee.sonde', JSON.stringify(J.slice(-2500))); } catch (e) {} }, 400);
  const nom = e => !e || e.nodeType !== 1 ? String(e && e.nodeName) : e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.classList.length ? '.' + [...e.classList].join('.') : '') + (e.dataset && e.dataset.n ? `[n=${e.dataset.n}]` : '');
  const chaine = e => { const o = []; for (let x = e; x && x.nodeType === 1 && o.length < 7; x = x.parentElement) { const c = getComputedStyle(x); o.push(`${nom(x)}{ta:${c.touchAction},pe:${c.pointerEvents},op:${c.opacity}${x.inert ? ',inert' : ''}}`); } return o.join(' < '); };
  // tout toucher de la page, avec ce qu'il y a sous le doigt
  for (const k of ['pointerdown', 'pointerup', 'pointercancel', 'touchstart', 'touchend', 'touchcancel', 'click'])
    addEventListener(k, e => { const p = e.changedTouches ? e.changedTouches[0] : e; dire(`${k} ${Math.round(p.clientX)},${Math.round(p.clientY)} sur ${nom(e.target)} [${document.body.className}]`); }, { capture: true, passive: true });
  const brancher = () => {
    // la vibration : la même demande que l'app, avec la réponse du téléphone
    if (window.teeVibre && !window.teeVibre.__s) {
      const w = ms => { const k = ++n; dire(`VIBRE ${ms} n${k}`);
        try { const c = window.Capacitor, H = c && c.Plugins && c.Plugins.Haptics; if (!H) { dire(`PAS DE MODULE n${k} natif=${!!(c && c.isNativePlatform && c.isNativePlatform())}`); return; }
          Promise.resolve(H.impact({ style: ms >= 15 ? 'MEDIUM' : 'LIGHT' })).then(() => dire(`telephone ok n${k}`), e => dire(`telephone KO n${k} ${e}`)); } catch (e) { dire(`erreur n${k} ${e}`); } };
      w.__s = 1; window.teeVibre = w; dire('teeVibre branché');
    }
    const li = document.querySelector('#rpStrip .li');
    if (li && !li.__s) { li.__s = 1; let tm = 0;
      li.addEventListener('touchmove', () => { tm++; }, { capture: true, passive: true });
      li.addEventListener('scroll', e => dire(`scroll ${Math.round(li.scrollLeft)}${e.isTrusted ? '' : ' (app)'} tm=${tm} au=${li.querySelector('button.on')?.textContent}`), { capture: true, passive: true });
      li.addEventListener('scrollend', () => dire(`scrollend ${Math.round(li.scrollLeft)}`), { capture: true, passive: true });
      const st = li.scrollTo.bind(li); li.scrollTo = (...a) => { dire(`scrollTo ${JSON.stringify(a)}`); return st(...a); };
      addEventListener('touchstart', e => { if (!e.target.closest || !e.target.closest('#rpHole')) return; const r = li.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        dire(`ETAT roue ${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)} gauche=${Math.round(li.scrollLeft)}/${li.scrollWidth} ; sous le centre : ${chaine(document.elementFromPoint(x, y))}`); }, { capture: true, passive: true });
      dire('roue branchée');
    }
  };
  setInterval(brancher, 250);
  // le trou ouvert (l'étiquette du haut) : on note chaque changement
  let tag = ''; setInterval(() => { const e = document.getElementById('rpTag'), t = e ? e.textContent.trim() : ''; if (t !== tag) { tag = t; dire(`OUVRE « ${t} »`); } }, 60);
})();
