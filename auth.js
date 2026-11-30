/* =========================================================
   NetDetective Lab: accounts (login, registration, password reset, sync)
   This file only ADDS account features. It never edits script.js; it just
   keeps the existing localStorage progress in sync with the student's
   account on the server (see server.js).
   Passwords are never stored here: they are sent over the connection once,
   and the server stores only a salted scrypt hash.
   ========================================================= */
(function () {
    'use strict';

    const STORE_KEY = 'netdetective-lab-v1';          // the key script.js saves progress under
    const OWNER_KEY = 'nd-owner', TS_KEY = 'nd-sync-ts', DIRTY_KEY = 'nd-dirty';
    const GUEST_KEY = 'nd-guest', WELCOME_KEY = 'nd-welcome', RELOAD_KEY = 'nd-reloads';

    const q = (s, r) => (r || document).querySelector(s);
    const rawSet = Storage.prototype.setItem;
    const ls = {
        get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
        set(k, v) { try { rawSet.call(localStorage, k, v); } catch (e) { /* storage blocked */ } },
        del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
    };
    const ss = {
        get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
        set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* ignore */ } },
        del(k) { try { sessionStorage.removeItem(k); } catch (e) { /* ignore */ } }
    };
    const notify = (msg, kind) => { if (typeof toast === 'function') toast(msg, kind || 'info'); };

    let user = null;           // signed-in student, or null
    let gate = null;           // login overlay element
    let canClose = false;      // can the overlay be dismissed (guest browsing an open page)?
    let pushTimer = null, syncState = 'guest';

    /* ---------- tiny API helper ---------- */
    async function api(method, url, body) {
        const opt = { method, credentials: 'same-origin', headers: { 'X-Requested-With': 'NetDetective' } };
        if (body !== undefined) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); }
        let res;
        try { res = await fetch(url, opt); } catch (e) { return { ok: false, status: 0, network: true, error: 'Cannot reach the server. Check your connection and try again.' }; }
        let data = {};
        try { data = await res.json(); } catch (e) { /* not JSON */ }
        if (typeof data.ok !== 'boolean') data.ok = res.ok;
        data.status = res.status;
        return data;
    }

    /* =========================================================
       PROGRESS SYNC (existing localStorage <-> account)
       ========================================================= */
    Storage.prototype.setItem = function (k, v) {   // notice when script.js saves progress
        rawSet.call(this, k, v);
        if (k === STORE_KEY && this === window.localStorage) onLocalSave();
    };
    function onLocalSave() {
        if (!user) return;
        ls.set(DIRTY_KEY, '1');
        setSync('saving');
        schedulePush(1200);
    }
    function schedulePush(ms) { clearTimeout(pushTimer); pushTimer = setTimeout(() => push(false), ms); }

    async function push(keepalive) {
        if (!user) return false;
        const raw = ls.get(STORE_KEY);
        if (!raw) { ls.del(DIRTY_KEY); return true; }
        let progress;
        try { progress = JSON.parse(raw); } catch (e) { return false; }
        setSync('saving');
        try {
            const res = await fetch('/api/progress', {
                method: 'PUT', credentials: 'same-origin', keepalive: !!keepalive && raw.length < 50000,
                headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'NetDetective' },
                body: JSON.stringify({ progress })
            });
            const j = await res.json().catch(() => ({}));
            if (res.status === 401) { setSync('offline'); sessionExpired(); return false; }
            if (res.ok && j.ok) { ls.set(TS_KEY, String(j.updatedAt)); ls.del(DIRTY_KEY); setSync('saved'); return true; }
        } catch (e) { /* offline */ }
        setSync('offline');
        schedulePush(8000);
        return false;
    }
    function replaceLocal(progress, ts, uid) {
        ls.set(STORE_KEY, JSON.stringify(progress));     // bypasses the save hook on purpose
        ls.set(OWNER_KEY, uid); ls.set(TS_KEY, String(ts || 0)); ls.del(DIRTY_KEY);
    }
    window.addEventListener('pagehide', () => { if (user && ls.get(DIRTY_KEY) === '1') push(true); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && user && ls.get(DIRTY_KEY) === '1') push(true); });

    function sessionExpired() {
        user = null;
        openGate('login', { notice: 'Your session expired. Please log in again; your progress is safe.', err: true });
    }

    /* =========================================================
       READY / GATE
       ========================================================= */
    function ready() { document.body.classList.add('nd-ready'); }

    const EYE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
    const EYE_OFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.9 17.9A10.4 10.4 0 0 1 12 19C5.6 19 2 12 2 12a18 18 0 0 1 4.1-5M9.9 5.2A9.7 9.7 0 0 1 12 5c6.4 0 10 7 10 7a18 18 0 0 1-2.2 3.2M1 1l22 22"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';

    function ensureGate() {
        if (gate) return;
        gate = document.createElement('div');
        gate.id = 'authGate'; gate.className = 'auth-gate'; gate.hidden = true;
        gate.setAttribute('role', 'dialog'); gate.setAttribute('aria-modal', 'true'); gate.setAttribute('aria-label', 'NetDetective Lab account');
        gate.innerHTML = '<canvas id="authCanvas" aria-hidden="true"></canvas><div class="auth-card"><div class="auth-brand"><span class="brand-icon">🔐</span><span>NET<span class="accent">DETECTIVE</span><small>LEARNING LAB</small></span></div><div id="authBody"></div></div>';
        document.body.appendChild(gate);
        gate.addEventListener('click', onGateClick);
        gate.addEventListener('input', onGateInput);
        gate.addEventListener('focusout', onGateBlur);
        gate.addEventListener('submit', onGateSubmit);
        startCanvas();
    }
    function openGate(view, opts) {
        ensureGate();
        opts = opts || {};
        canClose = !!opts.closable;
        gate.hidden = false;
        ready();
        VIEWS[view](opts);
        const first = gate.querySelector('input'); if (first) setTimeout(() => first.focus({ preventScroll: true }), 50);
    }
    function closeGate() { if (gate) gate.hidden = true; }
    const body = () => q('#authBody', gate);

    /* ---------- templates (static strings only; user text is set with textContent) ---------- */
    function tabs(active) {
        return '<div class="auth-tabs" role="tablist"><button type="button" role="tab" data-view="login" aria-selected="' + (active === 'login') + '">Log in</button>' +
            '<button type="button" role="tab" data-view="register" aria-selected="' + (active === 'register') + '">Create account</button></div>';
    }
    function field(id, label, type, ac, ph, opts) {
        opts = opts || {};
        const isPw = type === 'password';
        return '<div class="fld"><label for="' + id + '">' + label + '</label><div class="' + (isPw ? 'pw-wrap' : '') + '">' +
            '<input id="' + id + '" name="' + id + '" type="' + type + '" autocomplete="' + ac + '" placeholder="' + ph + '" maxlength="' + (opts.max || 128) + '" ' +
            (type === 'email' ? 'inputmode="email" autocapitalize="off" spellcheck="false" ' : '') + 'aria-describedby="' + id + '-err">' +
            (isPw ? '<button type="button" class="eye" data-eye="' + id + '" aria-label="Show password" aria-pressed="false">' + EYE + '</button>' : '') +
            '</div><p class="field-err" id="' + id + '-err" role="alert"></p>' + (opts.extra || '') + '</div>';
    }
    const msgBox = '<div class="form-msg" id="formMsg" role="alert"></div>';
    const submitBtn = label => '<button class="btn btn-primary auth-submit" type="submit" data-label="' + label + '">' + label + '</button>';
    const guestFoot = () => '<div class="auth-foot"><button type="button" data-act="guest">' + (canClose ? '← Back to the app' : 'Continue as guest') + '</button>' +
        '<p>' + (canClose ? 'You are browsing as a guest. Progress is saved on this device only.' : 'Guest progress stays on this device only and is not backed up to an account.') + '</p></div>';

    function setMsg(text, kind) {
        const m = q('#formMsg', gate); if (!m) return;
        m.textContent = text || '';
        m.className = 'form-msg' + (text ? ' show ' + (kind || 'err') : '');
    }

    const VIEWS = {
        login(o) {
            body().innerHTML = '<h1>Welcome back, detective</h1><p class="sub-line">Log in to continue your cases and lessons exactly where you stopped.</p>' + tabs('login') +
                '<form id="fLogin" novalidate>' + msgBox + field('email', 'Email address', 'email', 'username', 'name@example.com', { max: 254 }) +
                field('password', 'Password', 'password', 'current-password', 'Your password') +
                '<div class="auth-links"><button type="button" data-view="forgot">Forgot password?</button></div>' + submitBtn('Log in') + '</form>' + guestFoot();
            if (o.notice) setMsg(o.notice, o.err ? 'err' : 'good');
            if (o.email) q('#email', gate).value = o.email;
        },
        register(o) {
            body().innerHTML = '<h1>Create your account</h1><p class="sub-line">Save your XP, badges, quiz results and lesson progress, and pick up on any device.</p>' + tabs('register') +
                '<form id="fRegister" novalidate>' + msgBox + field('name', 'Full name', 'text', 'name', 'Thandi Mokoena', { max: 60 }) +
                field('email', 'Email address', 'email', 'username', 'name@example.com', { max: 254 }) +
                field('password', 'Password', 'password', 'new-password', 'At least 8 characters', {
                    extra: '<div class="meter" id="meter" data-level="0" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="meter-label" id="meterLabel">Choose a strong password</div>' +
                        '<ul class="rules" id="rules"><li data-r="len">8+ characters</li><li data-r="let">a letter</li><li data-r="num">a number</li></ul>'
                }) +
                field('confirm', 'Confirm password', 'password', 'new-password', 'Type it again') + submitBtn('Create account') + '</form>' + guestFoot();
            if (o.email) q('#email', gate).value = o.email;
        },
        forgot(o) {
            body().innerHTML = '<h1>Reset your password</h1><p class="sub-line">Enter the email you registered with. We will send a secure link that works for 30 minutes.</p>' +
                '<form id="fForgot" novalidate>' + msgBox + field('email', 'Email address', 'email', 'username', 'name@example.com', { max: 254 }) + submitBtn('Send reset link') + '</form>' +
                '<div class="auth-foot"><button type="button" data-view="login">← Back to log in</button></div>';
            if (o.email) q('#email', gate).value = o.email;
        },
        reset(o) {
            body().innerHTML = '<h1>Choose a new password</h1><p class="sub-line">Pick a password you have not used before. You will be signed out everywhere after changing it.</p>' +
                '<form id="fReset" novalidate data-token-set="1">' + msgBox +
                field('password', 'New password', 'password', 'new-password', 'At least 8 characters', {
                    extra: '<div class="meter" id="meter" data-level="0" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="meter-label" id="meterLabel">Choose a strong password</div>' +
                        '<ul class="rules" id="rules"><li data-r="len">8+ characters</li><li data-r="let">a letter</li><li data-r="num">a number</li></ul>'
                }) + field('confirm', 'Confirm new password', 'password', 'new-password', 'Type it again') + submitBtn('Update password') + '</form>' +
                '<div class="auth-foot"><button type="button" data-view="login">← Back to log in</button></div>';
            resetToken = o.token || resetToken;
        },
        offline() {
            body().innerHTML = '<h1>Can\'t reach the server</h1><p class="sub-line">Accounts need the NetDetective server to be running. Your lessons and games still work as a guest.</p>' +
                '<div class="auth-note">Start it with <code>node server.js</code> and open <code>http://localhost:3000</code>.</div>' +
                '<div class="btn-row" style="margin-top:16px"><button class="btn btn-primary" type="button" data-act="retry">Try again</button><button class="btn btn-ghost" type="button" data-act="guest">Continue as guest</button></div>';
        }
    };
    let resetToken = '';

    /* ---------- client-side validation (the server checks everything again) ---------- */
    const COMMON = ['password', 'password1', 'password123', '12345678', '123456789', '1234567890', 'qwertyuiop', 'qwerty123', 'iloveyou1', 'letmein123', 'welcome123', 'admin1234', 'abc12345', 'netdetective', 'netdetective1', 'student123', 'p@ssw0rd', 'passw0rd'];
    function vName(v) {
        const n = v.trim().replace(/\s+/g, ' ');
        if (n.length < 2) return 'Your name must be at least 2 characters.';
        if (n.length > 60) return 'Your name must be 60 characters or fewer.';
        if (!/^[\p{L}\p{M}][\p{L}\p{M} .'’-]*$/u.test(n)) return 'Use letters only in your name (spaces, hyphens and apostrophes are fine).';
        return '';
    }
    function vEmail(v) {
        const e = v.trim();
        if (!e) return 'Please enter your email address.';
        if (e.length > 254 || !/^[^\s@]{1,64}@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/.test(e)) return 'Enter a valid email address, like name@example.com.';
        return '';
    }
    function vPassword(pw, email) {
        if (!pw) return 'Please enter a password.';
        if (pw.length < 8) return 'Use at least 8 characters.';
        if (pw.length > 128) return 'Use 128 characters or fewer.';
        if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return 'Include at least one letter and one number.';
        if (COMMON.indexOf(pw.toLowerCase()) >= 0) return 'That password is too common. Choose something harder to guess.';
        const local = String(email || '').split('@')[0].toLowerCase();
        if (local.length >= 4 && pw.toLowerCase().indexOf(local) >= 0) return 'Your password should not contain your email name.';
        return '';
    }
    function strength(pw) {
        if (!pw) return 0;
        let s = 0;
        const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter(r => r.test(pw)).length;
        if (pw.length >= 8) s++;
        if (pw.length >= 12) s++;
        if (classes >= 3) s++;
        if (classes >= 4 && pw.length >= 10) s++;
        if (COMMON.indexOf(pw.toLowerCase()) >= 0 || pw.length < 8 || classes < 2) s = Math.min(s, 1);
        return Math.max(1, Math.min(4, s));
    }
    function fieldErr(id, text) {
        const input = q('#' + id, gate), err = q('#' + id + '-err', gate);
        if (!input || !err) return;
        err.textContent = text || '';
        input.classList.toggle('invalid', !!text);
        if (text) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    }
    const val = id => { const i = q('#' + id, gate); return i ? i.value : ''; };

    function onGateInput(e) {
        const t = e.target;
        if (t.classList.contains('invalid')) fieldErr(t.id, '');
        setMsg('');
        if (t.id === 'password' && q('#meter', gate)) {
            const pw = t.value, lv = strength(pw);
            q('#meter', gate).dataset.level = String(lv);
            q('#meterLabel', gate).textContent = pw ? ['', 'Weak', 'Fair', 'Good', 'Strong'][lv] : 'Choose a strong password';
            const ok = { len: pw.length >= 8, let: /[A-Za-z]/.test(pw), num: /\d/.test(pw) };
            gate.querySelectorAll('#rules li').forEach(li => li.classList.toggle('ok', !!ok[li.dataset.r]));
            if (val('confirm')) fieldErr('confirm', val('confirm') === pw ? '' : 'The two passwords do not match.');
        }
        if (t.id === 'confirm' && t.value) fieldErr('confirm', t.value === val('password') ? '' : 'The two passwords do not match.');
    }
    function onGateBlur(e) {
        const t = e.target; if (!t || !t.id || !t.value) return;
        const reg = !!q('#fRegister', gate);
        if (t.id === 'name') fieldErr('name', vName(t.value));
        else if (t.id === 'email') fieldErr('email', vEmail(t.value));
        else if (t.id === 'password' && (reg || q('#fReset', gate))) fieldErr('password', vPassword(t.value, val('email')));
    }

    function onGateClick(e) {
        const eye = e.target.closest('[data-eye]');
        if (eye) {
            const input = q('#' + eye.dataset.eye, gate), show = input.type === 'password';
            input.type = show ? 'text' : 'password';
            eye.innerHTML = show ? EYE_OFF : EYE;
            eye.setAttribute('aria-pressed', String(show));
            eye.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
            input.focus();
            return;
        }
        const v = e.target.closest('[data-view]');
        if (v) { openGate(v.dataset.view, { closable: canClose, email: val('email').trim() }); return; }
        const a = e.target.closest('[data-act]');
        if (a) {
            if (a.dataset.act === 'guest') goGuest();
            if (a.dataset.act === 'retry') boot();
        }
    }

    function busy(form, on) {
        const b = form.querySelector('.auth-submit');
        b.disabled = on;
        b.innerHTML = on ? '<span class="spin" aria-hidden="true"></span> Please wait…' : b.dataset.label;
    }
    function showServerError(r) {
        const known = r.field && q('#' + r.field, gate);
        if (known) { fieldErr(r.field, r.error); known.focus(); } else setMsg(r.error || 'Something went wrong. Please try again.', 'err');
    }

    async function onGateSubmit(e) {
        e.preventDefault();
        const form = e.target;
        setMsg('');
        if (form.id === 'fLogin') {
            const email = val('email').trim(), pw = val('password');
            const ee = vEmail(email); if (ee) { fieldErr('email', ee); q('#email', gate).focus(); return; }
            if (!pw) { fieldErr('password', 'Please enter your password.'); q('#password', gate).focus(); return; }
            busy(form, true);
            const r = await api('POST', '/api/login', { email, password: pw });
            busy(form, false);
            if (!r.ok) return showServerError(r);
            await onAuthenticated(r.user, 'login');
        } else if (form.id === 'fRegister') {
            const name = val('name'), email = val('email').trim(), pw = val('password'), cf = val('confirm');
            const errs = { name: vName(name), email: vEmail(email), password: vPassword(pw, email), confirm: pw !== cf ? 'The two passwords do not match.' : '' };
            let first = '';
            ['name', 'email', 'password', 'confirm'].forEach(k => { fieldErr(k, errs[k]); if (errs[k] && !first) first = k; });
            if (first) { q('#' + first, gate).focus(); return; }
            busy(form, true);
            const r = await api('POST', '/api/register', { name, email, password: pw, confirm: cf });
            busy(form, false);
            if (!r.ok) return showServerError(r);
            await onAuthenticated(r.user, 'register');
        } else if (form.id === 'fForgot') {
            const email = val('email').trim(), ee = vEmail(email);
            if (ee) { fieldErr('email', ee); q('#email', gate).focus(); return; }
            busy(form, true);
            const r = await api('POST', '/api/forgot', { email });
            busy(form, false);
            if (!r.ok) return showServerError(r);
            setMsg(r.message, 'good');
            if (r.devLink) {
                const n = document.createElement('div'); n.className = 'auth-note';
                n.appendChild(document.createTextNode('Local test mode: '));
                const a = document.createElement('a'); a.href = r.devLink; a.textContent = 'open the reset link'; n.appendChild(a);
                form.appendChild(n);
            } else if (!form.querySelector('.auth-note')) {
                const n = document.createElement('div'); n.className = 'auth-note';
                n.textContent = 'Check your inbox and spam folder. Running the server yourself without an email service? The link is printed in the server window.';
                form.appendChild(n);
            }
        } else if (form.id === 'fReset') {
            const pw = val('password'), cf = val('confirm');
            const errs = { password: vPassword(pw, ''), confirm: pw !== cf ? 'The two passwords do not match.' : '' };
            fieldErr('password', errs.password); fieldErr('confirm', errs.confirm);
            if (errs.password) { q('#password', gate).focus(); return; }
            if (errs.confirm) { q('#confirm', gate).focus(); return; }
            busy(form, true);
            const r = await api('POST', '/api/reset', { token: resetToken, password: pw, confirm: cf });
            busy(form, false);
            if (!r.ok) return showServerError(r);
            resetToken = '';
            openGate('login', { notice: r.message || 'Password updated. You can log in now.' });
        }
    }

    /* =========================================================
       SIGNED IN
       ========================================================= */
    async function onAuthenticated(u, kind) {
        user = u;
        ss.del(GUEST_KEY);
        const srv = await api('GET', '/api/progress');
        if (!srv.ok && srv.status === 401) { user = null; openGate('login', { notice: 'Please log in again.', err: true }); return; }
        let reload = false;
        if (srv.ok) {
            const owner = ls.get(OWNER_KEY), localRaw = ls.get(STORE_KEY), dirty = ls.get(DIRTY_KEY) === '1';
            if (owner === u.id) {
                if (dirty) await push();
                else if (srv.progress && srv.updatedAt > (parseInt(ls.get(TS_KEY), 10) || 0)) { replaceLocal(srv.progress, srv.updatedAt, u.id); reload = true; }
            } else if (srv.progress) {                       // this account already has saved progress: it wins
                replaceLocal(srv.progress, srv.updatedAt, u.id); reload = true;
            } else if (owner === null && localRaw) {         // brand-new account: keep what the guest already earned
                ls.set(OWNER_KEY, u.id); ls.set(DIRTY_KEY, '1'); await push();
            } else {                                         // new account on a device that held someone else's data
                ls.del(STORE_KEY); ls.set(OWNER_KEY, u.id); ls.del(TS_KEY); ls.del(DIRTY_KEY); reload = !!localRaw;
            }
        } else setSync('offline');
        if (kind !== 'silent') ss.set(WELCOME_KEY, kind + ':' + u.name);   // greet only after a real login/registration
        const tries = parseInt(ss.get(RELOAD_KEY), 10) || 0;
        if (reload && tries < 3) { ss.set(RELOAD_KEY, String(tries + 1)); location.reload(); return; }
        ss.del(RELOAD_KEY);
        finishSignIn();
    }
    function finishSignIn() {
        closeGate(); ready(); mountAccount();
        if (syncState !== 'offline') setSync(ls.get(DIRTY_KEY) === '1' ? 'saving' : 'saved');
        const w = ss.get(WELCOME_KEY);
        if (w) {
            ss.del(WELCOME_KEY);
            const i = w.indexOf(':'), kind = w.slice(0, i), name = w.slice(i + 1).split(' ')[0];
            notify(kind === 'register' ? 'Welcome, ' + name + '! Your progress is now saved to your account.' : 'Welcome back, ' + name + '!', 'mission');
        }
        if (typeof show === 'function') show((location.hash || '#dashboard').slice(1));
    }

    async function logout() {
        closePop();
        if (user) {
            if (ls.get(DIRTY_KEY) === '1') await push(false);
            await api('POST', '/api/logout', {});
        }
        user = null;
        [STORE_KEY, OWNER_KEY, TS_KEY, DIRTY_KEY].forEach(k => ls.del(k));
        ss.del(GUEST_KEY);
        location.href = location.pathname;
    }

    function goGuest() {
        ss.set(GUEST_KEY, '1');
        user = null;
        closeGate(); ready(); mountAccount();
    }

    /* ---------- account button + menu ---------- */
    let pop = null, acctBtn = null;
    const initials = n => n.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
    function mountAccount() {
        const prof = q('.profile'); if (!prof) return;
        if (acctBtn) acctBtn.remove();
        if (pop) pop.remove();
        acctBtn = document.createElement('button');
        acctBtn.type = 'button'; acctBtn.className = 'acct-btn'; acctBtn.id = 'acctBtn';
        acctBtn.setAttribute('aria-haspopup', 'true'); acctBtn.setAttribute('aria-expanded', 'false');
        acctBtn.setAttribute('aria-label', user ? 'Account menu for ' + user.name : 'Account menu (guest)');
        acctBtn.textContent = user ? initials(user.name) : '👤';
        prof.appendChild(acctBtn);

        pop = document.createElement('div');
        pop.className = 'acct-pop'; pop.id = 'acctPop'; pop.hidden = true; pop.setAttribute('role', 'menu');
        const nm = document.createElement('div'); nm.className = 'acct-name'; nm.textContent = user ? user.name : 'Guest mode';
        const ml = document.createElement('div'); ml.className = 'acct-mail'; ml.textContent = user ? user.email : 'Progress stays on this device only.';
        const sy = document.createElement('div'); sy.className = 'acct-sync'; sy.id = 'acctSync';
        sy.innerHTML = '<span class="dot"></span><span id="acctSyncText"></span>';
        const act = document.createElement('button'); act.type = 'button'; act.className = 'btn btn-ghost btn-sm';
        act.textContent = user ? 'Log out' : 'Log in or create account';
        act.addEventListener('click', () => { if (user) logout(); else { closePop(); openGate('login', { closable: true }); } });
        pop.append(nm, ml, sy, act);
        document.body.appendChild(pop);
        acctBtn.addEventListener('click', e => { e.stopPropagation(); pop.hidden ? openPop() : closePop(); });
        setSync(user ? syncState : 'guest');
    }
    function openPop() {
        const r = acctBtn.getBoundingClientRect();
        pop.hidden = false;
        pop.style.top = (r.bottom + 8) + 'px';
        pop.style.left = Math.max(12, Math.min(window.innerWidth - pop.offsetWidth - 12, r.right - pop.offsetWidth)) + 'px';
        acctBtn.setAttribute('aria-expanded', 'true');
    }
    function closePop() { if (pop) pop.hidden = true; if (acctBtn) acctBtn.setAttribute('aria-expanded', 'false'); }
    document.addEventListener('click', e => { if (pop && !pop.hidden && !pop.contains(e.target)) closePop(); });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') { if (pop && !pop.hidden) { closePop(); if (acctBtn) acctBtn.focus(); } else if (gate && !gate.hidden && canClose) closeGate(); }
    });
    window.addEventListener('resize', closePop);

    function setSync(s) {
        syncState = s;
        const box = q('#acctSync'), txt = q('#acctSyncText');
        if (!box || !txt) return;
        box.classList.toggle('bad', s === 'offline');
        txt.textContent = { saved: 'Progress saved to your account', saving: 'Saving your progress…', offline: 'Offline: will retry automatically', guest: 'Not backed up: log in to save to an account' }[s] || '';
    }

    /* ---------- animated network backdrop (CSS-only fallback when motion is reduced) ---------- */
    function startCanvas() {
        const c = q('#authCanvas', gate); if (!c || !c.getContext) return;
        const ctx = c.getContext('2d'); if (!ctx) return;
        let w = 0, h = 0, nodes = [], pulses = [];
        const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        function size() {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            w = window.innerWidth; h = window.innerHeight; c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            const n = w < 600 ? 20 : 40; nodes = [];
            for (let i = 0; i < n; i++) nodes.push({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - .5) * .28, vy: (Math.random() - .5) * .28, r: 1.6 + Math.random() * 2, c: Math.random() < .5 ? '34,211,238' : '139,92,246' });
            draw(0);
        }
        function draw(step) {
            ctx.clearRect(0, 0, w, h);
            nodes.forEach(n => { n.x += n.vx * step; n.y += n.vy * step; if (n.x < 0 || n.x > w) n.vx *= -1; if (n.y < 0 || n.y > h) n.vy *= -1; });
            for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
                const a = nodes[i], b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
                if (d < 160) { ctx.strokeStyle = 'rgba(120,160,230,' + (0.2 * (1 - d / 160)) + ')'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
            }
            if (step && Math.random() < 0.05) {
                const i = Math.floor(Math.random() * nodes.length), near = [];
                nodes.forEach((n, k) => { if (k !== i && Math.hypot(n.x - nodes[i].x, n.y - nodes[i].y) < 160) near.push(k); });
                if (near.length) pulses.push({ a: i, b: near[Math.floor(Math.random() * near.length)], t: 0 });
            }
            pulses = pulses.filter(p => p.t < 1);
            pulses.forEach(p => {
                p.t += 0.02 * step; const a = nodes[p.a], b = nodes[p.b];
                ctx.fillStyle = '#22d3ee'; ctx.shadowColor = '#22d3ee'; ctx.shadowBlur = 12;
                ctx.beginPath(); ctx.arc(a.x + (b.x - a.x) * p.t, a.y + (b.y - a.y) * p.t, 3, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
            });
            nodes.forEach(n => { ctx.fillStyle = 'rgba(' + n.c + ',.85)'; ctx.shadowColor = 'rgb(' + n.c + ')'; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, 7); ctx.fill(); ctx.shadowBlur = 0; });
        }
        function loop() { if (!gate.hidden && !document.hidden) draw(1); requestAnimationFrame(loop); }
        size();
        window.addEventListener('resize', () => { clearTimeout(size.t); size.t = setTimeout(size, 150); });
        if (!reduce) requestAnimationFrame(loop);
    }

    /* =========================================================
       START-UP
       ========================================================= */
    async function boot() {
        try {
            if (location.protocol === 'file:') { ready(); mountAccount(); setSync('guest'); return; }   // opened as a plain file: no server, no accounts
            const params = new URLSearchParams(location.search), token = params.get('reset');
            if (token) {
                history.replaceState(null, '', location.pathname + location.hash);   // keep the token out of the address bar
                openGate('reset', { token });
                return;
            }
            const me = await api('GET', '/api/me');
            if (me.ok && me.user) { const w = ss.get(WELCOME_KEY); await onAuthenticated(me.user, w ? w.split(':')[0] : 'silent'); return; }
            if (me.network) { if (ss.get(GUEST_KEY)) { ready(); mountAccount(); } else openGate('offline', {}); return; }
            if (ss.get(GUEST_KEY)) { ready(); mountAccount(); return; }
            openGate('login', {});
        } catch (err) {
            console.error('Account start-up problem:', err);
            ready();
        }
    }
    window.NDAuth = { logout, get user() { return user; } };
    boot();
})();
