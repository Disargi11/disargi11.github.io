{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, mouse = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const root = document.documentElement, views = $$('.view'), bar = $('.top'), menu = $('#menu'), walk = $('#walk');

  /* ---------- pages: each door and project is a view with its own #link ---------- */
  const route = () => {
    const el = document.getElementById(location.hash.slice(1)) || $('#home');
    const view = el.closest('.view') || $('#home');
    views.forEach(v => v.hidden = v !== view);
    document.title = view.dataset.title;
    bar.classList.remove('on'); menu.setAttribute('aria-expanded', 'false');
    $$('.door.open').forEach(d => d.classList.remove('open'));
    if (el === view) scrollTo(0, 0); else el.scrollIntoView();
    replay(view);
  };
  addEventListener('hashchange', route);
  menu.addEventListener('click', () => menu.setAttribute('aria-expanded', bar.classList.toggle('on')));

  /* ---------- doors: the door opens, then the camera walks through ---------- */
  const inks = ['#ffc629', '#ff8f2b', '#ff8fc0', '#b99cff', '#12906a'];
  let busy = false;
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (a.getAttribute('href') === location.hash) { e.preventDefault(); route(); return; }
    if (!a.classList.contains('door') || calm || !walk.animate) return;
    e.preventDefault();
    if (busy) return;
    busy = true; a.classList.add('open');
    const view = a.closest('.view'), r = $('.rm', a).getBoundingClientRect(), v = view.getBoundingClientRect();
    const x = r.left + r.width / 2, y = Math.max(80, Math.min(innerHeight - 80, r.top + r.height * .55)), far = Math.hypot(innerWidth, innerHeight);
    walk.style.setProperty('--c', getComputedStyle(a).getPropertyValue('--w'));
    setTimeout(() => {
      view.style.transformOrigin = `${x - v.left}px ${y - v.top}px`;
      const push = view.animate([{ transform: 'scale(1)' }, { transform: 'scale(4.6)' }], { duration: 680, easing: 'cubic-bezier(.7,0,.8,.5)', fill: 'forwards' });
      setTimeout(() => {
        walk.style.visibility = 'visible';
        walk.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 380, easing: 'ease-in', fill: 'forwards' }).finished.then(() => {
          push.cancel(); view.style.transformOrigin = '';
          history.pushState(null, '', a.getAttribute('href')); route();
          walk.animate({ clipPath: [`circle(${far}px at 50% 42%)`, 'circle(0px at 50% 42%)'] }, { duration: 620, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }).finished.then(() => {
            walk.getAnimations().forEach(n => n.cancel()); walk.style.visibility = ''; busy = false;
          });
        });
      }, 330);
    }, 640);
  });
  addEventListener('popstate', route);

  /* ---------- rope: pull it down and let go to switch day and night ---------- */
  const pull = $('#pull'), hint = $('.hint'), cord = $$('.cord');
  const small = innerWidth <= 700, L = small ? 190 : 330;
  let x = 0, y = calm ? L : 30, vx = 0, vy = 0, held = null, moved = 0, run = false;
  const draw = () => {
    const len = Math.hypot(x, y), slack = Math.max(0, L - len), mx = x / 2 - vx * 1.6 + slack * .5, my = y / 2 + slack * .35;
    const d = `M0 0Q${mx.toFixed(1)} ${my.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
    cord.forEach(c => c.setAttribute('d', d));
    const tilt = Math.max(-35, Math.min(35, -Math.atan2(x - mx, y - my) * 57.3));
    pull.style.transform = `translate(${x}px,${y}px) rotate(${tilt}deg)`;
    hint.style.transform = `translate(${x}px,${y + (82)}px)`;
  };
  const tick = () => {
    if (!held) {
      vx += -x * .012; vy += (L - y) * .13; vx *= .975; vy *= .86; x += vx; y += vy;
      if (Math.abs(vx) + Math.abs(vy) + Math.abs(x) + Math.abs(y - L) < .15) { x = vx = vy = 0; y = L; draw(); run = false; return; }
    }
    draw(); requestAnimationFrame(tick);
  };
  const go = () => { if (!run) { run = true; requestAnimationFrame(tick); } };
  const say = () => {
    const n = root.classList.contains('night');
    hint.textContent = n ? 'Pull for day' : 'Pull for dark';
    pull.setAttribute('aria-checked', n);
  };
  const flip = () => {
    const set = () => { root.classList.toggle('night'); say(); try { localStorage.setItem('mode', root.classList.contains('night') ? 'night' : 'day'); } catch {} };
    if (calm || !document.startViewTransition) return set();
    const r = pull.getBoundingClientRect(), cx = r.left + 30, cy = r.top + 40, R = Math.hypot(Math.max(cx, innerWidth - cx), Math.max(cy, innerHeight - cy));
    document.startViewTransition(set).ready.then(() => root.animate({ clipPath: [`circle(0 at ${cx}px ${cy}px)`, `circle(${R}px at ${cx}px ${cy}px)`] }, { duration: 620, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
  };
  const tug = () => { vy = 26; vx += 1.6; go(); setTimeout(flip, calm ? 0 : 170); };
  pull.addEventListener('pointerdown', e => { held = { px: e.clientX - x, py: e.clientY - y }; moved = 0; pull.setPointerCapture(e.pointerId); go(); });
  pull.addEventListener('pointermove', e => {
    if (!held) return;
    let nx = e.clientX - held.px, ny = Math.max(40, e.clientY - held.py), len = Math.hypot(nx, ny), max = L + 34;
    if (len > max) { const k = (max + (len - max) * .45) / len; nx *= k; ny *= k; }   /* resists when stretched */
    moved = Math.max(moved, Math.abs(nx - x) + Math.abs(ny - y), Math.hypot(e.movementX, e.movementY)); vx = (nx - x) * .5; x = nx; y = ny;
  });
  const drop = () => {
    if (!held) return;
    held = null;
    const stretch = Math.hypot(x, y) - L;
    if (stretch > 30) flip(); else if (moved < 3) tug();
  };
  pull.addEventListener('pointerup', drop);
  pull.addEventListener('pointercancel', () => held = null);
  pull.addEventListener('click', e => { if (e.detail === 0) tug(); });               /* keyboard */
  try { root.classList.toggle('night', localStorage.getItem('mode') === 'night'); } catch {}
  say(); draw();
  if (!calm) { vx = small ? .8 : 2.2; go(); }                                          /* one small swing says "I move" */

  /* ---------- 3D head: looks at the cursor and changes style every few seconds ---------- */
  {
    const N = 13, heads = $$('.h3d').map(h => ({ h, l: [...h.children], k: 0, yaw: 0, v: 0, lift: 0, swap: 0, side: 1 }));
    let px = null, py = 0, seen = 0;
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { px = e.clientX; py = e.clientY; seen = performance.now(); } }, { passive: true });
    const put = o => { const f = Math.max(0, Math.min(N - 1, Math.round((o.yaw + 18) / 3))); o.l[o.k].style.backgroundPositionX = f / (N - 1) * 100 + '%'; };
    const next = o => { o.l[o.k].classList.remove('on'); o.k = (o.k + 1) % 3; put(o); o.l[o.k].classList.add('on'); };
    const all = Promise.all(['sun', 'cap', 'phones'].map(n => { const i = new Image(); i.src = `img/head-${n}.webp`; return i.decode().catch(() => 0); }));
    heads.forEach(o => { put(o); o.h.addEventListener('click', () => calm ? next(o) : (o.swap = o.swap || 1)); });
    if (!calm) all.then(() => {
      let last = performance.now(), due = last + 2600;
      const tick = now => {
        const dt = Math.min(.05, (now - last) / 1000); last = now;
        if (now > due) { due = now + 2800; heads.forEach(o => o.swap = o.swap || 1); }
        heads.forEach(o => {
          const r = o.h.getBoundingClientRect(); if (r.bottom < -50 || r.top > innerHeight + 50 || !r.width) { o.swap = 0; return; }
          let to = Math.sin(now / 1500) * 9, up = Math.sin(now / 1100) * 3;
          if (px !== null && now - seen < 4000) { to = Math.max(-18, Math.min(18, (px - r.left - r.width / 2) / innerWidth * 52)); up = Math.max(-6, Math.min(6, (py - r.top - r.height / 2) / innerHeight * 14)); }
          /* change of style: turn away, come back wearing the next one */
          if (o.swap === 1) { o.side = o.yaw >= 0 ? 1 : -1; o.swap = 2; }
          if (o.swap === 2) { to = o.side * 23; if (Math.abs(o.yaw) > 16.5) { next(o); o.yaw = -o.side * 18; o.v = 0; o.swap = 3; o.t = now; } }
          const s = o.swap === 2 ? 150 : 70, d = o.swap === 2 ? 18 : 12; o.v += ((to - o.yaw) * s - o.v * d) * dt; o.yaw += o.v * dt;
          let z = 1; if (o.swap === 3) { const q = (now - o.t) / 520; if (q >= 1) o.swap = 0; else z = 1 + Math.sin(q * Math.PI) * .055; }
          o.lift += (up - o.lift) * .08; put(o);
          o.h.style.transform = `translateY(${o.lift.toFixed(2)}px) rotate(${(o.yaw * .10).toFixed(2)}deg) scale(${z.toFixed(3)})`;
        });
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  /* ---------- hero: whole project images appear beside the avatar as you move or scroll ---------- */
  if (!calm) {
    const hero = $('.hero'), pics = hero.dataset.trail.split(' ');
    let lx = 0, ly = 0, ls = scrollY, k = 0;
    const last = {};                                   /* one picture on each side, so none covers another */
    const put = (x, y) => {
      const r = hero.getBoundingClientRect(), f = $('.face', hero).getBoundingClientRect(), n = $('h1', hero).getBoundingClientRect(), w = 230, left = x < innerWidth / 2;
      const rope = $('.rope', hero).getBoundingClientRect().left;
      const lo = left ? rope + 36 : Math.max(f.right, f.right) + 26, hi = left ? Math.min(f.left, f.left) - w - 26 : innerWidth - w - 34;
      if (hi < 12 || lo + w > innerWidth - 12 || (left && hi < rope + 30)) return;           /* no room for a whole picture: show none */
      const i = new Image();
      i.className = 'trail'; i.alt = '';
      i.onload = () => {
        const h = w * i.naturalHeight / i.naturalWidth, top = Math.max(n.bottom + 6 - r.top, Math.min(y - r.top - h / 2, r.height - h - 10));
        i.style.transform = `translate(${Math.max(Math.min(lo, hi), Math.min(hi, x - w / 2)) - r.left}px,${top}px)`; hero.append(i);
        const old = last[left]; last[left] = i;
        if (old && old.isConnected) old.animate([{ opacity: getComputedStyle(old).opacity }, { opacity: 0 }], { duration: 160, fill: 'forwards' }).finished.then(() => old.remove());
      };
      i.src = `img/${pics[k++ % pics.length]}.webp`;
      i.addEventListener('animationend', () => i.remove());
    };
    if (mouse) hero.addEventListener('pointermove', e => {
      if (e.buttons || e.target.closest('.rope') || Math.hypot(e.clientX - lx, e.clientY - ly) < 130) return;
      lx = e.clientX; ly = e.clientY; put(lx, ly);
    });
    addEventListener('scroll', () => {
      if (hero.offsetParent === null || Math.abs(scrollY - ls) < 70) return;
      ls = scrollY;
      if (hero.getBoundingClientRect().bottom > innerHeight * .35) put(k % 2 ? innerWidth * .2 : innerWidth * .8, innerHeight * (.3 + (k % 3) * .2));
    }, { passive: true });
  }
  if (mouse && !calm) {
    const dot = $('.dot');
    let dx = 0, dy = 0, gx = 0, gy = 0, live = false;
    const follow = () => {
      dx += (gx - dx) * .16; dy += (gy - dy) * .16;
      dot.style.transform = `translate(${dx - 6}px,${dy - 6}px)`;
      if (Math.abs(gx - dx) + Math.abs(gy - dy) > .3) requestAnimationFrame(follow); else live = false;
    };
    addEventListener('pointermove', e => { gx = e.clientX + 14; gy = e.clientY + 16; dot.style.opacity = 1; if (!live) { live = true; requestAnimationFrame(follow); } });
  }

  /* ---------- everything arrives in motion, and arrives again each time a page opens ---------- */
  $$('.big,.h2').forEach(h => {
    const text = h.textContent; let n = 0;
    h.setAttribute('aria-label', h.getAttribute('aria-label') || text); h.classList.add('spl');
    h.innerHTML = text.split(' ').map(w => `<span class="wd" aria-hidden="true">${[...w].map(l => `<span class="ch" style="--c:${n};--h:${inks[n++ % 5]}">${l === '&' ? '&amp;' : l}</span>`).join('')}</span>`).join(' ');
  });
  $$('.mid,.sum,.kind,p.c,.say,.lead,.facts,.t h2,.t p,.t ul,.g,details,.tools div,.reach a,.pages figure,.filters .btn,.tones').forEach(n => n.classList.add('up'));
  $$('.zm').forEach(n => n.classList.add('pop'));
  $$('.hall,.ph,.tools,.filters,.soc,.tones').forEach(g => [...g.children].forEach((n, i) => n.style.setProperty('--i', i % 5)));
  const movers = '.spl,.up,.pop,.rv,.door', seen = !calm && 'IntersectionObserver' in self ? new IntersectionObserver(l => l.forEach(n => { if (n.isIntersecting) { n.target.classList.remove('wait'); seen.unobserve(n.target); } }), { rootMargin: '0px 0px -7% 0px' }) : null;
  const replay = view => {
    if (!seen) return;
    const all = $$(movers, view);
    all.forEach(n => n.classList.add('wait')); view.offsetHeight;
    setTimeout(() => all.forEach(n => seen.observe(n)), busy ? 220 : 40);
  };

  /* ---------- long screens scroll inside the phone while the mouse rests on them ---------- */
  if (mouse && !calm) $$('[data-roll]').forEach(b => {
    const s = $('.scr', b); let i, t;
    b.addEventListener('pointerenter', () => t = setTimeout(() => {
      i = new Image(); i.alt = ''; i.className = 'roll';
      i.onload = () => { if (!i) return; s.append(i); const d = i.offsetHeight - s.clientHeight; if (d > 4) i.animate([{ transform: 'none', opacity: 0 }, { transform: 'none', opacity: 1, offset: .06 }, { transform: `translateY(${-d}px)`, opacity: 1, offset: .5 }, { transform: `translateY(${-d}px)`, opacity: 1, offset: .56 }, { transform: 'none', opacity: 1 }], { duration: 2600 + d * 16, iterations: Infinity, easing: 'ease-in-out' }); };
      i.src = b.dataset.full;
    }, 260));
    b.addEventListener('pointerleave', () => { clearTimeout(t); if (i) i.remove(); i = null; });
  });

  /* ---------- work filters ---------- */
  $$('.filters button').forEach(b => b.addEventListener('click', () => {
    $$('.filters button').forEach(n => n.setAttribute('aria-pressed', n === b));
    let n = 0;
    $$('#work .card').forEach(c => {
      c.hidden = b.dataset.f === 'all' ? 'only' in c.dataset : !c.dataset.k.split(' ').includes(b.dataset.f);
      if (!c.hidden && !calm) c.animate([{ opacity: 0, transform: 'translateY(50px) scale(.9)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: Math.min(n++, 8) * 55, easing: 'cubic-bezier(.25,1.4,.4,1)', fill: 'backwards' });
    });
  }));

  /* ---------- full-size viewer ---------- */
  const box = $('dialog'), img = $('.vi img'), cap = $('.vb p'), pane = $('.vi');
  let set = [], at = 0;
  const show = i => {
    at = (i + set.length) % set.length;
    const b = set[at];
    img.src = b.dataset.full; img.alt = b.dataset.cap; img.className = b.dataset.fit ? 'fit' : ''; img.onload = () => img.classList.toggle('phn', /(twyn-|munchly-|brio-a-|mrucha-|-m\.)/.test(img.src)); pane.classList.remove('big2');
    cap.textContent = b.dataset.cap + (set.length > 1 ? ` (${at + 1} of ${set.length})` : '');
    pane.scrollTo(0, 0); $$('.vb .st').forEach(n => n.hidden = set.length < 2);
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-full]');
    if (b) { set = $$('[data-full]', b.closest('.view')); show(set.indexOf(b)); box.showModal(); pane.focus(); }
  });
  $('#vprev').addEventListener('click', () => show(at - 1));
  $('#vnext').addEventListener('click', () => show(at + 1));
  $('#vclose').addEventListener('click', () => box.close());
  img.addEventListener('click', e => {
    const r = img.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    pane.classList.toggle('big2');
    pane.scrollTo(img.offsetLeft - pane.offsetLeft + x * img.offsetWidth - pane.clientWidth / 2, img.offsetTop - pane.offsetTop + y * img.offsetHeight - pane.clientHeight / 2);
  });
  /* on a phone each row of screens becomes one full screen at a time, with dots to move along */
  $$('.stg').forEach(s => {
    const z = $$('.zm', s); if (z.length < 2) return;
    const d = document.createElement('div'); d.className = 'dots';
    z.forEach((n, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Show ' + n.dataset.cap); b.onclick = () => s.scrollTo({ left: i * s.clientWidth, behavior: calm ? 'auto' : 'smooth' }); d.append(b); });
    const on = () => { const k = Math.round(s.scrollLeft / s.clientWidth) || 0; [...d.children].forEach((b, i) => b.classList.toggle('on', i === k)); };
    s.after(d); s.addEventListener('scroll', on, { passive: true }); on();
  });
  pane.addEventListener('click', e => { if (e.target === pane) box.close(); });
  box.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });

  const clock = () => $('#clock').textContent = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  clock(); setInterval(clock, 10000);
  route();
}
