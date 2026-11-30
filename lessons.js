/* =========================================================
   NetDetective Lab: AI video lessons
   - Animated SVG "video" scenes driven by a pausable clock
   - Narration with the browser's speech synthesis, synchronised captions
   - University-lecturer wording first, Grade 12 wording on request
   - Understanding checks, extra examples, and (optional) live AI answers
   This file only ADDS a new view. It reuses helpers from script.js
   (state, save, addXp, toast, recordTopic, VIEWS, BADGES) and changes none of them.
   ========================================================= */
(function () {
    'use strict';

    const LESSONS = window.NDL_LESSONS || [];
    if (!LESSONS.length || typeof VIEWS === 'undefined') return;
    const NDL = window.NDL = window.NDL || {};
    NDL.timeScale = 1;                                    // tests can shorten timer-based narration
    const NS = 'http://www.w3.org/2000/svg';
    const SCENE_XP = 25, SCENE_XP_RETRY = 10, LESSON_XP = 60;

    /* ---------- small helpers ---------- */
    const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
    const txt = (parent, cls, x, y, s) => { const t = el('text', { class: cls || '', x, y }, parent); t.textContent = s; return t; };
    const ease = p => (p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
    const clear = node => { while (node && node.firstChild) node.removeChild(node.firstChild); };
    const reduced = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const lessonById = id => LESSONS.find(l => l.id === id);

    /* ---------- saved lesson progress (lives inside the app's normal saved state) ---------- */
    function LS() {
        if (!state.lessons || typeof state.lessons !== 'object') state.lessons = {};
        const l = state.lessons;
        if (!Array.isArray(l.done)) l.done = [];
        if (!l.pos || typeof l.pos !== 'object') l.pos = {};
        l.mode = l.mode === 'simple' ? 'simple' : 'academic';
        ['checksRight', 'checksTotal', 'firstTry', 'streak'].forEach(k => { if (typeof l[k] !== 'number') l[k] = 0; });
        if (typeof l.last !== 'string') l.last = '';
        return l;
    }
    const posOf = id => LS().pos[id] || 0;

    /* ---------- extra badges, registered with the existing badge system ---------- */
    if (typeof BADGES !== 'undefined') {
        BADGES.push(
            { id: 'first-lecture', icon: '🎓', name: 'First Lecture', desc: 'Complete your first video lesson', test: s => !!(s.lessons && s.lessons.done && s.lessons.done.length >= 1) },
            { id: 'sharp-mind', icon: '🧠', name: 'Sharp Mind', desc: 'Answer 8 lesson checkpoints correctly on the first try', test: s => !!(s.lessons && s.lessons.firstTry >= 8) },
            { id: 'scholar', icon: '📜', name: 'Scholar', desc: 'Complete every video lesson', test: s => !!(s.lessons && s.lessons.done && s.lessons.done.length >= LESSONS.length) }
        );
    }
    VIEWS.lessons = { eyebrow: 'LECTURE HALL / AI LECTURER', title: 'Video Lessons', render: renderLessons };

    /* =========================================================
       1. THE PAUSABLE ANIMATION CLOCK
       ========================================================= */
    const clock = { t: 0, last: 0, paused: false, tweens: [] };
    function tween(delay, dur, update, end, kind) {
        const k = reduced() ? 0.25 : 1;
        const tw = { t0: clock.t + delay * k, dur: Math.max(0.001, dur * k), update, end, kind };
        clock.tweens.push(tw);
        return tw;
    }
    function cancelTweens(kind) { clock.tweens = clock.tweens.filter(t => (kind ? t.kind !== kind : false)); }
    const viewActive = () => { const v = document.getElementById('view-lessons'); return !!(v && v.classList.contains('active')); };
    function frame(now) {
        requestAnimationFrame(frame);
        const dt = Math.min(0.1, ((now - clock.last) / 1000) || 0); clock.last = now;
        if (clock.paused || !viewActive() || !clock.tweens.length) return;
        clock.t += dt;
        clock.tweens.slice().forEach(tw => {
            const p = (clock.t - tw.t0) / tw.dur;
            if (p < 0) return;
            const q = Math.min(1, p);
            if (tw.update) tw.update(q);
            if (q >= 1) { const i = clock.tweens.indexOf(tw); if (i >= 0) clock.tweens.splice(i, 1); if (tw.end) tw.end(); }
        });
    }
    requestAnimationFrame(frame);

    /* =========================================================
       2. SCENE RENDERERS  (net / stack / wrap / bits)
       ========================================================= */
    const nodeDef = (vis, id) => vis.nodes.find(n => n.id === id);
    const modeNow = () => LS().mode;

    /* ----- net: devices, links and travelling packets ----- */
    const NetR = {
        build(sc, svg) {
            const vis = sc.visual, c = { nodes: {}, links: [], banner: null };
            const lkL = el('g', {}, svg), ndL = el('g', {}, svg);
            c.pkL = el('g', {}, svg); c.bnL = el('g', { class: 'bn' }, svg);
            vis.links.forEach(l => { const A = nodeDef(vis, l[0]), B = nodeDef(vis, l[1]); c.links.push({ a: l[0], b: l[1], ln: el('line', { class: 'lk', x1: A.x, y1: A.y, x2: B.x, y2: B.y }, lkL) }); });
            vis.nodes.forEach(n => {
                const g = el('g', { class: 'nd', transform: 'translate(' + n.x + ',' + n.y + ')' }, ndL);
                el('rect', { class: 'nd-box', x: -34, y: -34, width: 68, height: 68, rx: 16 }, g);
                txt(g, 'nd-ico', 0, 2, n.icon);
                const lbl = txt(g, 'nd-lbl', 0, 52, n.label), tag = txt(g, 'nd-tag', 0, 68, '');
                const xg = el('g', { class: 'nd-x', transform: 'translate(30,-30)' }, g);
                el('circle', { r: 11 }, xg); txt(xg, '', 0, 1, '✖');
                c.nodes[n.id] = { g, lbl, tag, xg, def: n };
            });
            return c;
        },
        derive(sc, upto) {
            const st = { vis: new Set(), tags: {}, xs: new Set(), banner: '' };
            for (let i = 0; i <= upto; i++) {
                const v = sc.beats[i].v || {};
                (v.show || []).forEach(id => st.vis.add(id)); (v.hide || []).forEach(id => st.vis.delete(id));
                if (v.tag) Object.assign(st.tags, v.tag);
                (v.x || []).forEach(id => st.xs.add(id)); (v.unx || []).forEach(id => st.xs.delete(id));
                if (v.banner !== undefined) st.banner = v.banner;
            }
            return st;
        },
        apply(c, sc, i, animate) {
            const st = this.derive(sc, i), v = sc.beats[i].v || {};
            Object.keys(c.nodes).forEach(id => {
                const n = c.nodes[id], on = st.vis.has(id);
                n.g.classList.toggle('on', on);
                n.lbl.textContent = (modeNow() === 'simple' && n.def.simple) ? n.def.simple : n.def.label;
                n.tag.textContent = st.tags[id] || '';
                n.xg.classList.toggle('on', st.xs.has(id));
            });
            c.links.forEach(l => l.ln.classList.toggle('on', st.vis.has(l.a) && st.vis.has(l.b)));
            this.setBanner(c, st.banner);
            cancelTweens('pk'); clear(c.pkL);
            if (!animate) return;
            (v.glow || []).forEach(id => { const g = c.nodes[id] && c.nodes[id].g; if (!g) return; g.classList.add('glow'); tween(0, 2.8, null, () => g.classList.remove('glow'), 'glow'); });
            if (v.send) this.launch(c, v.send);
        },
        setBanner(c, text) {
            if (c.banner === text) return;
            c.banner = text; clear(c.bnL);
            if (!text) return;
            const w = Math.max(120, text.length * 7.6 + 34);
            el('rect', { x: 320 - w / 2, y: 10, width: w, height: 26, rx: 13 }, c.bnL);
            txt(c.bnL, '', 320, 24, text);
            c.bnL.setAttribute('opacity', 0);
            tween(0, 0.4, p => c.bnL.setAttribute('opacity', p), null, 'bn');
        },
        launch(c, sends) {
            let delay = 0;
            sends.forEach(s => {
                const A = c.nodes[s.f].def, B = c.nodes[s.t].def, dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
                const sx = A.x + ux * 42, sy = A.y + uy * 42, ex = B.x - ux * 42, ey = B.y - uy * 42;
                const label = (modeNow() === 'simple' && s.simple) ? s.simple : s.text, w = Math.max(46, label.length * 6.4 + 18), frac = s.drop ? 0.58 : 1;
                const g = el('g', { class: 'pk pk-' + (s.c || 'cyan'), opacity: 0, transform: 'translate(' + sx + ',' + sy + ')' }, c.pkL);
                el('rect', { x: -w / 2, y: -12, width: w, height: 24, rx: 12 }, g); txt(g, '', 0, 1, label);
                tween(delay, 1.15, p => {
                    const e = ease(p) * frac;
                    g.setAttribute('transform', 'translate(' + (sx + (ex - sx) * e) + ',' + (sy + (ey - sy) * e) + ')');
                    g.setAttribute('opacity', p < 0.1 ? p / 0.1 : 1);
                }, () => {
                    if (s.drop) {
                        const px = sx + (ex - sx) * frac, py = sy + (ey - sy) * frac, x = txt(c.pkL, 'pk-x', px, py - 28, '✖');
                        tween(0.5, 0.6, p => { g.setAttribute('opacity', 1 - p); x.setAttribute('opacity', 1 - p * 0.6); }, () => { g.remove(); }, 'pk');
                    } else tween(0.45, 0.5, p => g.setAttribute('opacity', 1 - p), () => g.remove(), 'pk');
                }, 'pk');
                delay += 1.05;
            });
        }
    };

    /* ----- stack: the seven OSI layers ----- */
    const OSI = [
        { n: 7, name: 'Application', pdu: 'Data', ex: 'HTTP · DNS · SMTP' }, { n: 6, name: 'Presentation', pdu: 'Data', ex: 'TLS · encoding · compression' },
        { n: 5, name: 'Session', pdu: 'Data', ex: 'dialogue control · sockets' }, { n: 4, name: 'Transport', pdu: 'Segment', ex: 'TCP · UDP · port numbers' },
        { n: 3, name: 'Network', pdu: 'Packet', ex: 'IP · ICMP · routers' }, { n: 2, name: 'Data Link', pdu: 'Frame', ex: 'Ethernet · MAC · switches' },
        { n: 1, name: 'Physical', pdu: 'Bits', ex: 'cables · Wi-Fi · signals' }
    ];
    const StackR = {
        build(sc, svg) {
            const c = { rows: {} };
            txt(svg, 'stk-title', 30, 22, 'OSI REFERENCE MODEL');
            OSI.forEach((L, k) => {
                const y = 32 + k * 39, g = el('g', { class: 'row ' + (L.n >= 5 ? 'g-up' : L.n === 4 ? 'g-tr' : 'g-lo') }, svg);
                el('rect', { x: 30, y, width: 250, height: 33, rx: 9 }, g);
                txt(g, 'rn', 46, y + 17, L.n + '   ' + L.name);
                txt(g, 'rp', 306, y + 10, L.pdu); txt(g, 're', 306, y + 24, L.ex);
                c.rows[L.n] = g;
            });
            c.note = el('g', { class: 'note-pill' }, svg);
            c.noteRect = el('rect', { y: 318, height: 30, rx: 15 }, c.note); c.noteText = txt(c.note, '', 320, 333, '');
            return c;
        },
        apply(c, sc, i) {
            const v = sc.beats[i].v || {}, hl = v.hl || [];
            Object.keys(c.rows).forEach(n => { c.rows[n].classList.toggle('hl', hl.indexOf(+n) >= 0); c.rows[n].classList.toggle('dim', hl.length > 0 && hl.indexOf(+n) < 0); });
            if (v.note) {
                const w = v.note.length * 7.6 + 36;
                c.noteText.textContent = v.note; c.noteRect.setAttribute('x', 320 - w / 2); c.noteRect.setAttribute('width', w); c.note.classList.add('on');
            } else c.note.classList.remove('on');
        }
    };

    /* ----- wrap: encapsulation of a message ----- */
    const WrapR = {
        build(sc, svg) {
            const c = { items: [] }, grp = el('g', { class: 'wr-grp' }, svg); c.grp = grp;
            const box = (cls, x, w, label, lvl, detail) => {
                const g = el('g', { class: 'wr wr-box ' + cls }, grp);
                el('rect', { x, y: 150, width: w, height: 60, rx: 8 }, g); txt(g, '', x + w / 2, 181, label);
                if (detail) txt(g, 'wr-det', x + w / 2, 228, detail);
                c.items.push({ g, lvl });
            };
            const bracket = (cls, color, x1, x2, level, label, lvl) => {
                const y = 142 - level * 22, g = el('g', { class: 'wr wr-br' }, grp);
                el('path', { d: 'M' + x1 + ' ' + (y + 6) + ' V' + y + ' H' + x2 + ' V' + (y + 6), stroke: color }, g);
                const t = txt(g, '', (x1 + x2) / 2, y - 6, label); t.setAttribute('fill', color);
                c.items.push({ g, lvl });
            };
            box('data', 335, 130, 'HTTP data', 0, 'application data');
            box('tcp', 265, 70, 'TCP', 1, 'ports · seq no.');
            box('ip', 195, 70, 'IP', 2, 'src · dst IP');
            box('eth', 125, 70, 'Eth', 3, 'MAC addresses');
            box('fcs', 465, 50, 'FCS', 3, 'error check');
            bracket('', '#34d399', 335, 465, 0, 'DATA', 0);
            bracket('', '#22d3ee', 265, 465, 1, 'SEGMENT  (Transport)', 1);
            bracket('', '#8b5cf6', 195, 465, 2, 'PACKET  (Network)', 2);
            bracket('', '#4f83ff', 125, 515, 3, 'FRAME  (Data Link)', 3);
            const bits = el('g', { class: 'wr' }, grp); txt(bits, 'wr-bits', 320, 282, '0100 1101 1010 0011 1100 …'); txt(bits, 'wr-det', 320, 304, 'sent as bits on the wire (Physical layer)');
            c.items.push({ g: bits, lvl: 3 });
            return c;
        },
        apply(c, sc, i) {
            const k = (sc.beats[i].v || {}).wrap || 0, span = [[335, 465], [265, 465], [195, 465], [125, 515]][k];
            c.items.forEach(it => it.g.classList.toggle('on', it.lvl <= k));
            c.grp.style.transform = 'translateX(' + (320 - (span[0] + span[1]) / 2) + 'px)';
        }
    };

    /* ----- bits: binary view of an IPv4 address ----- */
    const toBits = ip => ip.split('.').map(o => (+o).toString(2).padStart(8, '0')).join('');
    const dotted = b => [0, 8, 16, 24].map(k => parseInt(b.slice(k, k + 8), 2)).join('.');
    const BitsR = {
        X: i => 46 + i * 16 + Math.floor(i / 8) * 12,
        build(sc, svg) {
            const vis = sc.visual, c = { ipb: toBits(vis.ip), def: vis.prefix, rows: {}, prevNet: false, lineX: null };
            const defs = [['ip', 76], ['mask', 144], ['net', 212], ['bc', 280]];
            c.regNet = txt(svg, 'regtxt', 0, 32, 'NETWORK PART'); c.regHost = txt(svg, 'regtxt', 0, 32, 'HOST PART');
            c.regNet.setAttribute('fill', '#22d3ee'); c.regHost.setAttribute('fill', '#b9a3ff');
            c.line = el('line', { class: 'splitline', y1: 40, y2: 312, x1: 0, x2: 0, opacity: 0 }, svg);
            defs.forEach(d => {
                const lbl = txt(svg, 'rowlbl', this.X(0), d[1] - 9, ''), cells = [];
                for (let i = 0; i < 32; i++) {
                    const g = el('g', { class: 'bit' }, svg); el('rect', { x: this.X(i), y: d[1], width: 14, height: 26, rx: 4 }, g);
                    const t = txt(g, '', this.X(i) + 7, d[1] + 14, '0'); cells.push({ g, t });
                }
                c.rows[d[0]] = { lbl, cells, y: d[1] };
            });
            c.oct = el('rect', { class: 'octbox', x: this.X(24) - 4, y: 72, width: 136, height: 34, opacity: 0 }, svg);
            c.octT = txt(svg, 'regtxt', this.X(24) + 64, 122, 'ONE OCTET = 8 BITS = 0 TO 255'); c.octT.setAttribute('fill', '#fbbf24'); c.octT.setAttribute('opacity', 0);
            c.hostsT = txt(svg, 'regtxt', 320, 330, ''); c.hostsT.setAttribute('fill', '#b9a3ff');
            c.noteT = txt(svg, 'regtxt', 320, 349, ''); c.noteT.setAttribute('fill', '#34d399');
            return c;
        },
        apply(c, sc, i, animate) {
            let prefix = c.def;
            for (let k = 0; k <= i; k++) { const p = (sc.beats[k].v || {}).prefix; if (p !== undefined) prefix = p; }
            const v = sc.beats[i].v || {}, rows = v.rows || [], X = this.X;
            const ipb = c.ipb, maskb = Array.from({ length: 32 }, (_, k) => (k < prefix ? '1' : '0')).join('');
            const netb = Array.from({ length: 32 }, (_, k) => (ipb[k] === '1' && maskb[k] === '1' ? '1' : '0')).join('');
            const bcb = Array.from({ length: 32 }, (_, k) => (k < prefix ? ipb[k] : '1')).join('');
            const data = { ip: ipb, mask: maskb, net: netb, bc: bcb };
            const labels = {
                ip: 'IP ADDRESS            ' + dotted(ipb), mask: 'SUBNET MASK /' + prefix + '      ' + dotted(maskb),
                net: 'NETWORK ADDRESS (IP AND MASK)   ' + dotted(netb), bc: 'BROADCAST ADDRESS (HOST BITS ALL 1)   ' + dotted(bcb)
            };
            const staggerNet = animate && rows.indexOf('net') >= 0 && !c.prevNet;
            Object.keys(c.rows).forEach(r => {
                const row = c.rows[r], on = rows.indexOf(r) >= 0;
                row.lbl.textContent = labels[r]; row.lbl.classList.toggle('on', on);
                row.cells.forEach((cell, k) => {
                    cell.t.textContent = data[r][k];
                    cell.g.classList.toggle('on', on); cell.g.classList.toggle('one', data[r][k] === '1');
                    cell.g.classList.toggle('net', !!v.split && k < prefix); cell.g.classList.toggle('host', !!v.split && k >= prefix);
                    cell.g.style.transitionDelay = (staggerNet && r === 'net') ? (k * 28) + 'ms' : '0ms';
                });
            });
            c.prevNet = rows.indexOf('net') >= 0;
            const bx = prefix > 0 && prefix < 32 ? (X(prefix - 1) + 14 + X(prefix)) / 2 : X(0) - 4;
            const from = c.lineX === null ? bx : c.lineX; c.lineX = bx;
            c.line.setAttribute('opacity', v.split ? 1 : 0);
            if (animate && v.split && from !== bx) tween(0, 0.6, p => { const x = from + (bx - from) * ease(p); c.line.setAttribute('x1', x); c.line.setAttribute('x2', x); }, null, 'line');
            else { c.line.setAttribute('x1', bx); c.line.setAttribute('x2', bx); }
            c.regNet.setAttribute('x', (X(0) + bx) / 2); c.regHost.setAttribute('x', (bx + X(31) + 14) / 2);
            c.regNet.setAttribute('opacity', v.split && prefix > 6 ? 1 : 0); c.regHost.setAttribute('opacity', v.split && prefix < 26 ? 1 : 0);
            c.oct.setAttribute('opacity', v.octet === 3 ? 1 : 0); c.octT.setAttribute('opacity', v.octet === 3 ? 1 : 0);
            c.hostsT.textContent = v.hosts ? (32 - prefix) + ' host bits  →  2^' + (32 - prefix) + ' = ' + Math.pow(2, 32 - prefix) + ' addresses in this subnet' : '';
            c.noteT.textContent = v.note || '';
        }
    };
    const RENDER = { net: NetR, stack: StackR, wrap: WrapR, bits: BitsR };

    /* =========================================================
       3. NARRATION (speech synthesis + timer fallback) AND CAPTIONS
       ========================================================= */
    const P = {
        li: -1, si: 0, bi: -1, phase: 'list', userPaused: false, token: 0, speed: 1, voiceOn: true, cc: true, voiceURI: '',
        ctx: null, sc: null, narr: null, beatNarr: null, exIdx: {}, simp: {}, chk: {}, ret: null, words: [], offs: [], boundary: false,
        wordTimer: null, wd: null, st: null, wordStart: 0, wordEst: 1000, inter: null
    };
    const ai = { enabled: null };

    try { const pf = JSON.parse(localStorage.getItem('ndl-prefs') || '{}'); if (pf.speed) P.speed = pf.speed; if (pf.voiceOn === false) P.voiceOn = false; if (pf.cc === false) P.cc = false; if (pf.voiceURI) P.voiceURI = pf.voiceURI; } catch (e) { /* defaults */ }
    const savePrefs = () => { try { localStorage.setItem('ndl-prefs', JSON.stringify({ speed: P.speed, voiceOn: P.voiceOn, cc: P.cc, voiceURI: P.voiceURI })); } catch (e) { /* ignore */ } };

    const hasTTS = () => 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
    const allVoices = () => { try { return hasTTS() ? (speechSynthesis.getVoices() || []) : []; } catch (e) { return []; } };
    const engVoices = () => allVoices().filter(v => /^en/i.test(v.lang));
    function pickVoice() {
        const vs = engVoices();
        if (P.voiceURI) { const m = vs.find(v => v.voiceURI === P.voiceURI); if (m) return m; }
        return vs.find(v => /en[-_]ZA/i.test(v.lang)) || vs.find(v => /natural|neural|online|premium|enhanced/i.test(v.name) && /en[-_](GB|US|AU)/i.test(v.lang)) ||
            vs.find(v => /en[-_]GB/i.test(v.lang)) || vs.find(v => /en[-_]US/i.test(v.lang)) || vs[0] || null;
    }
    const canSpeak = () => P.voiceOn && hasTTS() && engVoices().length > 0;
    function cancelSpeech() { try { if (hasTTS()) speechSynthesis.cancel(); } catch (e) { /* ignore */ } }
    function stopTimers() { clearTimeout(P.wd); clearTimeout(P.st); clearInterval(P.wordTimer); P.wd = P.st = P.wordTimer = null; }
    function stopAll() { P.token++; cancelSpeech(); stopTimers(); }

    function setWords(text) {
        P.words = text.split(/\s+/).filter(Boolean); P.offs = [];
        let pos = 0; P.words.forEach(w => { const k = text.indexOf(w, pos); P.offs.push(k); pos = k + w.length; });
    }
    function paintWords(idx) {
        const box = document.getElementById('ndlCapText'); if (!box) return;
        const spans = box.children;
        for (let k = 0; k < spans.length; k++) spans[k].className = 'w' + (k < idx ? ' done' : k === idx ? ' now' : '');
    }
    function showCaption(text, label, cls) {
        const lab = document.getElementById('ndlCapLabel'), box = document.getElementById('ndlCapText'), wrap = document.getElementById('ndlCaption');
        if (!box) return;
        setWords(text);
        box.innerHTML = P.words.map(w => '<span class="w">' + esc(w) + '</span>').join(' ');
        lab.textContent = label; lab.className = 'cap-label ' + (cls || '');
        wrap.hidden = !P.cc;
    }
    /* speak one passage; call done() when it has finished */
    function speak(text, done) {
        const tok = ++P.token; cancelSpeech(); stopTimers(); P.boundary = false;
        const n = text.split(/\s+/).length, est = Math.max(900, (n / (2.45 * P.speed) + 0.5) * 1000) * NDL.timeScale;
        P.wordStart = performance.now(); P.wordEst = est;
        P.wordTimer = setInterval(() => { if (P.boundary || P.userPaused) return; paintWords(Math.min(P.words.length - 1, Math.floor((performance.now() - P.wordStart) / P.wordEst * P.words.length))); }, 90);
        let fin = false;
        const finish = () => { if (fin || tok !== P.token) return; fin = true; stopTimers(); paintWords(P.words.length); if (done) done(); };
        if (canSpeak()) {
            P.st = setTimeout(() => {      // short delay: Chrome drops a speak() issued right after cancel()
                if (tok !== P.token) return;
                const u = new SpeechSynthesisUtterance(text), v = pickVoice();
                if (v) { u.voice = v; u.lang = v.lang; }
                u.rate = P.speed; u.pitch = 1;
                u.onend = finish;
                u.onerror = ev => { if (ev && (ev.error === 'interrupted' || ev.error === 'canceled')) return; clearTimeout(P.wd); P.wd = setTimeout(finish, est); };
                u.onboundary = ev => {
                    if (tok !== P.token || (ev.name && ev.name !== 'word')) return;
                    P.boundary = true;
                    let idx = 0; for (let k = 0; k < P.offs.length; k++) if (P.offs[k] <= ev.charIndex) idx = k;
                    paintWords(idx);
                };
                try { speechSynthesis.speak(u); } catch (e) { P.wd = setTimeout(finish, est); return; }
                P.wd = setTimeout(finish, est * 2.4 + 4000);     // safety net if the browser never reports the end
            }, 70);
        } else P.wd = setTimeout(finish, est);
    }

    /* =========================================================
       4. LESSON LIST
       ========================================================= */
    const host = () => document.getElementById('lessonHost');
    const L_ = () => LESSONS[P.li];
    const S_ = () => LESSONS[P.li].scenes[P.si];

    function loadAiStatus() {
        if (ai.enabled !== null) return Promise.resolve();
        if (location.protocol === 'file:') { ai.enabled = false; return Promise.resolve(); }
        return fetch('/api/ai/status', { credentials: 'same-origin', headers: { 'X-Requested-With': 'NetDetective' } })
            .then(r => r.json()).then(j => { ai.enabled = j && j.enabled === true; }).catch(() => { ai.enabled = false; })
            .then(() => { const c = document.getElementById('aiChip'); if (c) c.replaceWith(aiChip()); });
    }
    function aiChipHtml() { return '<span class="chip ' + (ai.enabled ? 'green' : '') + '" id="aiChip">' + (ai.enabled === null ? 'LIVE AI: CHECKING…' : ai.enabled ? 'LIVE AI ANSWERS: ON' : 'LIVE AI ANSWERS: OFF') + '</span>'; }
    function aiChip() { const d = document.createElement('div'); d.innerHTML = aiChipHtml(); return d.firstChild; }


    /* =========================================================
       3b. THE TUTOR'S PERSONALITY, STREAKS AND CELEBRATIONS
       The lecture itself stays academic. Around it the tutor is
       warm, quick and a bit funny, like a friend who knows the subject.
       ========================================================= */
    const pick = a => a[Math.floor(Math.random() * a.length)];
    const T = {
        cheer: ['Yes! Nailed it.', 'Boom. That is exactly right.', 'Look at you go.', 'Correct, and you made it look easy.', 'That is the one. Nice work.', 'Spot on. I am impressed.'],
        oops: ['Ooh, close, but not quite, and that is completely fine.', 'Good guess, wrong door.', 'Not this time, and honestly that is how people learn this stuff.', 'Almost. This one is sneaky.'],
        again: ['Have another go, or hit "I don\'t understand" and I will explain it a different way.', 'Take another look. Or tap "I don\'t understand" and I will break it down.'],
        askOpen: ['Great question.', 'Ooh, I like that question.', 'Good one, this trips up a lot of people.'],
        done: ['Lesson complete! You absolutely crushed that one.', 'And that is a wrap. Properly well done.', 'Lesson done. You should feel good about that one.']
    };
    const HOOKS = {
        'osi:0': 'Picture the internet as a giant pizza delivery operation, where every layer is a person with one very specific job. Let me introduce the crew.',
        'osi:1': 'Here is a fun one. Your message gets wrapped like a gift inside a gift inside a gift, and every wrapper has a purpose. Let us unwrap it together.',
        'osi:2': 'Now for the superpower. Once you know the layers, you can debug a broken network like a detective, starting at the cable and working up.',
        'subnet:0': 'Quick confession. IP addresses look like random numbers, but they are really binary in disguise. Let us pull the mask off.',
        'subnet:1': 'A subnet mask is basically a highlighter pen. Everything it marks is the network, and everything else is the host. Watch this.',
        'subnet:2': 'Time to find the network address the way the pros do. Do not panic, it is just comparing bits, and I will walk you through it.',
        'dns:0': 'Nobody remembers phone numbers anymore, and nobody remembers IP addresses either. DNS is the contacts app of the internet.',
        'dns:1': 'Ever wondered what happens in the split second after you type a website name? Plot twist: a lot.',
        'dns:2': 'Here is where it gets spicy. If the contacts app lies to you, you land on the wrong site. Let us see how, and how we stop it.',
        'dhcp:0': 'Every time you join Wi-Fi, something hands you an address without you lifting a finger. Meet the unsung hero, DHCP.',
        'dhcp:1': 'Four little messages, one tidy acronym. It is like checking into a hotel, so let us walk up to the front desk.',
        'dhcp:2': 'What if a fake receptionist started handing out the keys? Let us talk about rogue servers and how to catch them.',
        'tcp:0': 'Before TCP says anything important, it politely says hello three times. Here is why that matters.',
        'tcp:1': 'Lost a packet? No stress. TCP keeps receipts and asks for a resend. Let us watch it do that.',
        'tcp:2': 'Imagine a thousand people knocking on a door and running off before it opens. That is a SYN flood, and the door runs out of room.',
        'security:0': 'ARP is the part of the network that simply believes whatever it hears. Yes, really. Let us see why that is a problem.',
        'security:1': 'This is the classic man in the middle setup, shown from the defender\'s side so you can spot it and shut it down.',
        'security:2': 'Last stop: defence. No single wall saves you, so we stack them, like a castle with a moat, guards and a locked vault.'
    };
    const ACCENT = { osi: '#8b5cf6', subnet: '#22d3ee', dns: '#fbbf24', dhcp: '#34d399', tcp: '#f472b6', security: '#fb7185' };
    const hookFor = () => HOOKS[L_().id + ':' + P.si] || '';
    function setBubble(t) { const b = document.getElementById('ndlBubble'); if (b) { b.textContent = t; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } }

    const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    function bumpStreak() {
        const L = LS(), t = ymd(new Date());
        if (L.last === t) return;
        const y = new Date(); y.setDate(y.getDate() - 1);
        L.streak = L.last === ymd(y) ? L.streak + 1 : 1; L.last = t; save();
        if (L.streak > 1) toast('🔥 ' + L.streak + ' day streak. Keep it burning!', 'xp');
    }
    function liveStreak() {   // a streak not continued yesterday or today is gone
        const L = LS(); if (!L.last) return 0;
        const y = new Date(); y.setDate(y.getDate() - 1);
        return (L.last === ymd(new Date()) || L.last === ymd(y)) ? L.streak : 0;
    }
    function celebrate(big) {
        if (reduced()) return;
        const c = document.createElement('div'); c.className = 'confetti'; c.setAttribute('aria-hidden', 'true');
        const cols = ['#8b5cf6', '#22d3ee', '#fbbf24', '#34d399', '#f472b6', '#fb7185'], n = big ? 60 : 18;
        for (let i = 0; i < n; i++) {
            const e = document.createElement('i');
            e.style.cssText = 'left:' + (big ? Math.random() * 100 : 35 + Math.random() * 30) + '%;background:' + cols[i % cols.length] + ';animation-delay:' + (Math.random() * .25).toFixed(2) + 's;animation-duration:' + (1.1 + Math.random() * .9).toFixed(2) + 's;--dx:' + Math.round((Math.random() - .5) * 220) + 'px;--r:' + Math.round(Math.random() * 720) + 'deg';
            c.appendChild(e);
        }
        document.body.appendChild(c); setTimeout(() => c.remove(), 2400);
    }

    /* When live AI is off the tutor still answers: it finds the closest part of the course. */
    const STOP = new Set('the and for with what why how does did can its this that when which who whom you your from about into over are was were have has had not but they them then there their than just really please tell explain mean means meaning'.split(' '));
    const kw = t => (String(t).toLowerCase().match(/[a-z0-9]+/g) || []).filter(w => w.length > 2 && !STOP.has(w));
    function localAnswer(q) {
        const qs = new Set(kw(q)); if (!qs.size) return null;
        let best = null;
        LESSONS.forEach((l, li) => l.scenes.forEach((s, si) => s.beats.forEach(b => {
            const hay = new Set(kw(b.a + ' ' + b.s + ' ' + s.title + ' ' + l.title)); let sc = 0;
            qs.forEach(w => { if (hay.has(w)) sc += w.length >= 5 ? 2 : 1; });
            if (li === P.li) sc += 0.5;
            if (!best || sc > best.sc) best = { sc, l, s, b, si };
        })));
        return best && best.sc >= 3 ? best : null;
    }

    function renderLessons() {
        const h = host(); if (!h) return;
        if (P.li >= 0) { openLesson(LESSONS[P.li].id, P.si, true); return; }
        P.phase = 'list';
        const L = LS(), cur = L.cur && lessonById(L.cur.lesson);
        let banner = '';
        if (cur && posOf(cur.id) < cur.scenes.length) {
            const si = Math.min(posOf(cur.id), cur.scenes.length - 1);
            banner = '<div class="continue-banner"><div><p class="eyebrow">CONTINUE WHERE YOU LEFT OFF</p><b>' + esc(cur.title) + '</b><p>Part ' + (si + 1) + ' of ' + cur.scenes.length + ': ' + esc(cur.scenes[si].title) + '</p></div>' +
                '<button class="btn btn-primary" data-ndl="open" data-id="' + cur.id + '">▶ Resume lesson</button></div>';
        }
        const doneN = LS().done.length, acc = LS().checksTotal ? Math.round(LS().checksRight / LS().checksTotal * 100) : 0, stk = liveStreak();
        const stats = '<div class="ps-row">' +
            '<div class="ps-tile"><span class="ps-ico">⚡</span><b>Level ' + level() + '</b><small>' + esc(rank()) + '</small></div>' +
            '<div class="ps-tile' + (stk ? ' hot' : '') + '"><span class="ps-ico">🔥</span><b>' + stk + ' day' + (stk === 1 ? '' : 's') + '</b><small>' + (stk ? 'learning streak' : 'start your streak today') + '</small></div>' +
            '<div class="ps-tile"><span class="ps-ico">🎓</span><b>' + doneN + ' / ' + LESSONS.length + '</b><small>lessons complete</small></div>' +
            '<div class="ps-tile"><span class="ps-ico">🎯</span><b>' + acc + '%</b><small>first-try accuracy</small></div></div>';
        const STEP = 128, XS = [50, 74, 50, 26], n = LESSONS.length, curIdx = (() => { const i = LESSONS.findIndex(l => LS().done.indexOf(l.id) < 0); return i < 0 ? n - 1 : i; })();
        const px = i => XS[i % 4], py = i => 56 + i * STEP;
        let dAll = '', dDone = '';
        for (let i = 0; i < n; i++) {
            const seg = i === 0 ? 'M' + px(0) + ',' + py(0) : ' C' + px(i - 1) + ',' + (py(i - 1) + STEP / 2) + ' ' + px(i) + ',' + (py(i) - STEP / 2) + ' ' + px(i) + ',' + py(i);
            dAll += seg; if (i <= curIdx) dDone += seg;
        }
        const nodes = LESSONS.map((l, i) => {
            const pos = posOf(l.id), cnt = l.scenes.length, done = LS().done.indexOf(l.id) >= 0, pct = Math.round((done ? cnt : Math.min(pos, cnt)) / cnt * 100), isCur = i === curIdx && !done;
            return '<div class="pnode' + (done ? ' done' : '') + (isCur ? ' cur' : '') + '" style="left:' + px(i) + '%;top:' + py(i) + 'px;--ac:' + (ACCENT[l.id] || '#8b5cf6') + ';--p:' + pct + '">' +
                (isCur ? '<span class="you">' + (pos > 0 ? 'KEEP GOING' : 'START HERE') + '</span>' : '') +
                '<button type="button" class="ring" data-ndl="open" data-id="' + l.id + '" aria-label="' + esc((done ? 'Review ' : pos > 0 ? 'Continue ' : 'Start ') + l.title) + '"><span class="face">' + l.icon + '</span>' + (done ? '<span class="tick">✓</span>' : '') + '</button>' +
                '<div class="plabel"><b>' + esc(l.title) + '</b><small>' + pct + '% · ' + cnt + ' parts · ~' + l.minutes + ' min</small></div></div>';
        }).join('');
        const mapH = py(n - 1) + 74;
        const path = '<section class="path-card" aria-label="Your learning path"><header class="path-head"><h3>Your learning path</h3><span class="chip purple">TAP A LEVEL TO PLAY</span></header>' +
            '<div class="path-map" style="height:' + mapH + 'px"><svg viewBox="0 0 100 ' + mapH + '" preserveAspectRatio="none" aria-hidden="true"><path class="p-all" d="' + dAll + '"/><path class="p-done" d="' + dDone + '"/></svg>' + nodes + '</div></section>';
        h.innerHTML = '<div class="section-heading"><div><p class="eyebrow">AI LECTURER · ANIMATED VIDEO LESSONS</p><h2>Learn it like a university lecture, or in plain language</h2>' +
            '<p class="lead">Each lesson is an animated video with a narrating AI lecturer and live captions. Not clear yet? Press <b>I don\'t understand</b> and the same idea is explained again in simple Grade 12 language, with everyday comparisons.</p></div>' + aiChipHtml() + '</div>' + banner + stats + path +
            '<h3 class="all-title">All lessons</h3><div class="lesson-grid">' + LESSONS.map(l => {
                const pos = posOf(l.id), n = l.scenes.length, done = LS().done.indexOf(l.id) >= 0, pct = Math.round((done ? n : Math.min(pos, n)) / n * 100);
                const label = done ? '✓ Review lesson' : pos > 0 ? '▶ Continue (part ' + (Math.min(pos, n - 1) + 1) + ')' : '▶ Start lesson';
                return '<article class="lesson-card' + (done ? ' done' : '') + '" style="--ac:' + (ACCENT[l.id] || '#8b5cf6') + '"><div class="case-top"><div class="case-icon">' + l.icon + '</div><span class="chip ' + (done ? 'green' : 'purple') + '">' + (done ? 'COMPLETED' : l.level.toUpperCase()) + '</span></div>' +
                    '<h4>' + esc(l.title) + '</h4><p class="sum">' + esc(l.summary) + '</p><div class="lesson-meta"><span class="chip">' + n + ' PARTS</span><span class="chip">~' + l.minutes + ' MIN</span><span class="chip">🎧 NARRATED</span></div>' +
                    '<div class="lesson-prog"><div class="bar"><i style="width:' + pct + '%"></i></div><span>' + pct + '%</span></div>' +
                    '<button class="btn ' + (done ? 'btn-ghost' : 'btn-primary') + ' btn-sm" data-ndl="open" data-id="' + l.id + '">' + label + '</button></article>';
            }).join('') + '</div>';
        loadAiStatus();
    }

    /* =========================================================
       5. THE PLAYER
       ========================================================= */
    function playerHtml(lesson) {
        return '<div class="player-head"><button class="btn btn-ghost btn-sm" data-ndl="back" type="button">← All lessons</button><div class="titles"><p class="eyebrow">' + lesson.icon + ' ' + esc(lesson.title) + '</p><h2 id="ndlSceneTitle"></h2></div>' +
            '<div class="mode-seg" role="group" aria-label="Explanation style"><button type="button" class="academic" data-ndl="mode" data-m="academic">🎓 University lecturer</button><button type="button" class="simple" data-ndl="mode" data-m="simple">💡 Simple (Grade 12)</button></div></div>' +
            '<div class="player-grid"><div class="player-main">' +
            '<div class="stage-wrap panel"><div class="stage-box"><svg id="ndlStage" class="stage-svg" viewBox="0 0 640 360" role="img" aria-label="Animated lesson visual"></svg>' +
            '<span class="stage-title" id="ndlStageTitle"></span><span class="stage-badge" id="ndlStageBadge"></span>' +
            '<div class="stage-start" id="ndlStart"><h3 id="ndlStartTitle"></h3><p id="ndlStartText"></p><button class="btn btn-primary" type="button" data-ndl="start" id="ndlStartBtn">▶ Start lesson</button></div></div>' +
            '<div class="stage-caption" id="ndlCaption"><span class="cap-label" id="ndlCapLabel"></span><span id="ndlCapText"></span></div></div>' +
            '<div class="transport" role="group" aria-label="Playback controls">' +
            '<button class="tbtn" type="button" data-ndl="prevScene" id="ndlPrev" aria-label="Previous part" title="Previous part">⏮</button>' +
            '<button class="tbtn main" type="button" data-ndl="toggle" id="ndlPlay" aria-label="Play or pause" title="Play / pause (space)">▶</button>' +
            '<button class="tbtn" type="button" data-ndl="replay" id="ndlReplay" aria-label="Replay this part" title="Replay this part">↻</button>' +
            '<button class="tbtn" type="button" data-ndl="nextScene" id="ndlNext" aria-label="Next part" title="Next part">⏭</button>' +
            '<div class="scrub" id="ndlScrub" aria-label="Jump to a sentence"></div>' +
            '<select id="ndlSpeed" aria-label="Speaking speed"><option value="0.8">0.8×</option><option value="1">1×</option><option value="1.2">1.2×</option><option value="1.5">1.5×</option></select>' +
            '<select id="ndlVoice" aria-label="Voice"></select>' +
            '<button class="tbtn" type="button" data-ndl="voice" id="ndlVoiceBtn" aria-label="Voice on or off" title="Narration on / off">🔊</button>' +
            '<button class="tbtn" type="button" data-ndl="cc" id="ndlCcBtn" aria-label="Captions on or off" title="Captions on / off">CC</button></div>' +
            '<div id="ndlInter"></div><div id="ndlCheck"></div>' +
            '<details class="transcript"><summary>Transcript of this part</summary><ol id="ndlTranscript"></ol></details></div>' +
            '<aside class="player-side"><div class="panel"><header class="panel-head"><h3>Your tutor</h3>' + aiChipHtml() + '</header>' +
            '<div class="tutor-card"><div class="tutor-av" aria-hidden="true">🤖</div><p class="bubble" id="ndlBubble" aria-live="polite">Hey! I will teach it like a lecturer first. If it gets fuzzy, hit the button below and I will break it down in plain language. No judgement either way.</p></div><div class="side-actions">' +
            '<button class="btn btn-ghost btn-sm" type="button" data-ndl="simplify">😕 I don\'t understand: explain it simply</button>' +
            '<button class="btn btn-ghost btn-sm" type="button" data-ndl="example">➕ Give me another example</button></div>' +
            '<h4 class="sub">Ask the lecturer</h4><div class="ask-row"><input id="ndlAsk" type="text" maxlength="500" placeholder="Type your question…" autocomplete="off" aria-label="Ask the lecturer a question"><button class="btn btn-primary btn-sm" type="button" data-ndl="ask">Ask</button></div>' +
            '<p class="hint-small" id="ndlAskHint"></p></div>' +
            '<div class="panel"><header class="panel-head"><h3>Parts of this lesson</h3><span class="chip" id="ndlProgChip"></span></header><ol class="chapters" id="ndlChapters"></ol></div></aside></div>';
    }

    function openLesson(id, si, keepScene) {
        const idx = LESSONS.findIndex(l => l.id === id); if (idx < 0) return;
        stopAll(); clock.paused = false;
        P.li = idx; const n = LESSONS[idx].scenes.length, pos = posOf(id);
        let start = typeof si === 'number' ? si : (pos >= n ? 0 : pos);
        start = Math.max(0, Math.min(start, Math.min(pos, n - 1)));
        host().innerHTML = playerHtml(LESSONS[idx]);
        $('#ndlSpeed').value = String(P.speed);
        fillVoices(); loadAiStatus();
        const chip = host().querySelector('.player-side #aiChip'); if (chip) chip.id = 'aiChip2';
        loadScene(start);
        window.scrollTo(0, 0);
    }

    function fillVoices() {
        const sel = $('#ndlVoice'); if (!sel) return;
        const vs = engVoices();
        sel.innerHTML = vs.length ? '<option value="">Auto (best English voice)</option>' + vs.map(v => '<option value="' + esc(v.voiceURI) + '">' + esc(v.name) + ' (' + esc(v.lang) + ')</option>').join('') : '<option value="">No voices found: captions only</option>';
        sel.value = P.voiceURI && vs.some(v => v.voiceURI === P.voiceURI) ? P.voiceURI : '';
        sel.disabled = !vs.length;
    }
    if (hasTTS()) { try { speechSynthesis.addEventListener('voiceschanged', fillVoices); } catch (e) { /* older browsers */ } }

    function loadScene(si) {
        stopAll(); cancelTweens(); clock.t = clock.t; clock.paused = false;
        P.si = si; P.bi = -1; P.userPaused = false; P.narr = null; P.beatNarr = null; P.inter = null; P.phase = 'idle';
        const lesson = L_(), sc = S_(), svg = $('#ndlStage');
        clear(svg);
        P.ctx = RENDER[sc.type].build(sc, svg);
        RENDER[sc.type].apply(P.ctx, sc, 0, false);
        // show the first picture without spoiling later steps: apply "before the first beat"
        resetVisual();
        const L = LS(); L.cur = { lesson: lesson.id, scene: si }; save();
        $('#ndlInter').innerHTML = ''; $('#ndlCheck').innerHTML = '';
        $('#ndlCapText').innerHTML = ''; $('#ndlCapLabel').textContent = '';
        refreshUi();
    }
    /* before the first sentence: show the stage as an empty frame (type specific) */
    function resetVisual() {
        const sc = S_(), c = P.ctx;
        if (sc.type === 'net') { Object.keys(c.nodes).forEach(id => { c.nodes[id].g.classList.remove('on'); c.nodes[id].xg.classList.remove('on'); c.nodes[id].tag.textContent = ''; }); c.links.forEach(l => l.ln.classList.remove('on')); NetR.setBanner(c, ''); }
        else if (sc.type === 'stack') { StackR.apply(c, { beats: [{ v: { hl: [] } }] }, 0); }
        else if (sc.type === 'wrap') { c.items.forEach(it => it.g.classList.remove('on')); c.grp.style.transform = 'translateX(0px)'; }
        else if (sc.type === 'bits') { BitsR.apply(c, { beats: [{ v: { rows: [] } }] }, 0, false); }
    }

    function refreshUi() {
        const lesson = L_(), sc = S_(), n = lesson.scenes.length, pos = posOf(lesson.id), mode = modeNow();
        $('#ndlSceneTitle').textContent = 'Part ' + (P.si + 1) + ' of ' + n + ': ' + sc.title;
        $('#ndlStageTitle').textContent = 'Part ' + (P.si + 1) + ' · ' + sc.title;
        const badge = $('#ndlStageBadge'); badge.textContent = mode === 'simple' ? '💡 SIMPLE' : '🎓 LECTURER'; badge.className = 'stage-badge ' + mode;
        $$('.mode-seg button').forEach(b => b.classList.toggle('on', b.dataset.m === mode));
        $$('.mode-seg button').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.m === mode)); });
        const start = $('#ndlStart');
        start.hidden = P.phase !== 'idle';
        if (P.phase === 'idle') {
            $('#ndlStartTitle').textContent = sc.title;
            $('#ndlStartText').textContent = (pos > 0 && P.si === Math.min(pos, n - 1) && P.si > 0 ? 'Welcome back. You will continue from part ' + (P.si + 1) + '. ' : '') + (hookFor() ? hookFor() + ' ' : '') + '(Part ' + (P.si + 1) + ' of ' + n + '. Sound on for the narration, captions follow along.)';
            $('#ndlStartBtn').textContent = pos > 0 && P.si > 0 ? '▶ Continue lesson' : '▶ Start lesson';
        }
        const playing = (P.phase === 'lesson' || P.phase === 'interlude') && !P.userPaused;
        const pb = $('#ndlPlay'); pb.textContent = playing ? '⏸' : '▶'; pb.setAttribute('aria-label', playing ? 'Pause' : 'Play');
        $('#ndlPrev').disabled = P.si === 0; $('#ndlNext').disabled = P.si >= n - 1 || P.si >= pos;
        $('#ndlReplay').disabled = P.phase === 'idle' && P.bi < 0 ? false : false;
        $('#ndlVoiceBtn').textContent = P.voiceOn ? '🔊' : '🔇'; $('#ndlVoiceBtn').classList.toggle('on', P.voiceOn);
        $('#ndlCcBtn').classList.toggle('on', P.cc);
        $('#ndlCaption').hidden = !P.cc;
        $('#ndlAskHint').textContent = ai.enabled ? 'Live AI answers are on. Questions are answered in your chosen style.' : 'Live AI answers need an API key on the server (see README). Without it I still answer from the course material, and simple explanations and examples always work.';
        const scrub = $('#ndlScrub');
        scrub.innerHTML = sc.beats.map((b, i) => '<button type="button" data-ndl="beat" data-i="' + i + '" class="' + (i < P.bi ? 'seen' : i === P.bi ? 'cur' : '') + '" aria-label="Go to sentence ' + (i + 1) + '"></button>').join('');
        $('#ndlTranscript').innerHTML = sc.beats.map((b, i) => '<li class="' + (i === P.bi ? 'cur' : '') + '"><button type="button" data-ndl="beat" data-i="' + i + '">' + esc(mode === 'simple' ? b.s : b.a) + '</button></li>').join('');
        $('#ndlChapters').innerHTML = lesson.scenes.map((s, i) => {
            const done = i < pos, locked = i > pos;
            return '<li><button type="button" data-ndl="chap" data-i="' + i + '" class="' + (done ? 'done ' : '') + (i === P.si ? 'cur' : '') + '"' + (locked ? ' disabled' : '') + '><span class="num">' + (done ? '✓' : locked ? '🔒' : i + 1) + '</span><span>' + esc(s.title) + '</span></button></li>';
        }).join('');
        $('#ndlProgChip').textContent = Math.min(pos, n) + ' / ' + n + ' DONE';
    }

    /* ----- playing a part ----- */
    const beatText = b => (modeNow() === 'simple' ? b.s : b.a);
    function startScene() {
        P.phase = 'lesson'; P.userPaused = false; clock.paused = false;
        $('#ndlInter').innerHTML = ''; $('#ndlCheck').innerHTML = '';
        const hk = hookFor(), hkey = L_().id + ':' + P.si; P.hooked = P.hooked || {};
        if (hk && !P.hooked[hkey]) {
            P.hooked[hkey] = true; P.bi = -1;
            const go = () => { setTimeout(() => { if (P.phase !== 'lesson' || P.userPaused || P.bi !== -1) return; playBeat(0); }, 320 * NDL.timeScale); };
            P.beatNarr = { text: hk, label: 'Your tutor', cls: 'ex', onDone: go }; P.narr = P.beatNarr;
            setBubble(pick(['Sound on, captions on, brain on. Here we go.', 'Ready when you are. Let us make this click.']));
            showCaption(hk, 'Your tutor', 'ex'); refreshUi(); speak(hk, go); return;
        }
        playBeat(0);
    }
    function playBeat(i) {
        const sc = S_(), b = sc.beats[i];
        P.phase = 'lesson'; P.bi = i;
        RENDER[sc.type].apply(P.ctx, sc, i, true);
        const text = beatText(b);
        P.beatNarr = { text, label: modeNow() === 'simple' ? 'Simple explanation' : 'Lecturer', cls: modeNow() === 'simple' ? 'simple' : '', onDone: () => { setTimeout(() => { if (P.phase !== 'lesson' || P.userPaused) return; if (i + 1 < sc.beats.length) playBeat(i + 1); else sceneEnd(); }, 380 * NDL.timeScale); } };
        P.narr = P.beatNarr;
        showCaption(text, P.narr.label, P.narr.cls);
        refreshUi();
        speak(text, P.narr.onDone);
    }
    function pause() {
        if (P.userPaused) return;
        P.userPaused = true; clock.paused = true; P.token++; cancelSpeech(); stopTimers(); setBubble('Paused. Take your time, I am not going anywhere.'); refreshUi();
    }
    function resume() {
        if (!P.userPaused) return;
        P.userPaused = false; clock.paused = false;
        const n = P.narr;
        if (n) { showCaption(n.text, n.label, n.cls); speak(n.text, n.onDone); }
        refreshUi();
    }
    function togglePlay() {
        if (P.phase === 'idle') return startScene();
        if (P.phase === 'check' || P.phase === 'done') { restartScene(); return; }
        if (P.userPaused) resume(); else pause();
    }
    function jumpBeat(i) {
        if (P.phase === 'check' || P.phase === 'done' || P.phase === 'idle') { P.phase = 'lesson'; $('#ndlCheck').innerHTML = ''; }
        $('#ndlInter').innerHTML = ''; P.userPaused = false; clock.paused = false; stopAll(); playBeat(i);
    }
    function restartScene() { const si = P.si; loadScene(si); startScene(); }
    function gotoScene(si, autoplay) {
        const pos = posOf(L_().id); if (si < 0 || si >= L_().scenes.length || si > pos) return;
        loadScene(si); if (autoplay) startScene();
    }

    /* ----- understanding check at the end of each part ----- */
    function sceneEnd() {
        P.phase = 'check'; P.narr = null; stopTimers();
        const key = L_().id + ':' + P.si;
        const st = P.chk[key] || (P.chk[key] = { first: null, wrong: 0, usedEasy: false, which: 'main' });
        if (P.simp[key]) st.which = 'easy';
        showCheck();
    }
    function checkDef() { const key = L_().id + ':' + P.si, st = P.chk[key], c = S_().check; return st.which === 'easy' && c.easy ? c.easy : c; }
    function showCheck() {
        const key = L_().id + ':' + P.si, st = P.chk[key], def = checkDef(), box = $('#ndlCheck');
        if (!st.order || st.orderFor !== st.which) { st.order = shuffleIdx(def.o.length); st.orderFor = st.which; }
        const answered = st.done;
        box.innerHTML = '<div class="panel check-card"><p class="eyebrow">CHECKPOINT · DID YOU UNDERSTAND?</p><p class="q">' + esc(def.q) + '</p><div class="options" role="group">' +
            st.order.map(oi => '<button type="button" class="opt' + (answered && oi === def.a ? ' correct' : st.bad && st.bad.indexOf(oi) >= 0 ? ' wrong' : '') + '" data-ndl="opt" data-i="' + oi + '"' + (answered || (st.bad && st.bad.indexOf(oi) >= 0) ? ' disabled' : '') + '>' + esc(def.o[oi]) + '</button>').join('') +
            '</div><div class="feedback" id="ndlFeedback" aria-live="polite"></div><div class="btn-row" id="ndlCheckBtns"></div></div>';
        if (st.msg) { const f = $('#ndlFeedback'); f.className = 'feedback ' + (st.msgOk ? 'ok' : 'err'); f.textContent = st.msg; }
        if (answered) showContinue();
        refreshUi();
        if (!st.spoken) { st.spoken = true; narrateOnly(def.q, 'Checkpoint question', 'ex'); }
        box.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
    }
    function shuffleIdx(n) { const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function narrateOnly(text, label, cls, done) {
        P.narr = { text, label, cls, onDone: done || null }; P.userPaused = false; clock.paused = false;
        showCaption(text, label, cls); speak(text, done || (() => { }));
    }
    function showContinue() {
        const lesson = L_(), last = P.si >= lesson.scenes.length - 1, b = $('#ndlCheckBtns'); if (!b) return;
        b.innerHTML = '<button class="btn btn-primary" type="button" data-ndl="continue">' + (last ? '🎓 Finish lesson' : 'Continue to part ' + (P.si + 2) + ' →') + '</button><button class="btn btn-ghost" type="button" data-ndl="replay">↻ Replay this part</button>';
    }
    function answerCheck(oi) {
        const lesson = L_(), key = lesson.id + ':' + P.si, st = P.chk[key], def = checkDef();
        if (st.done) return;
        const ok = oi === def.a, firstEver = st.first === null;
        if (firstEver) { st.first = ok; const L = LS(); L.checksTotal++; if (ok) { L.checksRight++; L.firstTry++; } }
        recordTopic(lesson.topic, ok);
        if (ok) {
            const cheer = pick(T.cheer); st.done = true; st.msgOk = true; st.msg = '🎯 ' + cheer + ' ' + def.why; setBubble(cheer); bumpStreak(); celebrate(false);
            const L = LS(); let gained = 0;
            if (posOf(lesson.id) <= P.si) { L.pos[lesson.id] = P.si + 1; gained = st.first ? SCENE_XP : SCENE_XP_RETRY; }
            save();
            if (gained) addXp(gained, st.first ? 'first-try checkpoint' : 'checkpoint');
            showCheck(); narrateOnly(cheer + ' ' + def.why, 'Your tutor', 'ex');
        } else {
            st.bad = (st.bad || []).concat(oi); st.wrong++;
            const canSimplify = modeNow() === 'academic' && !st.usedEasy && S_().check.easy;
            if (canSimplify) {
                st.usedEasy = true; st.msgOk = false; st.msg = '😅 Not quite, and that is totally okay. Let me take another run at it in plain language, then I will ask you a friendlier question.'; setBubble('No stress. Let me say that like we are chatting over lunch.');
                st.bad = []; P.simp[key] = true; st.which = 'easy'; st.order = null; st.spoken = false; st.done = false;
                save();
                showCheck();
                narrateOnly('Ooh, not quite, and that is totally fine. Let me take another run at this in plain language, with a few everyday examples.', 'Your tutor', 'ex', () => { setTimeout(() => { setMode('simple', true); }, 250 * NDL.timeScale); });
            } else {
                st.msgOk = false;
                if (st.wrong >= 2 || !def.o.length) { st.done = true; st.msg = '💡 This one is sneaky. The answer is: ' + def.o[def.a] + '. ' + def.why + ' Replay this part, or move on when you are ready.'; setBubble('That one catches a lot of people out. You will get the next one.'); const L = LS(); if (posOf(lesson.id) <= P.si) { L.pos[lesson.id] = P.si + 1; } save(); }
                else { const o = pick(T.oops); st.msg = '🤔 ' + o + ' ' + pick(T.again); setBubble(o); }
                showCheck();
                if (st.done) narrateOnly(st.msg.replace(/^\S+\s/, ''), 'Your tutor', 'ex');
            }
        }
    }
    function afterContinue() {
        const lesson = L_();
        if (P.si >= lesson.scenes.length - 1) return completeLesson();
        gotoScene(P.si + 1, true);
    }
    function completeLesson() {
        const lesson = L_(), L = LS(); stopAll(); P.phase = 'done';
        const first = L.done.indexOf(lesson.id) < 0;
        if (first) { L.done.push(lesson.id); L.pos[lesson.id] = lesson.scenes.length; save(); addXp(LESSON_XP, 'lesson complete'); } else save();
        const nxt = LESSONS[P.li + 1];
        $('#ndlInter').innerHTML = '';
        $('#ndlCheck').innerHTML = '<div class="panel done-card"><div class="big">🎓</div><h3>Lesson complete: ' + esc(lesson.title) + '</h3><p>' + (first ? 'You earned ' + LESSON_XP + ' bonus XP. ' : 'Great revision. ') + 'You have answered ' + L.checksRight + ' of ' + L.checksTotal + ' checkpoints correctly on the first try so far.</p>' +
            '<div class="btn-row" style="justify-content:center;margin-top:14px">' + (nxt ? '<button class="btn btn-primary" type="button" data-ndl="open" data-id="' + nxt.id + '">Next lesson: ' + esc(nxt.title) + ' →</button>' : '') + '<button class="btn btn-ghost" type="button" data-ndl="back">All lessons</button><button class="btn btn-ghost" type="button" data-ndl="replay">↻ Replay last part</button></div></div>';
        const dn = pick(T.done); setBubble(dn); bumpStreak(); celebrate(true); narrateOnly(dn, 'Your tutor', 'ex');
        refreshUi();
        $('#ndlCheck').scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
    }

    /* ----- explanation style, simpler re-explanation, examples, questions ----- */
    function setMode(m, fromCheck) {
        const L = LS();
        if (L.mode === m && !fromCheck) return;
        L.mode = m; save();
        if (P.phase === 'idle') { refreshUi(); resetVisual(); return; }
        if (P.phase === 'done') { refreshUi(); return; }
        restartScene();   // explain the same part again in the new style
    }
    function simplify() {
        if (P.phase === 'idle') { LS().mode = 'simple'; save(); refreshUi(); startScene(); return; }
        const key = L_().id + ':' + P.si;
        if (modeNow() === 'simple') { showExample('Let me try a different everyday comparison. '); return; }
        P.simp[key] = true; setBubble('Got it. Let me say that like we are chatting over lunch.');
        setMode('simple', false);
    }
    function interlude(label, text, opts) {
        opts = opts || {};
        if (P.phase === 'lesson' || P.phase === 'check' || P.phase === 'idle') { P.ret = P.phase; P.beatNarr = P.phase === 'lesson' ? P.beatNarr : P.beatNarr; }
        if (P.phase !== 'interlude') P.phase = 'interlude';
        stopAll(); P.userPaused = false; clock.paused = true;
        $('#ndlInter').innerHTML = '<div class="panel interlude"><span class="lbl">' + esc(label) + '</span><p>' + esc(text) + '</p><div class="btn-row">' +
            (opts.more ? '<button class="btn btn-ghost btn-sm" type="button" data-ndl="example">➕ Another example</button>' : '') +
            '<button class="btn btn-primary btn-sm" type="button" data-ndl="backToLesson">' + (P.ret === 'check' ? '← Back to the question' : P.ret === 'idle' ? '✕ Close' : '▶ Back to the lesson') + '</button></div></div>';
        $('#ndlInter').scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
        if (opts.speak === false) { showCaption(text, label, 'ex'); P.narr = null; refreshUi(); return; }
        narrateOnly(text, label, 'ex', () => { });
        refreshUi();
    }
    function backToLesson() {
        stopAll(); $('#ndlInter').innerHTML = '';
        const ret = P.ret || 'lesson'; P.ret = null; P.userPaused = false; clock.paused = false;
        if (ret === 'lesson') { P.phase = 'lesson'; P.narr = P.beatNarr; if (P.narr) { showCaption(P.narr.text, P.narr.label, P.narr.cls); speak(P.narr.text, P.narr.onDone); } }
        else if (ret === 'check') { P.phase = 'check'; }
        else P.phase = 'idle';
        refreshUi();
    }
    async function showExample(prefix) {
        if (P.phase === 'done') return;
        const sc = S_(), key = L_().id + ':' + P.si, k = P.exIdx[key] || 0, mode = modeNow();
        if (k < sc.ex.length) {
            P.exIdx[key] = k + 1; setBubble(pick(['Here is another angle on it.', 'Let me show you this a different way.', 'Try this one on for size.']));
            interlude('Example ' + (k + 1) + ' of ' + sc.ex.length + (mode === 'simple' ? ' · simple' : ''), (prefix || '') + (mode === 'simple' ? sc.ex[k].s : sc.ex[k].a), { more: true });
            return;
        }
        if (ai.enabled) {
            interlude('Fresh example from the AI lecturer', 'Thinking of a new example for you…', { more: false, speak: false });
            const r = await aiCall({ kind: 'example', mode, lessonTitle: L_().title, sceneTitle: sc.title, question: '' });
            if (P.phase !== 'interlude') return;
            interlude('Fresh example from the AI lecturer', r.ok ? r.answer : (r.error || 'The AI lecturer could not answer just now.'), { more: true, speak: r.ok });
            return;
        }
        P.exIdx[key] = 1;
        interlude('Example 1 again', 'That was the last built-in example for this part, so here is the first one again. ' + (mode === 'simple' ? sc.ex[0].s : sc.ex[0].a), { more: true });
    }
    async function ask() {
        const inp = $('#ndlAsk'), q = inp.value.trim();
        if (q.length < 3) { toast('Type your question first', 'info'); inp.focus(); return; }
        if (!ai.enabled) {
            const m = localAnswer(q); inp.value = '';
            if (m) { interlude('Your tutor · from ' + m.l.title + ', part ' + (m.si + 1), pick(T.askOpen) + ' ' + (modeNow() === 'simple' ? m.b.s : m.b.a), { more: true }); setBubble('Found the bit of the course that answers that.'); }
            else interlude('Your tutor', 'Hmm, that one is outside what I can answer in this lecture hall without my live brain switched on. Try a keyword like DNS, subnet mask, handshake or ARP, or hit "I don\'t understand" and I will rework this part for you.', { more: true });
            return;
        }
        interlude('Your tutor', 'Good question, give me a second to think…', { speak: false });
        const sc = S_(), r = await aiCall({ kind: 'ask', mode: modeNow(), lessonTitle: L_().title, sceneTitle: sc.title, question: q });
        if (P.phase !== 'interlude') return;
        inp.value = '';
        interlude('Your tutor answers', r.ok ? r.answer : (r.error || 'The AI lecturer could not answer just now.'), { more: true, speak: r.ok });
    }
    async function aiCall(payload) {
        if (location.protocol === 'file:') return { ok: false, error: 'Live AI answers need the NetDetective server.' };
        try {
            const r = await fetch('/api/ai/ask', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'NetDetective' }, body: JSON.stringify(payload) });
            const j = await r.json().catch(() => ({}));
            return { ok: r.ok && j.ok, answer: j.answer, error: j.error };
        } catch (e) { return { ok: false, error: 'Could not reach the server.' }; }
    }

    function leaveToList() { stopAll(); cancelTweens(); P.li = -1; P.phase = 'list'; renderLessons(); window.scrollTo(0, 0); }
    function leaveLessons() { if (P.li >= 0 && P.phase !== 'list') { if (!P.userPaused && (P.phase === 'lesson' || P.phase === 'interlude')) { pause(); } stopAll(); P.li = -1; P.phase = 'list'; } }

    /* =========================================================
       6. EVENTS
       ========================================================= */
    document.addEventListener('click', e => {
        const t = e.target.closest('[data-ndl]'); if (!t || !host() || !host().contains(t)) return;
        const a = t.dataset.ndl;
        switch (a) {
            case 'open': openLesson(t.dataset.id); break;
            case 'back': leaveToList(); break;
            case 'start': startScene(); break;
            case 'toggle': togglePlay(); break;
            case 'replay': restartScene(); break;
            case 'prevScene': gotoScene(P.si - 1, true); break;
            case 'nextScene': gotoScene(P.si + 1, true); break;
            case 'beat': jumpBeat(+t.dataset.i); break;
            case 'chap': gotoScene(+t.dataset.i, true); break;
            case 'mode': setMode(t.dataset.m, false); break;
            case 'simplify': simplify(); break;
            case 'example': showExample(); break;
            case 'ask': ask(); break;
            case 'opt': answerCheck(+t.dataset.i); break;
            case 'continue': afterContinue(); break;
            case 'backToLesson': backToLesson(); break;
            case 'voice': P.voiceOn = !P.voiceOn; savePrefs(); if (!P.voiceOn) { cancelSpeech(); } refreshUi(); if (P.narr && !P.userPaused && P.phase !== 'check') { showCaption(P.narr.text, P.narr.label, P.narr.cls); speak(P.narr.text, P.narr.onDone); } break;
            case 'cc': P.cc = !P.cc; savePrefs(); refreshUi(); break;
        }
    });
    document.addEventListener('change', e => {
        if (e.target.id === 'ndlSpeed') { P.speed = +e.target.value || 1; savePrefs(); if (P.narr && !P.userPaused && (P.phase === 'lesson' || P.phase === 'interlude')) { showCaption(P.narr.text, P.narr.label, P.narr.cls); speak(P.narr.text, P.narr.onDone); } }
        if (e.target.id === 'ndlVoice') { P.voiceURI = e.target.value; savePrefs(); if (P.narr && !P.userPaused && (P.phase === 'lesson' || P.phase === 'interlude')) { showCaption(P.narr.text, P.narr.label, P.narr.cls); speak(P.narr.text, P.narr.onDone); } }
    });
    document.addEventListener('keydown', e => {
        if (!viewActive() || P.li < 0) return;
        if (e.target && e.target.id === 'ndlAsk' && e.key === 'Enter') { e.preventDefault(); ask(); return; }
        if (e.key === ' ' && /^(BODY|HTML)$/.test(e.target.tagName)) { e.preventDefault(); togglePlay(); }
    });
    window.addEventListener('hashchange', () => { if (location.hash.slice(1) !== 'lessons') leaveLessons(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && viewActive() && P.li >= 0 && (P.phase === 'lesson' || P.phase === 'interlude') && !P.userPaused) pause(); });
    window.addEventListener('pagehide', () => { cancelSpeech(); });

    /* handy hook for automated tests and demos */
    NDL.debug = { P, LS, LESSONS };
})();
