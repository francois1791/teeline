// PROVISOIRE (fil « Faire vibrer les numéros du Repérage ») : posé dans la page de l'app du simulateur seulement.
// Note ce qui arrive à la ligne des numéros du Repérage quand un doigt la fait tourner : touchers, défilements, vibrations demandées, réponse du téléphone.
// Le journal part dans la mémoire de la page (tee.sonde), que le téléphone recopie dans memoire.json : le script le relit à la fin.
(() => {
  const J = [], dire = m => { J.push(`${Date.now()} ${m}`); };
  let ecrit = 0, n = 0;
  window.__sonde = { J, dire };
  const SI = window.setInterval.bind(window), RAF = window.requestAnimationFrame.bind(window);
  SI(() => { if (J.length === ecrit) return; ecrit = J.length; try { localStorage.setItem('tee.sonde', JSON.stringify(J.slice(-3500))); } catch (e) {} }, 4000);
  // La charge de la page, seconde par seconde : images dessinées (img), fonctions de l'app appelées à chaque image (app : nombre / temps), minuteries (min),
  // plus long blocage (bloc, ms), demandes au réseau (fetch : faites / ratées, et où), écritures en mémoire (mem : nombre / lettres), messages vers le téléphone (vers) et reçus (de).
  let img = 0, nImg = 0, tImg = 0, nMin = 0, tMin = 0, bloc = 0, tic = performance.now(), fe = 0, fk = 0, mem = 0, memo = 0; const vers = {}, de = {}, ou = {}, cle = {};
  const compte = (o, k) => { o[k] = (o[k] || 0) + 1; };
  window.requestAnimationFrame = f => RAF(t => { const a = performance.now(); try { return f(t); } finally { tImg += performance.now() - a; nImg++; } });
  (function tour() { img++; RAF(tour); })();
  for (const k of ['setTimeout', 'setInterval']) { const o = window[k].bind(window); window[k] = (f, ...r) => o(typeof f === 'function' ? (...a) => { const d = performance.now(); try { return f(...a); } finally { tMin += performance.now() - d; nMin++; } } : f, ...r); }
  SI(() => { const t = performance.now(), g = t - tic - 50; tic = t; if (g > bloc) bloc = g; if (g > 250) dire(`BLOQUE ${Math.round(g)} ms`); }, 50);
  if (window.fetch) { const F = window.fetch.bind(window); window.fetch = (...a) => { fe++; try { const u = new URL(typeof a[0] === 'string' ? a[0] : a[0].url, location.href); compte(ou, u.host + u.pathname.slice(0, 28)); } catch (e) {} return F(...a).catch(e => { fk++; throw e; }); }; }
  { const si = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (this === localStorage && k !== 'tee.sonde') { mem++; memo += String(v).length; compte(cle, k); } return si.call(this, k, v); }; }
  const pont = () => { const c = window.Capacitor; if (!c || c.__s || !c.toNative || !c.fromNative) return; c.__s = 1;
    const tn = c.toNative; c.toNative = function (p, m, ...r) { compte(vers, `${p}.${m}`); return tn.call(this, p, m, ...r); };
    const fn = c.fromNative; c.fromNative = function (r) { compte(de, `${r && r.pluginId}.${r && r.methodName}`); return fn.call(this, r); }; dire('pont branché'); };
  pont();
  try { const w = navigator.wakeLock; if (w) { const q = w.request.bind(w); w.request = (...a) => { dire('VEILLE demandée'); return q(...a).then(v => { dire('VEILLE obtenue'); v.addEventListener('release', () => dire('VEILLE rendue')); return v; }, e => { dire(`VEILLE refusée ${e}`); throw e; }); }; } else dire('VEILLE : pas de navigator.wakeLock'); } catch (e) { dire(`VEILLE erreur ${e}`); }
  SI(() => { const c = document.body ? document.body.className : '';
    if (/game|explore/.test(c) || bloc > 250) dire(`CHARGE img=${img} app=${nImg}/${Math.round(tImg)}ms min=${nMin}/${Math.round(tMin)}ms bloc=${Math.round(bloc)} fetch=${fe}/${fk} ${JSON.stringify(ou)} mem=${mem}/${memo} ${JSON.stringify(cle)} vers=${JSON.stringify(vers)} de=${JSON.stringify(de)} [${c}]`);
    img = nImg = tImg = nMin = tMin = bloc = fe = fk = mem = memo = 0; for (const o of [vers, de, ou, cle]) for (const k in o) delete o[k]; }, 1000);
  const nom = e => !e || e.nodeType !== 1 ? String(e && e.nodeName) : e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.classList.length ? '.' + [...e.classList].join('.') : '') + (e.dataset && e.dataset.n ? `[n=${e.dataset.n}]` : '');
  const chaine = e => { const o = []; for (let x = e; x && x.nodeType === 1 && o.length < 7; x = x.parentElement) { const c = getComputedStyle(x); o.push(`${nom(x)}{ta:${c.touchAction},pe:${c.pointerEvents},op:${c.opacity}${x.inert ? ',inert' : ''}}`); } return o.join(' < '); };
  // tout toucher de la page, avec ce qu'il y a sous le doigt
  for (const k of ['pointerdown', 'pointerup', 'pointercancel', 'touchstart', 'touchend', 'touchcancel', 'click'])
    addEventListener(k, e => { const p = e.changedTouches ? e.changedTouches[0] : e; dire(`${k} ${Math.round(p.clientX)},${Math.round(p.clientY)} sur ${nom(e.target)} [${document.body.className}]`); }, { capture: true, passive: true });
  const brancher = () => { pont();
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
  SI(brancher, 250);
  // le trou ouvert (l'étiquette du haut) : on note chaque changement
  let tag = ''; SI(() => { const e = document.getElementById('rpTag'), t = e ? e.textContent.trim() : ''; if (t !== tag) { tag = t; dire(`OUVRE « ${t} »`); } }, 60);
})();
