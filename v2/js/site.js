(() => {
    var _a, _b, _c, _d, _e;
    const root = document.documentElement;
    const cleanups = [];
    const on = (t, type, fn, opts) => {
        t.addEventListener(type, fn, opts);
        cleanups.push(() => t.removeEventListener(type, fn, opts));
    };
    // element listeners are registered through bind() so that cleanup removes them
    // (React runs effects twice in development; nothing may end up bound twice).
    const bind = (el, type, fn, opts) => {
        el.addEventListener(type, fn, opts);
        cleanups.push(() => el.removeEventListener(type, fn, opts));
    };
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mobileMQ = window.matchMedia('(max-width: 900px)');
    const behavior = () => (reduceMotion.matches ? 'auto' : 'smooth');
    /* ---------- Start the intro once fonts are ready ---------- */
    let started = false;
    const start = () => {
        if (started)
            return;
        started = true;
        requestAnimationFrame(() => {
            root.classList.add('is-loaded');
            root.dispatchEvent(new Event('np:loaded'));
        });
    };
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(start);
        const t = window.setTimeout(start, 1200); // don't wait forever on slow networks
        cleanups.push(() => window.clearTimeout(t));
    }
    else {
        on(window, 'load', start);
    }
    /* ---------- Illustration: framing + when to animate ---------- */
    const art = document.querySelector('.hero-art');
    const artSvg = (_a = art === null || art === void 0 ? void 0 : art.querySelector('svg')) !== null && _a !== void 0 ? _a : null;
    const vbDesktop = (_b = artSvg === null || artSvg === void 0 ? void 0 : artSvg.getAttribute('viewBox')) !== null && _b !== void 0 ? _b : '';
    const vbMobile = (_c = artSvg === null || artSvg === void 0 ? void 0 : artSvg.getAttribute('data-viewbox-mobile')) !== null && _c !== void 0 ? _c : vbDesktop;
    const frameArt = () => {
        if (!artSvg)
            return;
        // on mobile: tighter crop, flat clean bottom edge, bigger mountain
        const vb = mobileMQ.matches ? vbMobile : vbDesktop;
        const p = vb.split(/\s+/);
        artSvg.setAttribute('viewBox', vb);
        artSvg.setAttribute('width', p[2]); // keep the box ratio in sync with the crop
        artSvg.setAttribute('height', p[3]);
    };
    frameArt();
    (_d = mobileMQ.addEventListener) === null || _d === void 0 ? void 0 : _d.call(mobileMQ, 'change', frameArt);
    cleanups.push(() => { var _a; return (_a = mobileMQ.removeEventListener) === null || _a === void 0 ? void 0 : _a.call(mobileMQ, 'change', frameArt); });
    const playArt = () => art === null || art === void 0 ? void 0 : art.classList.add('art-in');
    if (art && mobileMQ.matches && 'IntersectionObserver' in window) {
        // on mobile the mountain sits below the fold: play it when it scrolls into view
        const io = new IntersectionObserver((entries) => {
            entries.forEach((e) => {
                if (e.isIntersecting && root.classList.contains('is-loaded')) {
                    playArt();
                    io.disconnect();
                }
            });
        }, { threshold: 0.9 });
        io.observe(art);
        const reobserve = () => { io.unobserve(art); io.observe(art); };
        root.addEventListener('np:loaded', reobserve);
        cleanups.push(() => { io.disconnect(); root.removeEventListener('np:loaded', reobserve); });
    }
    else {
        root.addEventListener('np:loaded', playArt);
        cleanups.push(() => root.removeEventListener('np:loaded', playArt));
    }
    /* ---------- Header shadow + hero parallax ---------- */
    const header = document.querySelector('.np-site-header');
    const layers = Array.from(document.querySelectorAll('.hero-art .px'));
    const hero = document.querySelector('.hero-card');
    let ticking = false;
    const onScroll = () => {
        const y = window.scrollY || window.pageYOffset;
        header === null || header === void 0 ? void 0 : header.classList.toggle('is-compact', y > 40);
        /* parallax: layers drift at different speeds while the hero is on screen */
        if (!reduceMotion.matches && !mobileMQ.matches && hero) {
            const rect = hero.getBoundingClientRect();
            if (rect.bottom > 0) {
                const p = Math.min(Math.max(-rect.top, 0), rect.height);
                layers.forEach((g) => {
                    const d = parseFloat(g.getAttribute('data-depth') || '0') || 0;
                    g.style.transform = `translate3d(0,${(p * d).toFixed(1)}px,0)`;
                });
            }
        }
        ticking = false;
    };
    on(window, 'scroll', () => { if (!ticking) {
        ticking = true;
        requestAnimationFrame(onScroll);
    } }, { passive: true });
    onScroll();
    /* ---------- Scroll reveal (same motion language everywhere) ---------- */
    const revealEls = document.querySelectorAll('.reveal-on-scroll');
    if ('IntersectionObserver' in window && !reduceMotion.matches) {
        const ro = new IntersectionObserver((entries) => {
            entries.forEach((e) => {
                if (e.isIntersecting) {
                    e.target.classList.add('in');
                    ro.unobserve(e.target);
                }
            });
        }, { threshold: 0.22, rootMargin: '0px 0px -8% 0px' });
        revealEls.forEach((el) => {
            // stacked icons on mobile animate one by one as they arrive, no extra stagger
            if (mobileMQ.matches && el.classList.contains('pillar'))
                el.style.setProperty('--d', '0ms');
            ro.observe(el);
        });
        cleanups.push(() => ro.disconnect());
    }
    else {
        revealEls.forEach((el) => el.classList.add('in'));
    }
    /* ---------- Horizontal carousels (100 days, reviews) ---------- */
    const carousel = (track, items, prevBtn, nextBtn, curEl, bar, totalEl, controls) => {
        if (!track || !items.length || !prevBtn || !nextBtn)
            return;
        const n = items.length;
        if (totalEl)
            totalEl.textContent = String(n);
        const stepSize = () => {
            const gap = parseFloat(getComputedStyle(items[0].parentNode).columnGap) || 0;
            return items[0].offsetWidth + gap;
        };
        const update = () => {
            const pos = Math.abs(track.scrollLeft); // RTL: scrollLeft goes negative
            const max = track.scrollWidth - track.clientWidth;
            const atEnd = pos >= max - 2;
            const idx = atEnd ? n - 1 : Math.min(n - 1, Math.round(pos / stepSize()));
            if (curEl)
                curEl.textContent = String(idx + 1);
            if (bar)
                bar.style.transform = `scaleX(${(max > 0 ? 1 / n + (pos / max) * (1 - 1 / n) : 1).toFixed(3)})`;
            prevBtn.disabled = pos < 2;
            nextBtn.disabled = atEnd;
            // nothing to scroll (everything fits) → hide the controls
            controls === null || controls === void 0 ? void 0 : controls.classList.toggle('is-static', max <= 2);
        };
        const go = (dir) => track.scrollBy({ left: -dir * stepSize(), behavior: behavior() });
        bind(prevBtn, 'click', () => go(-1));
        bind(nextBtn, 'click', () => go(1));
        bind(track, 'scroll', () => requestAnimationFrame(update), { passive: true });
        on(window, 'resize', update);
        update();
        // drag to scroll with a mouse on desktop (touch/trackpad scroll natively)
        let drag = null;
        bind(track, 'pointerdown', (ev) => {
            const e = ev;
            if (e.pointerType !== 'mouse' || e.button !== 0)
                return;
            drag = { x: e.clientX, left: track.scrollLeft };
            track.style.scrollSnapType = 'none';
            track.style.cursor = 'grabbing';
        });
        on(window, 'pointermove', (e) => {
            if (!drag)
                return;
            track.scrollLeft = drag.left - (e.clientX - drag.x);
        });
        on(window, 'pointerup', () => {
            if (!drag)
                return;
            const left = track.scrollLeft;
            drag = null;
            track.style.cursor = '';
            track.style.scrollSnapType = '';
            track.scrollLeft = left; // let snap settle on the nearest item
        });
        track.style.cursor = 'grab';
    };
    const jTrack = document.querySelector('.journey-track');
    if (jTrack) {
        carousel(jTrack, jTrack.querySelectorAll('.step'), document.querySelector('.j-prev'), document.querySelector('.j-next'), document.querySelector('.j-cur'), document.querySelector('.j-progress i'), null, null);
    }
    const rv = document.querySelector('.reviews');
    if (rv) {
        carousel(rv.querySelector('.reviews-track'), rv.querySelectorAll('.rv-card'), rv.querySelector('.c-prev'), rv.querySelector('.c-next'), rv.querySelector('.c-cur'), rv.querySelector('.c-progress i'), rv.querySelector('.c-total'), rv.querySelector('.carousel-controls'));
    }
    /* ---------- Accordion (bookkeeping): one group open at a time ---------- */
    document.querySelectorAll('.acc-item').forEach((item) => {
        const btn = item.querySelector('.acc-head');
        if (!btn)
            return;
        bind(btn, 'click', () => {
            var _a;
            const open = !item.classList.contains('open');
            if (open) {
                (_a = item.parentNode) === null || _a === void 0 ? void 0 : _a.querySelectorAll('.acc-item.open').forEach((other) => {
                    var _a;
                    if (other === item)
                        return;
                    other.classList.remove('open');
                    (_a = other.querySelector('.acc-head')) === null || _a === void 0 ? void 0 : _a.setAttribute('aria-expanded', 'false');
                });
            }
            item.classList.toggle('open', open);
            btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
    });
    /* ---------- FAQ: one question open at a time ----------
       details[name] does this natively; this covers older browsers. */
    document.querySelectorAll('details[name]').forEach((d) => {
        bind(d, 'toggle', () => {
            if (!d.open)
                return;
            document.querySelectorAll(`details[name="${d.getAttribute('name')}"]`).forEach((o) => {
                if (o !== d && o.open)
                    o.open = false;
            });
        });
    });
    /* ---------- Anchors: smooth scroll on the same page, without writing the #hash ---------- */
    const samePath = (a, b) => a.replace(/\/+$/, '') === b.replace(/\/+$/, '');
    if ('scrollRestoration' in history)
        history.scrollRestoration = 'manual';
    const nav0 = (_e = performance.getEntriesByType) === null || _e === void 0 ? void 0 : _e.call(performance, 'navigation')[0];
    if ((nav0 === null || nav0 === void 0 ? void 0 : nav0.type) === 'reload' || !location.hash) {
        // refresh always starts at the top
        if (location.hash)
            history.replaceState(null, '', location.pathname + location.search);
        window.scrollTo(0, 0);
    }
    const onAnchor = (e) => {
        var _a, _b;
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
            return;
        const a = (_b = (_a = e.target) === null || _a === void 0 ? void 0 : _a.closest) === null || _b === void 0 ? void 0 : _b.call(_a, 'a');
        if (!a || !a.hash || a.target === '_blank')
            return;
        const url = new URL(a.href, location.href);
        if (url.origin !== location.origin || !samePath(url.pathname, location.pathname))
            return;
        const id = decodeURIComponent(url.hash.slice(1));
        if (id === 'main')
            return; // skip link keeps its native focus behaviour
        const target = id === 'top' ? document.body : document.getElementById(id);
        if (!target)
            return;
        e.preventDefault();
        if (id === 'top')
            window.scrollTo({ top: 0, behavior: behavior() });
        else
            target.scrollIntoView({ behavior: behavior(), block: 'start' });
    };
    document.addEventListener('click', onAnchor);
    cleanups.push(() => document.removeEventListener('click', onAnchor));
    /* ---------- Current page in the menu ---------- */
    const norm = (p) => p.replace(/\/index\.html$/, '/').replace(/\.html$/, '').replace(/\/+$/, '');
    document.querySelectorAll('.np-main-nav a, .foot-menu a').forEach((a) => {
        const url = new URL(a.href, location.href);
        if (url.origin === location.origin && norm(url.pathname) === norm(location.pathname)) {
            a.setAttribute('aria-current', 'page');
        }
    });
    /* ---------- Mobile menu ---------- */
    const toggle = document.querySelector('.np-nav-toggle');
    const nav = document.getElementById('main-nav');
    if (header && toggle && nav) {
        const setMenu = (open) => {
            header.classList.toggle('nav-open', open);
            toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
            toggle.setAttribute('aria-label', open ? 'סגירת התפריט' : 'פתיחת התפריט');
        };
        bind(toggle, 'click', () => setMenu(!header.classList.contains('nav-open')));
        bind(nav, 'click', (e) => { if (e.target.closest('a'))
            setMenu(false); });
        const onKey = (e) => {
            if (e.key === 'Escape' && header.classList.contains('nav-open')) {
                setMenu(false);
                toggle.focus();
            }
        };
        const onDocClick = (e) => { if (!header.contains(e.target))
            setMenu(false); };
        document.addEventListener('keydown', onKey);
        document.addEventListener('click', onDocClick);
        cleanups.push(() => { document.removeEventListener('keydown', onKey); document.removeEventListener('click', onDocClick); });
    }
})();
