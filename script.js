// Shuffle-bag picker: shows every word once (in random order) before any
// word repeats, instead of naive random-exclude-previous — which, with a
// short list, visibly repeats far more often than it looks like it should.
function makeShuffleBag(list) {
    let queue = [];
    function reshuffle(avoidFirst) {
        queue = list.slice();
        for (let i = queue.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [queue[i], queue[j]] = [queue[j], queue[i]];
        }
        if (avoidFirst !== undefined && queue.length > 1 && queue[0] === avoidFirst) {
            [queue[0], queue[1]] = [queue[1], queue[0]];
        }
    }
    let last;
    return function next() {
        if (queue.length === 0) reshuffle(last);
        last = queue.shift();
        return last;
    };
}

// Straight loop in list order — cycles 1, 2, 3 ... n, 1, 2, 3 ... no
// shuffling, always the same sequence.
function makeLoop(list) {
    let i = -1;
    return function next() {
        i = (i + 1) % list.length;
        return list[i];
    };
}

// Shrinks the "[word]" unit to fit within the viewport (minus breathing
// room) instead of letting a long word wrap the brackets onto their own
// lines or overflow off-screen. Resets to full size first so it can grow
// back when a shorter word comes around.
function fitDynamicTerm(wrapperEl, knownWidth) {
    if (!wrapperEl) return;
    wrapperEl.style.transform = 'none';
    const available = document.documentElement.clientWidth - 56; // wider safety margin
    // knownWidth lets a caller pass the target width directly when the
    // element's box is mid-transition (getBoundingClientRect would still
    // read the pre-transition value in that same tick).
    const actual = typeof knownWidth === 'number' ? knownWidth : wrapperEl.getBoundingClientRect().width;
    if (actual > available && actual > 0) {
        wrapperEl.style.transform = 'scale(' + (available / actual) + ')';
    }
}

// Sizes the wrapper to exactly hug the current word. Because the word is
// centre-pinned and the brackets are edge-pinned (see CSS), this one
// width write is all it takes to place everything; the CSS width
// transition then glides the frame open/closed. Clears any prior
// fit-scale first so the measurement is the word's true width.
function syncWrapper(wrapperEl) {
    if (!wrapperEl) return;
    const termEl = wrapperEl.querySelector('.dynamic-term');
    if (!termEl) return;
    wrapperEl.style.transform = 'none';
    const w = termEl.getBoundingClientRect().width;
    if (w <= 0) return; // hidden (inactive language) — nothing meaningful to measure
    wrapperEl.style.width = w + 'px';
    fitDynamicTerm(wrapperEl, w);
}

// Cross-fades the word out, swaps it, then re-sizes the wrapper — the
// width transition carries the brackets outward/inward while the new
// word fades back in over the top, centred and stationary.
function resizeAndSwapTerm(wrapperEl, termEl, nextWord) {
    if (!wrapperEl || !termEl) { if (termEl) termEl.textContent = nextWord(); return; }
    termEl.style.opacity = '0';
    setTimeout(() => {
        termEl.textContent = nextWord();
        syncWrapper(wrapperEl);
        termEl.style.opacity = '1';
    }, 280);
}

// A word can get measured against a fallback font (fitDynamicTerm runs
// before the custom Georgian/English display font has finished loading),
// then the real font swaps in wider with nothing re-checking it — a real
// source of the "cropped word" reports. Re-fit every visible term once
// fonts are confirmed ready, and again whenever the font set changes.
function refitAllDynamicTerms() {
    document.querySelectorAll('.dynamic-text-wrapper').forEach(fitDynamicTerm);
}
if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(refitAllDynamicTerms);
    document.fonts.addEventListener('loadingdone', refitAllDynamicTerms);
}

document.addEventListener('DOMContentLoaded', function () {

    // ==========================================================
    // 1. AOS
    // ==========================================================
    AOS.init({
        duration: 800,
        once: true
    });

    // ==========================================================
    // 2. HERO SCROLL STRETCH
    // ==========================================================
    const unskippableText = document.querySelector('.main-text');
    const BASE_MAX_STRETCH_FACTOR = 1.8;
    const MOBILE_MAX_STRETCH_FACTOR = 3.5;
    const MAX_SCROLL_DISTANCE = 600;
    let originalTextHeight = 0;

    function calculateOriginalTextHeight() {
        if (!unskippableText) return;
        const prev = unskippableText.style.transform;
        unskippableText.style.transform = 'scaleY(1)';
        originalTextHeight = unskippableText.offsetHeight;
        unskippableText.style.transform = prev;
    }

    function handleScrollAnimations() {
        if (!unskippableText || !originalTextHeight) return;

        const maxStretch =
            window.matchMedia('(max-width: 440px)').matches
                ? MOBILE_MAX_STRETCH_FACTOR
                : BASE_MAX_STRETCH_FACTOR;

        const progress = Math.min(window.scrollY / MAX_SCROLL_DISTANCE, 1);
        unskippableText.style.transform =
            `scaleY(${1 + progress * (maxStretch - 1)})`;
    }

    if (unskippableText) {
        window.addEventListener('load', calculateOriginalTextHeight);
        window.addEventListener('resize', calculateOriginalTextHeight);
        window.addEventListener('scroll', handleScrollAnimations, { passive: true });
    }

// ===============================
// OFF-CANVAS MENU (STABLE)
// ===============================
const menuToggle = document.getElementById('menu-toggle');
const offCanvasMenu = document.getElementById('off-canvas-menu');
const menuLinks = document.querySelectorAll('.menu-links a');
const dimmer = document.getElementById('dimmer-overlay');
const body = document.body;

function openMenu() {
    offCanvasMenu.classList.add('open');
    menuToggle.classList.add('open');
    body.classList.add('menu-open');
}

function closeMenu() {
    offCanvasMenu.classList.remove('open');
    menuToggle.classList.remove('open');
    body.classList.remove('menu-open');
}

/* HOVER — any device that actually supports hover (ignores screen width) */
const hoverQuery = window.matchMedia('(hover: hover) and (pointer: fine)');

function toggleMenu(e) {
    e.preventDefault();
    e.stopPropagation();

    // Hover-capable pointers: mouseenter already opened it just before this
    // click fires. Closing here would immediately undo the hover-open, so
    // a click only opens; mouseleave on the panel handles closing.
    if (hoverQuery.matches) {
        openMenu();
        return;
    }

    if (offCanvasMenu.classList.contains('open')) {
        closeMenu();
    } else {
        openMenu();
    }
}

/* CLICK — ALWAYS */
menuToggle.addEventListener('click', toggleMenu);

menuToggle.addEventListener('mouseenter', () => { if (hoverQuery.matches) openMenu(); });
offCanvasMenu.addEventListener('mouseleave', () => { if (hoverQuery.matches) closeMenu(); });

/* CLOSE CONDITIONS */
menuLinks.forEach(link => link.addEventListener('click', closeMenu));
dimmer.addEventListener('click', closeMenu);


    // ==========================================================
    // 4. HEADER SCROLL HIDE
    // ==========================================================
    let lastScrollTop = 0;
    const header = document.querySelector('.main-header');

    window.addEventListener('scroll', function () {
        const current = window.pageYOffset || document.documentElement.scrollTop;

        if (current <= 0) {
            header.classList.remove('scroll-hide');
            lastScrollTop = 0;
            return;
        }

        if (body.classList.contains('menu-open')) return;

        if (current > lastScrollTop && current > 50) {
            header.classList.add('scroll-hide');
        } else {
            header.classList.remove('scroll-hide');
        }

        lastScrollTop = current;
    }, { passive: true });

    // ==========================================================
    // 5. DYNAMIC CONTACT TEXT
    // ==========================================================
    // supportsTrueHover was referenced below but never declared, which
    // threw and silently killed everything after it in this callback.
    const supportsTrueHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    const dynamicTerms = [
        "ONLYNESS",
        "DESIGN",
        "POSITIONING",
        "STORYTELLING",
        "CONSISTENCY",
        "IDENTITY",
        "EMOTIONAL\nMARKETING",
        "STRATEGY",
        "ALIGNMENT",
        "AUTHENTICITY",
        "PURPOSE",
        "REPUTATION"
    ];

    const dynamicTermElement = document.getElementById('dynamic-term');
    const dynamicWrapper = document.querySelector('.dynamic-text-wrapper');
    const nextTerm = makeLoop(dynamicTerms);

    function setWrapperWidth() {
        if (!dynamicWrapper) return;
        syncWrapper(dynamicWrapper);
    }

    function animateDynamicText() {
        resizeAndSwapTerm(dynamicWrapper, dynamicTermElement, nextTerm);
    }

    // Guard: an older duplicate block further down wires up this same
    // element first (it runs immediately, before DOMContentLoaded fires).
    // Skip here if it already claimed it, so the two loops don't fight.
    if (dynamicTermElement && dynamicWrapper && !dynamicTermElement.dataset.wired) {
        setWrapperWidth();
        animateDynamicText();
        setInterval(animateDynamicText, 2200);
        window.addEventListener('resize', setWrapperWidth);
    }

    // ==========================================================
    // 5b. DYNAMIC CONTACT TEXT — Georgian variant (no "READY FOR" / "?")
    // ==========================================================
    const dynamicTermsGeo = [
        "პოზიციონირება",
        "რეპუტაცია",
        "ერთადერთობა",
        "დიზაინი",
        "თანმიმდევრულობა",
        "რაცხა იქნება?",
        "სტრატეგია",
        "თანხვედრა",
        "იდენტობა",
        "ემოციური\nმარკეტინგი",
        "გულწრფელობა",
        "იქნება რაცხა",
        "მიზანი"
    ];

    const dynamicTermGeoElement = document.getElementById('dynamic-term-geo');
    const dynamicWrapperGeo = document.querySelector('.geo-dynamic-wrapper');
    const nextTermGeo = makeLoop(dynamicTermsGeo);

    function setWrapperWidthGeo() {
        if (!dynamicWrapperGeo) return;
        syncWrapper(dynamicWrapperGeo);
    }

    function animateDynamicTextGeo() {
        resizeAndSwapTerm(dynamicWrapperGeo, dynamicTermGeoElement, nextTermGeo);
    }

    if (dynamicTermGeoElement && dynamicWrapperGeo) {
        setWrapperWidthGeo();
        animateDynamicTextGeo();
        setInterval(animateDynamicTextGeo, 2200);
        window.addEventListener('resize', () => {
            setWrapperWidthGeo();
            fitDynamicTerm(dynamicWrapperGeo);
        });
    }

});


 const dynamicTerms = [
        "ONLYNESS",
        "DESIGN",
        "POSITIONING",
        "STORYTELLING",
        "CONSISTENCY",
        "IDENTITY",
        "EMOTIONAL\nMARKETING",
        "STRATEGY",
        "ALIGNMENT",
        "AUTHENTICITY",
        "PURPOSE",
        "REPUTATION"
    ];

    const dynamicTermElement = document.getElementById('dynamic-term');
    const dynamicWrapper = document.querySelector('.dynamic-text-wrapper');
    const nextTermTop = makeLoop(dynamicTerms);

    function setInitialWrapperWidth() {
        if (!dynamicTermElement || !dynamicWrapper) return;
        syncWrapper(dynamicWrapper);
    }

    // Main animation function
    function animateDynamicText() {
        resizeAndSwapTerm(dynamicWrapper, dynamicTermElement, nextTermTop);
    }

    // Initialize the fixed width and start the loop
    if (dynamicTermElement && dynamicWrapper) {
        dynamicTermElement.dataset.wired = '1'; // claim this element before the later duplicate block runs
        setInitialWrapperWidth();
        // Start the animation immediately and then every 2.2 seconds
        animateDynamicText();
        setInterval(animateDynamicText, 2200);

        // Ensure width is recalculated if the screen size crosses the mobile/desktop threshold
        window.addEventListener('resize', () => {
            setInitialWrapperWidth();
            fitDynamicTerm(dynamicWrapper);
        });
    }


// ============================================================
// LANGUAGE TOGGLE — GEO default, ENG on click
// Mirrors the quiz.html pattern but for the main site
// ============================================================
(function () {
    const toggle   = document.getElementById('lang-toggle');
    if (!toggle) return;

    const bracketL = toggle.querySelector('.lang-bracket-l');
    const bracketR = toggle.querySelector('.lang-bracket-r');
    const btns     = toggle.querySelectorAll('.lang-btn');
    const body     = document.body;

    // ── Position the animated bracket over the active button ──
    function moveBracket() {
        const active   = toggle.querySelector('.lang-btn.active');
        if (!active || !bracketL || !bracketR) return;

        const toggleRect = toggle.getBoundingClientRect();
        const btnRect    = active.getBoundingClientRect();

        // Left bracket: just before the active button text
        const lLeft = btnRect.left - toggleRect.left - 2;
        bracketL.style.left      = lLeft + 'px';
        bracketL.style.transform = 'translate(0, -50%)';

        // Right bracket: just after the active button text
        const rLeft = btnRect.right - toggleRect.left - 10;
        bracketR.style.left      = rLeft + 'px';
        bracketR.style.transform = 'translate(0, -50%)';
    }

    // ── Apply language to every [data-ge] / [data-en] element ──
    function applyLang(lang) {
        body.setAttribute('data-lang', lang);
        document.documentElement.lang = lang === 'ge' ? 'ka' : 'en';

        // Translate nav links and any other labelled elements
        document.querySelectorAll('[data-ge]').forEach(el => {
            const val = el.getAttribute('data-' + lang);
            if (val !== null) el.textContent = val;
        });

        // Persist across page loads
        try { localStorage.setItem('km-lang', lang); } catch(e) {}

        // The dossier word-bracket wrapper for the language just hidden
        // keeps ticking its swap loop in the background (setInterval
        // doesn't pause for display:none), so it can size itself against a
        // 0-width box and leave that stale for when it becomes visible
        // again. Re-measure both once the newly shown one has real layout.
        requestAnimationFrame(() => {
            document.querySelectorAll('.dynamic-text-wrapper').forEach(syncWrapper);
        });
    }

    // ── Wire up buttons ──
    btns.forEach(btn => {
        btn.addEventListener('click', () => {
            const lang = btn.getAttribute('data-lang');
            if (lang === body.getAttribute('data-lang')) return;

            btns.forEach(b => b.classList.toggle('active', b === btn));
            applyLang(lang);

            // Tiny delay lets the DOM paint before measuring bracket
            requestAnimationFrame(moveBracket);
        });
    });

    // ── Init: restore saved preference, default to GEO ──
    let saved = 'ge';
    try { saved = localStorage.getItem('km-lang') || 'ge'; } catch(e) {}

    const initBtn = toggle.querySelector(`.lang-btn[data-lang="${saved}"]`);
    if (initBtn) {
        btns.forEach(b => b.classList.toggle('active', b === initBtn));
        applyLang(saved);
    }

    // Position bracket after fonts/layout settle
    window.addEventListener('load', moveBracket);
    window.addEventListener('resize', moveBracket);
}());

// ============================================================
// AGAINST POLISHED ADS — bar tilt + click expand
// ============================================================
(function () {
    const bar     = document.getElementById('apa-bar');
    const panel   = document.getElementById('apa-panel');
    const section = document.getElementById('philosophy');
    if (!bar || !panel || !section) return;

    function panelIsAbsolute() {
        return window.getComputedStyle(panel).position === 'absolute';
    }

    // Scrolls the page down by `delta` over the same duration/easing as
    // the panel's own max-height transition, so the viewport follows the
    // panel sliding open instead of the revealed text landing off-screen.
    function scrollBySynced(delta, duration) {
        if (delta <= 0) return;
        const start = window.scrollY;
        const startTime = performance.now();
        const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
        function step(now) {
            const p = Math.min((now - startTime) / duration, 1);
            window.scrollTo(0, start + delta * easeOutCubic(p));
            if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
    }

    function openPanel() {
        bar.setAttribute('aria-expanded', 'true');
        panel.setAttribute('aria-hidden', 'false');
        const growth = panel.scrollHeight;
        panel.style.maxHeight = growth + 'px';
        // Desktop: panel floats over content, so push the section open
        if (panelIsAbsolute()) {
            section.style.paddingBottom = (growth + 40) + 'px';
        }
        scrollBySynced(growth, 600);
    }

    function closePanel() {
        bar.setAttribute('aria-expanded', 'false');
        panel.setAttribute('aria-hidden', 'true');
        panel.style.maxHeight = '0px';
        section.style.paddingBottom = '';
    }

    bar.addEventListener('click', function (e) {
        e.stopPropagation();
        if (bar.getAttribute('aria-expanded') === 'true') {
            closePanel();
        } else {
            openPanel();
        }
    });

    // Close on outside click
    document.addEventListener('click', function (e) {
        const wrap = document.getElementById('apa-rect-wrap');
        if (wrap && !wrap.contains(e.target)) closePanel();
    });

    // Keep sizes correct if the window is resized while open
    window.addEventListener('resize', function () {
        if (bar.getAttribute('aria-expanded') === 'true') {
            panel.style.maxHeight = panel.scrollHeight + 'px';
            if (panelIsAbsolute()) {
                section.style.paddingBottom = (panel.scrollHeight + 40) + 'px';
            } else {
                section.style.paddingBottom = '';
            }
        }
    });
}());

// ============================================================
// SERVICES DOSSIER — flag click pulls the paper out
// ============================================================
(function () {
    const stack = document.querySelector('.paper-demo-section .papers-stack');
    if (!stack) return;
    const papers = stack.querySelectorAll('.brand-paper');
    if (!papers.length) return;

    // Safari/WebKit fails to resolve var()/calc() inside @keyframes
    // transforms, silently dropping the pull choreography (the paper
    // just faded and teleported to its end position on Apple devices).
    // So the keyframes are built HERE at click time, with concrete
    // pixel numbers, and played via the Web Animations API — which
    // every engine composites on the GPU. The static open/closed
    // poses stay in CSS; JS only supplies the journey between them.
    const canAnimate = typeof Element !== 'undefined' && !!Element.prototype.animate;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const DUR = 950;

    function cssNum(cs, name, fallback) {
        const v = parseFloat(cs.getPropertyValue(name));
        return isNaN(v) ? fallback : v;
    }

    function currentScale(el) {
        const m = getComputedStyle(el).transform;
        if (!m || !m.startsWith('matrix')) return 1;
        return parseFloat(m.split(',')[0].replace('matrix(', '')) || 1;
    }

    // Sets the paper's landing spot (--px) from the current real layout
    // — not a guessed number. Two constraints, both measured live so they
    // hold at every viewport width without hand-tuning per breakpoint:
    //   1. the card's own body must clear the folder cover with a small
    //      gap (calibrated against the live kinematics.ge reference,
    //      which never lets the open card overlap the folder itself);
    //   2. the flag must not run past the section's edge.
    // Whichever constraint asks for less room wins, so neither can be
    // violated.
    const COVER_GAP = 76;   // px the card's left edge clears the folder cover by, matches live reference
    const EDGE_MARGIN = 24; // hard safety cap from the section's edge
    function maximizeLanding(paper) {
        const flag = paper.querySelector('.brand-flag');
        const card = paper.querySelector('.brand-paper-card');
        const cover = document.querySelector('.folder-cover-demo');
        const section = document.querySelector('.paper-demo-section');
        if (!flag || !card || !cover || !section) return;

        // Measure in the SAME state a real open produces: the stack also
        // shifts left (its own .has-open rule) while a sheet is out —
        // skipping that here would under-measure the room actually
        // available and leave the paper short of the true max. (Transitions
        // for every paper + the stack are already disabled by the caller,
        // maximizeAllLandings — toggling has-open here would otherwise
        // trigger the OTHER papers' own "loosen while a sheet is out" CSS
        // transition, and a later measurement could catch them mid-flight.)
        const paperWasOpen = paper.classList.contains('is-open');
        const stackWasOpen = stack.classList.contains('has-open');
        if (!paperWasOpen) paper.classList.add('is-open');
        if (!stackWasOpen) stack.classList.add('has-open');
        void paper.offsetWidth; // commit, no animation, before measuring

        const sectionRect = section.getBoundingClientRect();
        const coverRect = cover.getBoundingClientRect();
        const edgeCap = sectionRect.right - EDGE_MARGIN;

        // How many actual screen pixels one local --px unit is worth here
        // is a compound of the stack's scale AND the paper's own --os
        // scale — rather than re-derive that transform math (this file's
        // biggest source of bugs all session), measure it directly: nudge
        // --px by a known amount, see how far the paper really moved on
        // screen, and solve for the exact value from that real ratio. Pure
        // translate (open state has rotate(0deg)), so the ratio is the
        // same for every point on the paper — one probe covers both the
        // card and the flag.
        const basePx = cssNum(getComputedStyle(paper), '--px', 0);
        const cardR0 = card.getBoundingClientRect().left;
        const flagR0 = flag.getBoundingClientRect().right;
        const PROBE = 100;
        paper.style.setProperty('--px', (basePx + PROBE) + 'px');
        void paper.offsetWidth;
        const cardR1 = card.getBoundingClientRect().left;
        const pxPerLocalUnit = (cardR1 - cardR0) / PROBE;

        const roomForCover = (coverRect.right + COVER_GAP) - cardR0;
        const roomForEdge = edgeCap - flagR0;
        const room = Math.min(roomForCover, roomForEdge);
        const newPx = pxPerLocalUnit ? basePx + room / pxPerLocalUnit : basePx;

        if (!paperWasOpen) paper.classList.remove('is-open');
        if (!stackWasOpen) stack.classList.remove('has-open');
        paper.style.setProperty('--px', newPx + 'px');
    }

    // Transitions off for every paper AND the stack for the whole batch
    // (not just whichever paper is currently being measured) — toggling
    // has-open while calibrating paper A also matches paper B and C's
    // "loosen while a sheet is out" selector, and if their own transition
    // is still live, a later measurement in this same pass can catch them
    // mid-flight and read a wrong, blended position.
    function maximizeAllLandings() {
        const paperList = [...papers];
        const prevTransitions = paperList.map(p => p.style.transition);
        paperList.forEach(p => { p.style.transition = 'none'; });
        const stackPrevTransition = stack.style.transition;
        stack.style.transition = 'none';
        void stack.offsetWidth;

        paperList.forEach(maximizeLanding);

        paperList.forEach((p, i) => { p.style.transition = prevTransitions[i]; });
        stack.style.transition = stackPrevTransition;
    }

    // Landing position/size (--px/--py/--os) are scale-invariant: they're
    // defined once and read the same at every viewport width, since the
    // whole dossier (folder + papers) now scales as one uniform unit and
    // never shifts sideways to make room. So the journey only needs one
    // shape, not a separate mobile/desktop version of it.
    function buildFrames(paper, dir) {
        const cs = getComputedStyle(paper);
        const px = cssNum(cs, '--px', 0);
        const py = cssNum(cs, '--py', 0);
        const fx = cssNum(cs, '--fx', 0);
        const os = cssNum(cs, '--os', 1);
        const E1 = 'cubic-bezier(0.5, 0.05, 0.5, 0.9)';
        const E2 = 'cubic-bezier(0.4, 0, 0.6, 1)';
        const E3 = 'cubic-bezier(0.45, 0.08, 0.3, 1)';
        const E4 = 'cubic-bezier(0.3, 0.7, 0.4, 1)';
        const t = (x, y, r, s) => 'translate(' + x + 'px, ' + y + 'px) rotate(' + r + 'deg) scale(' + s + ')';

        // Scale interpolates monotonically between the resting size (1)
        // and the open reading size (os) — no squash below either end,
        // no bounce past it. lerp(a, b, p) walks that line.
        const lerp = (a, b, p) => a + (b - a) * p;

        if (dir === 'out') {
            return [
                { transform: t(0, 0, 2.19, 1),                                offset: 0,    easing: E1 },
                { transform: t(fx, 12, 1.2, lerp(1, os, 0.5)),                offset: 0.30, easing: E2 },
                { transform: t(fx + 15, 11, 1.0, lerp(1, os, 0.6)),           offset: 0.38, easing: E3 },
                { transform: t(px - 2, py + 3, 0.15, lerp(1, os, 0.97)),      offset: 0.82, easing: E4 },
                { transform: t(px, py, 0, os),                                offset: 1 }
            ];
        }
        return [
            { transform: t(px, py, 0, os),                                    offset: 0,    easing: E1 },
            { transform: t(fx, 10, 0.9, lerp(os, 1, 0.5)),                    offset: 0.30, easing: E2 },
            { transform: t(fx + 15, 11, 1.1, lerp(os, 1, 0.6)),               offset: 0.38, easing: E3 },
            { transform: t(px * 0.04, py * 0.05, 2.0, lerp(os, 1, 0.97)),     offset: 0.82, easing: E4 },
            { transform: t(0, 0, 2.19, 1),                                    offset: 1 }
        ];
    }

    // Safari sometimes skips a CSS transition entirely when the class
    // that triggers it is toggled in the same tick as other animation
    // work (here, the paper's own WAAPI animation starting) — it just
    // jumps to the end state instead of transitioning. Giving the class
    // change its own animation frame reliably avoids that.
    function nextFrame(fn) {
        requestAnimationFrame(() => requestAnimationFrame(fn));
    }

    function stopAnim(paper) {
        if (paper._anim) {
            paper._anim.onfinish = null;
            paper._anim.oncancel = null;
            paper._anim.cancel();
            paper._anim = null;
        }
        paper.style.transition = '';
    }

    // While the WAAPI choreography drives the paper, its CSS transition
    // must be OFF: removing/adding .is-open changes the transform target,
    // and per spec CSS transitions can outrank script animations on the
    // same property (Safari enforces this; Chrome is lenient) — which
    // played the plain transition (or nothing) instead of the journey.
    function soloAnimate(paper, frames) {
        paper.style.transition = 'none';
        const anim = paper.animate(frames, { duration: DUR });
        paper._anim = anim;
        return anim;
    }

    // freeze the element at its current mid-animation pose so the
    // fallback transition can tween smoothly from there (no snap)
    function freezePose(paper) {
        const pose = getComputedStyle(paper).transform;
        return function release() {
            paper.style.transform = pose;
            void paper.offsetWidth; // commit the frozen pose
            paper.style.transform = '';
        };
    }

    function close(paper) {
        if (!paper.classList.contains('is-open')) return;

        if (paper.dataset.state === 'open') {
            // fully out — play the slip-back-in choreography
            paper.classList.remove('is-open');
            paper.classList.add('is-closing');

            if (canAnimate && !reduceMotion) {
                // hold the sheet above the pile until it's clear of
                // everything (the 38% beat), then let it tuck under
                paper.style.zIndex = '20';
                const anim = soloAnimate(paper, buildFrames(paper, 'in'));
                setTimeout(() => {
                    if (paper.dataset.state === 'closed') paper.style.zIndex = '';
                }, DUR * 0.38);
                anim.onfinish = () => {
                    paper._anim = null;
                    paper.style.zIndex = '';
                    paper.style.transition = '';
                    paper.classList.remove('is-closing');
                };
            } else {
                // no WAAPI (or reduced motion): the CSS transition
                // glides it home in one move
                setTimeout(() => paper.classList.remove('is-closing'), DUR);
            }
        } else {
            // cancelled mid-pull — glide back from wherever it is.
            // open() may have already bumped z-index to 20 (past the 30%
            // mark, to clear the cover mid-flight) — if that never gets
            // cleared here, the paper stays stuck on top of the dossier
            // forever, even once it's back in the stack visually.
            const release = freezePose(paper);
            stopAnim(paper);
            paper.classList.remove('is-open');
            paper.style.zIndex = '';
            release();
        }
        paper.dataset.state = 'closed';
        if (!stack.querySelector('.brand-paper.is-open')) {
            nextFrame(() => {
                void stack.offsetWidth; // commit current pose before the toggle
                if (!stack.querySelector('.brand-paper.is-open')) {
                    stack.classList.remove('has-open');
                }
            });
        }
    }

    function open(paper) {
        papers.forEach(p => { if (p !== paper) close(p); });

        const wasClosing = paper.classList.contains('is-closing');
        if (wasClosing) {
            // re-grabbed mid-return — skip choreography, glide out from here
            const release = freezePose(paper);
            stopAnim(paper);
            paper.classList.remove('is-closing');
            paper.classList.add('is-open');
            paper.style.zIndex = '';
            release();
            paper.dataset.state = 'open';
        } else {
            paper.dataset.state = 'opening';
            // CSS's .is-open rule jumps z-index to 20 the instant the class
            // lands — before the paper has actually travelled anywhere —
            // so it visually overlaps the folder cover and the other flags
            // from frame 0. Hold it at its normal stacking depth instead,
            // and only rise above everything once it's genuinely clear of
            // the pile (matches the same beat the close() side already
            // uses for the mirror-image reason).
            const restingZ = getComputedStyle(paper).zIndex;
            paper.classList.add('is-open');
            paper.style.zIndex = restingZ;
            if (canAnimate && !reduceMotion) {
                const anim = soloAnimate(paper, buildFrames(paper, 'out'));
                setTimeout(() => {
                    if (paper.classList.contains('is-open')) paper.style.zIndex = '20';
                }, DUR * 0.3);
                anim.onfinish = () => {
                    paper._anim = null;
                    paper.style.transition = '';
                    paper.style.zIndex = '';
                    if (paper.classList.contains('is-open')) paper.dataset.state = 'open';
                };
            } else {
                setTimeout(() => {
                    if (paper.classList.contains('is-open')) paper.dataset.state = 'open';
                }, DUR);
            }
        }
        nextFrame(() => {
            void stack.offsetWidth; // commit current pose before the toggle
            stack.classList.add('has-open');
        });
    }

    papers.forEach(paper => {
        const flag = paper.querySelector('.brand-flag');
        if (!flag) return;

        flag.addEventListener('click', function (e) {
            e.stopPropagation();
            if (paper.classList.contains('is-open')) {
                close(paper);
            } else {
                open(paper);
            }
        });

        // clicking the pulled-out paper slides it back in
        paper.addEventListener('click', function () {
            close(paper);
        });
    });

    // Set the real max-right landing spot for the current width, then
    // keep it correct as the window is resized (e.g. rotating a tablet,
    // or just dragging the browser wider on desktop). Re-measured once
    // more after full load (fonts/images can still shift layout at the
    // moment this script first runs, since it's deferred but assets may
    // not have finished).
    maximizeAllLandings();
    window.addEventListener('load', maximizeAllLandings);
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(maximizeAllLandings);
    }
    let resizeT;
    window.addEventListener('resize', () => {
        clearTimeout(resizeT);
        resizeT = setTimeout(maximizeAllLandings, 150);
    });
}());

// ============================================================
// LENS / OPTICS — one-shot reveal on scroll (mobile/touch only;
// desktop uses the hover zone defined purely in CSS)
// ============================================================
(function () {
    const stack = document.querySelector('.lens-stack');
    if (!stack || !('IntersectionObserver' in window)) return;

    const io = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                stack.classList.add('in-view');
                io.unobserve(stack);
            }
        });
    }, { threshold: 0.45 });

    io.observe(stack);
}());
// ============================================================
// HERO VIDEO — autoplay rescue. Android Chrome (Data Saver /
// battery saver) and some in-app browsers block muted autoplay;
// the first user gesture is allowed to start playback, so nudge
// the video then. No-op everywhere autoplay already worked.
// ============================================================
(function () {
    const video = document.querySelector('.back-video');
    if (!video) return;

    function nudge() {
        if (video.paused) {
            const p = video.play();
            if (p && p.catch) p.catch(function () {});
        }
        document.removeEventListener('touchstart', nudge);
        document.removeEventListener('click', nudge);
    }

    document.addEventListener('touchstart', nudge, { passive: true, once: true });
    document.addEventListener('click', nudge, { once: true });
}());
