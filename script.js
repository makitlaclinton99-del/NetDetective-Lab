// ========================================================
// NETDETECTIVE LAB
// Student Code | Clinton T. Makitla
// One app, plain HTML + CSS + JavaScript, progress saved in localStorage
// ========================================================
'use strict';

/* =========================================================
   1. SMALL HELPERS
   ========================================================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const reduceMotion = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

/* IPv4 maths used by the Subnetting Arena and the Network Lab */
const ip2n = ip => ip.split('.').reduce((a, o) => a * 256 + (+o), 0);
const n2ip = n => [24, 16, 8, 0].map(s => (n >>> s) & 255).join('.');
const maskN = p => (p === 0 ? 0 : (0xFFFFFFFF << (32 - p)) >>> 0);
const validIp = s => /^(\d{1,3}\.){3}\d{1,3}$/.test(s) && s.split('.').every(o => +o <= 255);
const netOf = (ip, p) => ((ip2n(ip) & maskN(p)) >>> 0);
function calc(ip, p) {
    const m = maskN(p), n = (ip2n(ip) & m) >>> 0, bc = (n | (~m >>> 0)) >>> 0;
    return { mask: n2ip(m), net: n2ip(n), bc: n2ip(bc), first: n2ip(n + 1), last: n2ip(bc - 1), hosts: p >= 31 ? 0 : Math.pow(2, 32 - p) - 2, size: Math.pow(2, 32 - p) };
}

/* =========================================================
   2. SAVED PROGRESS (localStorage)
   ========================================================= */
const STORE_KEY = 'netdetective-lab-v1';
const LEVEL_XP = 300;
const defaultState = () => ({
    xp: 0, solved: [], badges: [], examBest: 0, examsTaken: 0,
    topics: {}, subnet: { correct: 0, total: 0, streak: 0, best: 0 }, protocols: [],
    lab: { pings: 0, crossPing: false, fixed: false, topology: null },
    missions: { date: '', progress: {}, done: [] }
});
function loadState() {
    try {
        const raw = localStorage.getItem(STORE_KEY);
        if (raw) {
            const d = defaultState(), s = JSON.parse(raw);
            return Object.assign(d, s, { subnet: Object.assign(d.subnet, s.subnet), lab: Object.assign(d.lab, s.lab), missions: Object.assign(d.missions, s.missions) });
        }
    } catch (e) { /* storage blocked or corrupted: start fresh */ }
    return defaultState();
}
let state = loadState();
function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ } }

const level = () => Math.floor(state.xp / LEVEL_XP) + 1;
const RANKS = ['Junior Analyst', 'Junior Analyst', 'Analyst', 'Analyst', 'Senior Analyst', 'Senior Analyst', 'Lead Investigator'];
const rank = () => RANKS[Math.min(level() - 1, RANKS.length - 1)];

function toast(msg, kind = 'info') {
    const box = $('#toasts'); if (!box) return;
    const el = document.createElement('div');
    el.className = 'toast ' + kind; el.textContent = msg; box.appendChild(el);
    while (box.children.length > 3) box.firstChild.remove(); // keep the stack short
    requestAnimationFrame(() => el.classList.add('in'));
    setTimeout(() => { el.classList.remove('in'); setTimeout(() => el.remove(), 320); }, 3200);
}
function addXp(n, reason) {
    if (n <= 0) return;
    const before = level();
    state.xp += n;
    toast('+' + n + ' XP' + (reason ? ' · ' + reason : ''), 'xp');
    if (level() > before) toast('Level up! Level ' + level() + ' · ' + rank(), 'level');
    checkBadges(); save(); refreshChrome();
}
function recordTopic(topic, ok) {
    const t = state.topics[topic] || (state.topics[topic] = { right: 0, wrong: 0 });
    if (ok) t.right++; else t.wrong++;
}

/* ---------- achievements ---------- */
const BADGES = [
    { id: 'first-case', icon: '🔎', name: 'First Clue', desc: 'Solve your first case file', test: s => s.solved.length >= 1 },
    { id: 'case-cracker', icon: '🗂️', name: 'Case Cracker', desc: 'Solve 5 case files', test: s => s.solved.length >= 5 },
    { id: 'master', icon: '🕵️', name: 'Master Detective', desc: 'Solve every case file', test: s => s.solved.length >= CASES.length },
    { id: 'first-ping', icon: '📶', name: 'Packet Pioneer', desc: 'Send a successful ping in the Network Lab', test: s => s.lab.pings >= 1 },
    { id: 'router-rider', icon: '🛣️', name: 'Router Rider', desc: 'Ping across two subnets through a router', test: s => s.lab.crossPing },
    { id: 'net-fixer', icon: '🛠️', name: 'Network Fixer', desc: 'Repair the broken network in the Lab', test: s => s.lab.fixed },
    { id: 'subnet-rookie', icon: '🧮', name: 'Subnet Rookie', desc: 'Answer 5 subnetting puzzles correctly', test: s => s.subnet.correct >= 5 },
    { id: 'subnet-master', icon: '🧠', name: 'Subnet Master', desc: 'Get 8 subnetting answers right in a row', test: s => s.subnet.best >= 8 },
    { id: 'protocol-pro', icon: '📡', name: 'Protocol Pro', desc: 'Complete all four protocol simulations', test: s => s.protocols.length >= 4 },
    { id: 'exam-ace', icon: '🎓', name: 'Exam Ace', desc: 'Score 80% or more in an exam', test: s => s.examBest >= 80 },
    { id: 'perfect', icon: '💎', name: 'Flawless', desc: 'Score 100% in an exam', test: s => s.examBest >= 100 },
    { id: 'xp-hunter', icon: '⚡', name: 'XP Hunter', desc: 'Earn 1,000 XP', test: s => s.xp >= 1000 }
];
function checkBadges() {
    BADGES.forEach(b => {
        if (!state.badges.includes(b.id) && b.test(state)) {
            state.badges.push(b.id);
            toast('Badge unlocked: ' + b.icon + ' ' + b.name, 'badge');
        }
    });
}

/* ---------- daily missions ---------- */
const MISSION_POOL = [
    { id: 'case', text: 'Solve 1 case file', goal: 1, xp: 40, view: 'cases' },
    { id: 'subnet', text: 'Answer 3 subnetting puzzles correctly', goal: 3, xp: 40, view: 'subnet' },
    { id: 'ping', text: 'Run 3 pings in the Network Lab', goal: 3, xp: 30, view: 'lab' },
    { id: 'protocol', text: 'Complete a protocol simulation', goal: 1, xp: 30, view: 'protocols' },
    { id: 'exam', text: 'Answer 5 exam questions correctly', goal: 5, xp: 50, view: 'exam' }
];
function todaysMissions() {
    const d = new Date(), key = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    if (state.missions.date !== key) { state.missions = { date: key, progress: {}, done: [] }; save(); }
    const day = Math.floor(d.getTime() / 86400000);
    return [0, 1, 2].map(i => MISSION_POOL[(day + i) % MISSION_POOL.length]);
}
function bump(id, n = 1) {
    const m = todaysMissions().find(x => x.id === id);
    if (!m || state.missions.done.includes(id)) return;
    state.missions.progress[id] = Math.min(m.goal, (state.missions.progress[id] || 0) + n);
    if (state.missions.progress[id] >= m.goal) {
        state.missions.done.push(id);
        toast('Mission complete: ' + m.text, 'mission');
        addXp(m.xp, 'daily mission');
    } else save();
}

/* =========================================================
   3. NAVIGATION (hash router)
   ========================================================= */
const VIEWS = {
    dashboard: { eyebrow: 'STUDENT WORKSPACE / NETWORKING', title: 'Investigation Center', render: renderDashboard },
    cases: { eyebrow: 'INVESTIGATION MODE / CASE FILES', title: 'Investigation Mode', render: renderCases },
    lab: { eyebrow: 'SANDBOX / SIMULATOR', title: 'Network Lab', render: renderLab },
    subnet: { eyebrow: 'IP ADDRESSING TRAINING', title: 'Subnetting Arena', render: renderSubnet },
    protocols: { eyebrow: 'KNOW YOUR NETWORK', title: 'Protocol Lab', render: renderProtocols },
    exam: { eyebrow: 'TEST YOUR KNOWLEDGE', title: 'Exam Challenge', render: renderExam },
    badges: { eyebrow: 'PROFILE / ACHIEVEMENTS', title: 'Achievements', render: renderBadges }
};
let current = 'dashboard';
let pendingCase = null;

function show(name) {
    if (!VIEWS[name]) name = 'dashboard';
    if (current === 'exam' && name !== 'exam') stopExamTimer();
    if (current === 'protocols' && name !== 'protocols') stopAutoplay();
    current = name;
    $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + name));
    $$('#mainNav a').forEach(a => a.classList.toggle('active', a.dataset.view === name));
    $('#topEyebrow').textContent = VIEWS[name].eyebrow;
    $('#topTitle').textContent = VIEWS[name].title;
    document.title = VIEWS[name].title + ' | NetDetective Lab';
    VIEWS[name].render();
    if (name === 'dashboard' && startHeroCanvas.resize) startHeroCanvas.resize(); // canvas can only be sized once visible
    window.scrollTo(0, 0);
}
function go(name) {
    if (location.hash.slice(1) === name) show(name); else location.hash = name;
}
function refreshChrome() {
    const into = state.xp % LEVEL_XP;
    $('#rankName').textContent = rank();
    $('#levelNum').textContent = 'LVL ' + level();
    $('#xpFill').style.width = (into / LEVEL_XP * 100) + '%';
    $('#xpText').textContent = into + ' / ' + LEVEL_XP + ' XP · total ' + state.xp;
}

/* =========================================================
   4. DASHBOARD
   ========================================================= */
function isUnlocked(c) { return state.solved.length >= c.unlock; }
function nextCase() { return CASES.find(c => isUnlocked(c) && !state.solved.includes(c.id)); }

function overallProgress() {
    const parts = [
        { label: 'Case files', pct: state.solved.length / CASES.length, w: .35 },
        { label: 'Subnetting', pct: Math.min(state.subnet.correct, 20) / 20, w: .2 },
        { label: 'Protocols', pct: state.protocols.length / 4, w: .2 },
        { label: 'Exam best', pct: state.examBest / 100, w: .15 },
        { label: 'Network Lab', pct: Math.min(state.lab.pings, 5) / 5, w: .1 }
    ];
    const total = Math.round(parts.reduce((a, p) => a + p.pct * p.w, 0) * 100);
    return { parts, total };
}

function renderDashboard() {
    refreshChrome();
    const nc = nextCase();
    $('#welcomeText').textContent = 'Welcome back, ' + rank() + '. Solve simulated network mysteries, master subnetting and learn why things work, one challenge at a time.';
    const rb = $('#resumeBtn');
    rb.textContent = nc ? 'Resume: ' + nc.title : 'Take the Exam Challenge';
    rb.onclick = () => { if (nc) { pendingCase = nc.id; go('cases'); } else go('exam'); };

    const toNext = LEVEL_XP - (state.xp % LEVEL_XP);
    $('#kpiGrid').innerHTML = [
        { cls: 'cyan', label: 'EXPERIENCE POINTS', ico: '⚡', val: state.xp + ' <small>XP</small>', sub: '▲ ' + toNext + ' XP to level ' + (level() + 1) },
        { cls: '', label: 'CASES SOLVED', ico: '🔎', val: state.solved.length + ' <small>/ ' + CASES.length + '</small>', sub: CASES.filter(isUnlocked).length + ' unlocked' },
        { cls: 'amber', label: 'EXAM BEST SCORE', ico: '🎓', val: state.examBest + '<small>%</small>', sub: state.examsTaken + ' exam' + (state.examsTaken === 1 ? '' : 's') + ' taken' },
        { cls: 'purple', label: 'BADGES', ico: '🏅', val: state.badges.length + ' <small>/ ' + BADGES.length + '</small>', sub: 'Keep collecting' }
    ].map(k => '<div class="kpi ' + k.cls + '"><div class="kpi-top"><span>' + k.label + '</span><span>' + k.ico + '</span></div><div class="kpi-val">' + k.val + '</div><div class="kpi-sub">' + k.sub + '</div></div>').join('');

    const op = overallProgress();
    $('#levelChip').textContent = 'LEVEL ' + level();
    $('#progressPanel').innerHTML =
        '<svg viewBox="0 0 220 125" class="gauge" role="img" aria-label="Overall progress ' + op.total + ' percent"><defs><linearGradient id="gg" x1="0" x2="1"><stop offset="0" stop-color="#8b5cf6"/><stop offset="1" stop-color="#22d3ee"/></linearGradient></defs>' +
        '<path d="M20 110 A90 90 0 0 1 200 110" class="g-bg" pathLength="100"/><path d="M20 110 A90 90 0 0 1 200 110" class="g-fg" pathLength="100" stroke-dasharray="' + op.total + ' 100"/>' +
        '<text x="110" y="100" class="g-num">' + op.total + '%</text><text x="110" y="118" class="g-sub">OVERALL PROGRESS</text></svg>' +
        op.parts.map(p => '<div class="bar-row"><span>' + p.label + '</span><div class="bar"><i style="width:' + Math.round(p.pct * 100) + '%"></i></div><b>' + Math.round(p.pct * 100) + '%</b></div>').join('');

    const ms = todaysMissions();
    $('#missionChip').textContent = state.missions.done.length + ' / ' + ms.length + ' DONE';
    $('#missionList').innerHTML = ms.map(m => {
        const done = state.missions.done.includes(m.id), prog = state.missions.progress[m.id] || 0;
        return '<li class="' + (done ? 'done' : '') + '"><span class="m-check">' + (done ? '✓' : '') + '</span><span class="m-text">' + esc(m.text) + '<small>' + (done ? 'Completed' : prog + ' / ' + m.goal) + ' · +' + m.xp + ' XP</small></span>' +
            (done ? '' : '<button class="btn btn-ghost btn-sm" data-go="' + m.view + '">Go</button>') + '</li>';
    }).join('');

    const weak = Object.keys(state.topics).map(t => ({ t, n: state.topics[t].right + state.topics[t].wrong, acc: state.topics[t].right / (state.topics[t].right + state.topics[t].wrong) }))
        .filter(x => x.n > 0).sort((a, b) => a.acc - b.acc).slice(0, 4);
    $('#weakPanel').innerHTML = weak.length ? weak.map(w => {
        const pct = Math.round(w.acc * 100), v = TOPIC_VIEW[w.t] || 'cases';
        return '<div class="bar-row"><span>' + esc(w.t) + '</span><div class="bar ' + (pct < 60 ? 'warn' : '') + '"><i style="width:' + pct + '%"></i></div><b>' + pct + '%</b></div>' +
            (pct < 70 ? '<p class="empty" style="margin:-4px 0 6px">Revise in <a href="#' + v + '">' + VIEWS[v].title + '</a></p>' : '');
    }).join('') : '<p class="empty">Solve a case or take an exam and your weak spots will appear here, with where to practise them.</p>';

    const rbad = state.badges.slice(-4).reverse().map(id => BADGES.find(b => b.id === id)).filter(Boolean);
    $('#recentBadges').innerHTML = rbad.length ? rbad.map(b => '<div class="mini-badge"><span>' + b.icon + '</span>' + esc(b.name) + '</div>').join('') : '<p class="empty">No badges yet. Solve your first case to earn one.</p>';
}

/* animated network background for the hero */
function startHeroCanvas() {
    const c = $('#heroCanvas'); if (!c || !c.getContext) return;
    const ctx = c.getContext('2d'); if (!ctx) return;
    let w = 0, h = 0, nodes = [], pulses = [];
    function build() {
        const n = w < 600 ? 14 : 26; nodes = [];
        for (let i = 0; i < n; i++) nodes.push({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - .5) * .3, vy: (Math.random() - .5) * .3, r: 2 + Math.random() * 2, c: Math.random() < .5 ? '34,211,238' : '139,92,246' });
    }
    function resize() {
        const r = c.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
        w = r.width; h = r.height; c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); build(); draw(0);
    }
    function draw(step) {
        ctx.clearRect(0, 0, w, h);
        for (const n of nodes) {
            n.x += n.vx * step; n.y += n.vy * step;
            if (n.x < 0 || n.x > w) n.vx *= -1; if (n.y < 0 || n.y > h) n.vy *= -1;
        }
        for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
            const a = nodes[i], b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
            if (d < 150) { ctx.strokeStyle = 'rgba(120,160,230,' + (0.22 * (1 - d / 150)) + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
        }
        if (step && Math.random() < 0.05) {
            const i = rand(0, nodes.length - 1), near = nodes.map((n, k) => k).filter(k => k !== i && Math.hypot(nodes[k].x - nodes[i].x, nodes[k].y - nodes[i].y) < 150);
            if (near.length) pulses.push({ a: i, b: pick(near), t: 0 });
        }
        pulses = pulses.filter(p => p.t < 1);
        for (const p of pulses) {
            p.t += 0.02 * step; const a = nodes[p.a], b = nodes[p.b], x = a.x + (b.x - a.x) * p.t, y = a.y + (b.y - a.y) * p.t;
            ctx.fillStyle = '#22d3ee'; ctx.shadowColor = '#22d3ee'; ctx.shadowBlur = 12; ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
        }
        for (const n of nodes) { ctx.fillStyle = 'rgba(' + n.c + ',.9)'; ctx.shadowColor = 'rgb(' + n.c + ')'; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, 7); ctx.fill(); ctx.shadowBlur = 0; }
    }
    function loop() {
        if (c.offsetParent !== null && !document.hidden) { if (!w || !h) resize(); draw(1); }
        requestAnimationFrame(loop);
    }
    startHeroCanvas.resize = resize;
    resize();
    window.addEventListener('resize', () => { clearTimeout(resize.t); resize.t = setTimeout(resize, 150); });
    if (!reduceMotion()) requestAnimationFrame(loop);
}

/* =========================================================
   5. INVESTIGATION MODE (case files)
   ========================================================= */
const CASES = [
    {
        id: 'dns', title: 'The Website That Won\'t Load', level: 'easy', xp: 150, unlock: 0, topic: 'DNS', icon: '🌐',
        blurb: 'The internet "works" for pings but no website opens. Find out what is missing.',
        story: 'A student shouts across the lab: "Wi-Fi is connected but every website says server not found!" You open a terminal on their PC.',
        evidence: ['$ ping 8.8.8.8', 'Reply from 8.8.8.8: bytes=32 time=18ms TTL=117', '', '$ ping www.example.com', 'Ping request could not find host www.example.com.', 'Please check the name and try again.', '', '$ ipconfig /all', '   IPv4 Address. . . . : 192.168.1.44', '   Default Gateway . . : 192.168.1.1', '   DNS Servers . . . . : 192.168.1.250', '', '$ nslookup www.example.com', 'DNS request timed out.'],
        hints: ['Pinging an IP address works. What does that tell you about the cable, the gateway and the internet link?', 'Names must be translated into IP addresses. Which service does that?', 'Look at which server nslookup is asking, and whether it answers.'],
        q: 'What is the most likely cause?',
        options: [
            { t: 'The DNS server 192.168.1.250 is not responding or is wrong', ok: true, why: 'Correct. The connection is fine (8.8.8.8 replies) but name resolution fails, so DNS is the broken piece.' },
            { t: 'The network cable is faulty', ok: false, why: 'A faulty cable would also break the ping to 8.8.8.8, and that works.' },
            { t: 'The default gateway is down', ok: false, why: 'Traffic to 8.8.8.8 passes through the gateway, and it replied, so the gateway is fine.' },
            { t: 'The switch is suffering a broadcast storm', ok: false, why: 'A storm would slow or break everything, not just name lookups.' }
        ],
        explain: 'Rule of thumb: ping by IP works but ping by name fails = DNS problem. Fix: point the PC at a working DNS server (for example the router or 8.8.8.8) or repair the DNS server at 192.168.1.250.'
    },
    {
        id: 'apipa', title: 'No IP, No Internet', level: 'easy', xp: 150, unlock: 0, topic: 'DHCP', icon: '📭',
        blurb: 'A brand-new laptop has a green link light but no network access.',
        story: 'A new laptop is plugged into the wall socket. The link light is green, yet nothing loads and the IP address looks strange.',
        evidence: ['$ ipconfig', 'Ethernet adapter Ethernet:', '   Connection-specific DNS Suffix  . :', '   Autoconfiguration IPv4 Address. . : 169.254.37.12', '   Subnet Mask . . . . . . . . . . . : 255.255.0.0', '   Default Gateway . . . . . . . . . :', '', '$ ipconfig /renew', 'An error occurred while renewing interface Ethernet:', 'unable to contact your DHCP server. Request has timed out.'],
        hints: ['The laptop was set to "obtain an IP address automatically". Who normally gives out the address?', 'Addresses starting 169.254 are not handed out by your network.', 'Think about what a device does when its DHCP request gets no answer.'],
        q: 'What does the 169.254.x.x address tell you?',
        options: [
            { t: 'The laptop got no answer from a DHCP server and gave itself an APIPA address', ok: true, why: 'Correct. APIPA (169.254.0.0/16) is a self-assigned fallback, so the real problem is that DHCP is unreachable.' },
            { t: 'The router has been hacked', ok: false, why: 'Nothing in the evidence suggests an attack; this is normal behaviour when DHCP fails.' },
            { t: 'The laptop has a static public IP', ok: false, why: 'A static public address would not look like 169.254.x.x, and the renew error shows it is set to use DHCP.' },
            { t: 'The DNS cache is full', ok: false, why: 'DNS has no role in how the laptop obtains its own IP address.' }
        ],
        explain: 'Fix by checking that the DHCP server or router is running, that the port is on the right VLAN, and that the DHCP pool is not exhausted. Then run ipconfig /renew.'
    },
    {
        id: 'storm', title: 'The Broadcast Storm', level: 'easy', xp: 150, unlock: 0, topic: 'Switching', icon: '⚡',
        blurb: 'A faulty network card floods the switch with broadcast frames.',
        story: 'Monday 08:02. Every PC on the second floor crawls and file shares will not open. All the switch port lights blink non-stop.',
        evidence: ['$ show interfaces counters (access switch SW-2F)', 'Port    InBcast      InOctets', 'Fa0/7   4,812,330    312,884,220', 'Fa0/8          42         88,120', 'Fa0/9          57         91,004', '', '$ capture on Fa0/7', '08:02:11  ff:ff:ff:ff:ff:ff  ARP  Who has 10.0.2.1? Tell 10.0.2.77', '08:02:11  ff:ff:ff:ff:ff:ff  ARP  Who has 10.0.2.1? Tell 10.0.2.77', '08:02:11  ff:ff:ff:ff:ff:ff  ARP  Who has 10.0.2.1? Tell 10.0.2.77', '... repeating 10,000+ times per second'],
        hints: ['Which port stands out in the counters?', 'The destination ff:ff:ff:ff:ff:ff is the broadcast address: every device must process it.', 'You need a switch feature that limits broadcast traffic per port.'],
        q: 'Which mitigation is best?',
        options: [
            { t: 'Configure storm control on the access ports', ok: true, why: 'Correct. Storm control caps broadcast traffic per port and can shut the offending port down.' },
            { t: 'Enable DHCP snooping', ok: false, why: 'DHCP snooping blocks rogue DHCP servers. It does not throttle broadcast floods.' },
            { t: 'Add more RAM to the switch', ok: false, why: 'The problem is a flood of frames, not a lack of memory.' },
            { t: 'Change the DNS server', ok: false, why: 'DNS is not involved. The flood is at Layer 2.' }
        ],
        explain: 'Port Fa0/7 is sending millions of broadcasts, typically a faulty NIC or a loop. Enable storm control (or shut the port), then replace the NIC. STP also helps against loops.'
    },
    {
        id: 'dupip', title: 'Two Laptops, One Address', level: 'medium', xp: 250, unlock: 2, topic: 'IP Addressing', icon: '👯',
        blurb: 'Windows keeps showing an IP conflict warning. Who owns 192.168.1.40?',
        story: 'Random disconnects and a pop-up that says "Windows has detected an IP address conflict" are driving the office mad.',
        evidence: ['$ arp -a', '192.168.1.40    aa-bb-cc-11-22-33   dynamic', '(one minute later)', '192.168.1.40    dd-ee-ff-44-55-66   dynamic', '', '$ show ip dhcp pool OFFICE', 'Range: 192.168.1.10 - 192.168.1.99', '', '# Inventory sheet', 'Printer HP-4F   192.168.1.40   (static, set by hand)'],
        hints: ['The same IP maps to two different MAC addresses. That means two devices claim it.', 'Where does the printer\'s manual address sit compared with the DHCP range?', 'What would stop the DHCP server from handing out an address that is already used?'],
        q: 'What is the root cause and best fix?',
        options: [
            { t: 'A static address (the printer) sits inside the DHCP pool. Exclude or reserve it', ok: true, why: 'Correct. DHCP handed .40 to a laptop while the printer already uses it. Excluding it from the pool or creating a reservation fixes it permanently.' },
            { t: 'The switch has the wrong subnet mask', ok: false, why: 'Switches do not use masks for forwarding, and a mask error would not give one IP two MACs.' },
            { t: 'Two switches share the same hostname', ok: false, why: 'Hostnames do not cause IP conflicts.' },
            { t: 'The DNS has duplicate records', ok: false, why: 'DNS records do not decide which device owns an IP address.' }
        ],
        explain: 'Keep static devices (printers, servers) outside the DHCP range or exclude them. A DHCP reservation ties a MAC address to a fixed IP and avoids this clash.'
    },
    {
        id: 'gateway', title: 'The Wrong Gateway', level: 'medium', xp: 250, unlock: 2, topic: 'Routing', icon: '🚪',
        blurb: 'Local machines respond but nothing outside the subnet does.',
        story: 'The Finance PC can open the local file server but cannot reach any other network or the internet.',
        evidence: ['PC-Finance configuration', '   IPv4 Address. . . : 192.168.10.45', '   Subnet Mask . . . : 255.255.255.0', '   Default Gateway . : 192.168.20.1', '', '$ ping 192.168.10.1', 'Reply from 192.168.10.1: time<1ms', '$ ping 192.168.10.60', 'Reply from 192.168.10.60: time<1ms', '$ ping 8.8.8.8', 'Destination host unreachable.'],
        hints: ['Compare the network of the PC with the network of its default gateway.', 'A gateway must be reachable directly, without going through another router.', 'Devices at 192.168.10.1 answer. Could that be the real router?'],
        q: 'What should you change?',
        options: [
            { t: 'Set the default gateway to 192.168.10.1, an address on the PC\'s own subnet', ok: true, why: 'Correct. A gateway must be on the same subnet as the host. 192.168.20.1 is on another network, so the PC cannot send anything outside.' },
            { t: 'Change the mask to 255.255.0.0', ok: false, why: 'A different mask would not make 192.168.20.1 a valid next hop and could cause other problems.' },
            { t: 'Replace the DNS server', ok: false, why: 'The failing ping uses an IP address, so DNS is not involved.' },
            { t: 'Turn off the firewall', ok: false, why: 'Local pings succeed, so a firewall is not blocking local traffic. The issue is the route out.' }
        ],
        explain: 'Hosts only talk directly to addresses inside their own subnet. Everything else is sent to the default gateway, which must itself be in that subnet.'
    },
    {
        id: 'rogue', title: 'The Rogue Gateway', level: 'medium', xp: 250, unlock: 3, topic: 'Security', icon: '🕵️',
        blurb: 'Traffic flows through an unknown device before reaching the router.',
        story: 'Staff report slow browsing and certificate warnings. A traceroute shows something odd on the local network.',
        evidence: ['$ tracert 8.8.8.8', '  1    <1 ms   192.168.1.254', '  2    <1 ms   192.168.1.1', '  3    12 ms   10.20.0.1', '  ...', '', '$ arp -a', '192.168.1.1     02-42-ac-11-00-09   dynamic', '', '# Documentation', 'Real router 192.168.1.1 has MAC 00-1a-2b-3c-4d-5e'],
        hints: ['There is a hop (192.168.1.254) you did not install.', 'Compare the MAC address in the ARP table with the documented router MAC.', 'Which attack makes your PC believe the attacker\'s MAC belongs to the router\'s IP?'],
        q: 'Which attack is happening?',
        options: [
            { t: 'ARP spoofing / man-in-the-middle', ok: true, why: 'Correct. The router\'s IP now maps to the attacker\'s MAC, so traffic detours through the attacker.' },
            { t: 'Volumetric DDoS', ok: false, why: 'A DDoS floods a target with traffic. Here traffic is being redirected, not flooded.' },
            { t: 'A simple cabling fault', ok: false, why: 'A cable fault would cause drops, not a wrong MAC and an extra hop.' },
            { t: 'DNS amplification', ok: false, why: 'Amplification abuses open DNS resolvers to flood victims. It does not alter ARP entries.' }
        ],
        explain: 'Defend with Dynamic ARP Inspection and DHCP snooping on switches, static ARP for critical hosts, and encrypted protocols (HTTPS, SSH) so intercepted data is useless.'
    },
    {
        id: 'smtp', title: 'The Email That Never Leaves', level: 'hard', xp: 400, unlock: 5, topic: 'Ports', icon: '✉️',
        blurb: 'Outgoing mail works at home but not on hotel Wi-Fi.',
        story: 'An employee on hotel Wi-Fi cannot send email. Receiving mail works. At home, sending was never a problem.',
        evidence: ['Mail client: smtp.company.co.za  port 25', '', '$ telnet smtp.company.co.za 25', 'Connecting... timed out', '', '$ telnet smtp.company.co.za 587', '220 smtp.company.co.za ESMTP ready', '', '# Notes', 'Home network: port 25 works.', 'Hotel network: many outbound ports are filtered.'],
        hints: ['Receiving works, so the account and server are fine. Only sending fails.', 'Many ISPs and hotels block outbound port 25 to stop spam.', 'Port 587 answered. What is it used for?'],
        q: 'What should the employee do?',
        options: [
            { t: 'Switch the mail client to the submission port 587 with authentication and TLS', ok: true, why: 'Correct. Port 587 is the standard mail submission port and is rarely blocked.' },
            { t: 'Change the IMAP port to 110', ok: false, why: 'Receiving already works. IMAP/POP settings are not the problem.' },
            { t: 'Replace the laptop\'s network card', ok: false, why: 'Other traffic and port 587 work, so the hardware is fine.' },
            { t: 'Use UDP instead of TCP', ok: false, why: 'SMTP runs over TCP. Changing the transport is not possible or helpful.' }
        ],
        explain: 'Port 25 is for server-to-server mail relay. Clients should submit mail on 587 (STARTTLS) or 465 (implicit TLS) with a username and password.'
    },
    {
        id: 'syn', title: 'Half-Open Flood', level: 'hard', xp: 400, unlock: 5, topic: 'Security', icon: '🌊',
        blurb: 'A web server is drowning in connection attempts that never finish.',
        story: 'The company web server is at 97% CPU and customers cannot connect. Bandwidth looks normal, but something is wrong with connections.',
        evidence: ['$ netstat -an | find "SYN_RECV" /c', '28412', '', '$ capture on web server (10.0.0.10:443)', 'SYN  203.0.113.7:51512  -> 10.0.0.10:443', 'SYN  198.51.100.9:40111 -> 10.0.0.10:443', 'SYN  192.0.2.55:22871   -> 10.0.0.10:443', '... thousands per second from spoofed sources', 'SYN-ACK 10.0.0.10 -> (no ACK ever comes back)', '', 'Connection table: 100% full'],
        hints: ['Look at the TCP states: SYN_RECV means the three-way handshake never finished.', 'The attackers never send the final ACK, so the server keeps waiting.', 'Which mitigation avoids allocating memory until the handshake is complete?'],
        q: 'What is happening and what is the best defence?',
        options: [
            { t: 'A SYN flood. Enable SYN cookies and rate-limit new connections', ok: true, why: 'Correct. SYN cookies let the server avoid storing state for half-open connections, and rate limiting reduces the flood.' },
            { t: 'ARP spoofing. Use static ARP entries', ok: false, why: 'ARP spoofing alters MAC mappings. The evidence shows unfinished TCP handshakes.' },
            { t: 'DHCP starvation. Limit leases', ok: false, why: 'DHCP starvation exhausts address pools, not a server\'s connection table.' },
            { t: 'A DNS cache poisoning attack. Flush the cache', ok: false, why: 'DNS poisoning gives wrong answers for names. It does not fill a connection table.' }
        ],
        explain: 'The TCP three-way handshake is SYN, SYN-ACK, ACK. A SYN flood sends only SYNs, leaving the server holding half-open connections. Also consider upstream filtering or a DDoS protection service.'
    }
];

const TOPIC_VIEW = { 'DNS': 'protocols', 'DHCP': 'protocols', 'TCP/UDP': 'protocols', 'Ports': 'protocols', 'IP Addressing': 'subnet', 'Subnetting': 'subnet', 'Routing': 'lab', 'Switching': 'cases', 'Security': 'cases', 'OSI Model': 'cases', 'Troubleshooting': 'lab' };

let openCaseId = null;
let caseUi = { hints: 0, wrong: [], solvedNow: false };
const resetCaseUi = () => { caseUi = { hints: 0, wrong: [], solvedNow: false }; };

function renderCases() {
    const host = $('#caseHost');
    if (pendingCase) { openCaseId = pendingCase; pendingCase = null; resetCaseUi(); }
    if (openCaseId) return renderCaseRoom(host);
    host.innerHTML =
        '<div class="section-heading"><div><p class="eyebrow">FOLLOW THE EVIDENCE</p><h2>Active case files</h2><p class="lead">Read the evidence, use hints if you are stuck, then make your decision. Solve cases to unlock harder ones.</p></div>' +
        '<span class="chip purple">' + state.solved.length + ' / ' + CASES.length + ' SOLVED</span></div><div class="case-grid">' +
        CASES.map(c => {
            const locked = !isUnlocked(c), solved = state.solved.includes(c.id);
            const lvlCls = c.level === 'easy' ? 'green' : c.level === 'medium' ? 'amber' : 'red';
            return '<article class="case-card ' + (locked ? 'locked' : '') + (solved ? ' solved' : '') + '"><div class="case-top"><div class="case-icon">' + c.icon + '</div><span class="chip ' + lvlCls + '">' + c.level.toUpperCase() + ' · +' + c.xp + ' XP</span></div>' +
                '<h4>' + esc(c.title) + '</h4><p>' + esc(c.blurb) + '</p>' +
                (locked ? '<button class="btn btn-ghost btn-sm" disabled>🔒 Solve ' + (c.unlock - state.solved.length) + ' more to unlock</button>'
                    : '<button class="btn ' + (solved ? 'btn-ghost' : 'btn-primary') + ' btn-sm" data-open="' + c.id + '">' + (solved ? '✓ Solved · replay' : 'Inspect evidence') + '</button>') + '</article>';
        }).join('') + '</div>';
}

function evidenceHtml(lines) {
    return lines.map(l => {
        if (l.startsWith('$')) return '<span class="pr">' + esc(l) + '</span>';
        if (l.startsWith('#') || l.startsWith('(')) return '<span class="dim">' + esc(l) + '</span>';
        return esc(l);
    }).join('\n');
}

function renderCaseRoom(host) {
    const c = CASES.find(x => x.id === openCaseId); if (!c) { openCaseId = null; return renderCases(); }
    const already = state.solved.includes(c.id);
    const reward = Math.max(Math.round(c.xp / 2), c.xp - caseUi.hints * 20);
    const idx = CASES.indexOf(c) + 1;
    const nextC = CASES.find(x => x.id !== c.id && isUnlocked(x) && !state.solved.includes(x.id));
    host.innerHTML =
        '<button class="btn btn-ghost btn-sm" data-act="back">← All cases</button>' +
        '<div class="room"><article class="panel"><p class="eyebrow">INVESTIGATION ROOM / CASE-0' + idx + '</p><h2>' + esc(c.title) + '</h2><p>' + esc(c.story) + '</p>' +
        '<h4 class="sub">Evidence file</h4><pre class="terminal">' + evidenceHtml(c.evidence) + '</pre>' +
        '<div class="hint-box">' + c.hints.slice(0, caseUi.hints).map((h, i) => '<div class="hint">💡 Hint ' + (i + 1) + ': ' + esc(h) + '</div>').join('') +
        (caseUi.hints < c.hints.length && !caseUi.solvedNow ? '<button class="btn btn-ghost btn-sm" data-act="hint">💡 Use a hint (−20 XP reward)</button>' : '') + '</div></article>' +
        '<article class="panel"><h4 class="sub" style="margin-top:0">Your decision</h4><p class="q">' + esc(c.q) + '</p><div class="options">' +
        c.options.map((o, i) => {
            let cls = ''; if (caseUi.solvedNow && o.ok) cls = 'correct'; else if (caseUi.wrong.includes(i)) cls = 'wrong';
            return '<button class="opt ' + cls + '" data-opt="' + i + '"' + (caseUi.solvedNow || caseUi.wrong.includes(i) ? ' disabled' : '') + '>' + esc(o.t) + '</button>';
        }).join('') + '</div><div class="feedback" id="caseFeedback"></div>' +
        (caseUi.solvedNow ? '<div class="explain"><b>Case solved.</b> ' + esc(c.explain) + '</div><div class="btn-row" style="margin-top:14px">' +
            (nextC ? '<button class="btn btn-primary btn-sm" data-case="' + nextC.id + '">Next case →</button>' : '') + '<button class="btn btn-ghost btn-sm" data-act="back">All cases</button></div>' : '') +
        (!caseUi.solvedNow && already ? '<p class="empty">You already solved this case. Replaying is practice only, no extra XP.</p>' : '') +
        '</article></div>';
    const fb = $('#caseFeedback');
    if (caseUi.msg && fb) { fb.className = 'feedback ' + (caseUi.msgOk ? 'ok' : 'err'); fb.textContent = caseUi.msg; }
    return reward;
}

function chooseCaseOption(i) {
    const c = CASES.find(x => x.id === openCaseId), o = c.options[i];
    if (!c || !o) return;
    if (o.ok) {
        const reward = Math.max(Math.round(c.xp / 2), c.xp - caseUi.hints * 20);
        caseUi.solvedNow = true; caseUi.msgOk = true; caseUi.msg = '🎯 ' + o.why;
        recordTopic(c.topic, true);
        if (!state.solved.includes(c.id)) {
            state.solved.push(c.id); save();
            addXp(reward, 'case solved'); bump('case');
        }
    } else {
        caseUi.wrong.push(i); caseUi.msgOk = false; caseUi.msg = '❌ ' + o.why + ' Try again.';
        recordTopic(c.topic, false); save();
    }
    renderCaseRoom($('#caseHost'));
}

/* =========================================================
   6. NETWORK LAB (drag, connect, configure, ping)
   ========================================================= */
const NS = 'http://www.w3.org/2000/svg';
const DEVTYPES = {
    pc: { icon: '🖥️', name: 'PC', color: '#22d3ee', ifs: 1 },
    switch: { icon: '🔀', name: 'SW', color: '#8b5cf6', ifs: 0 },
    router: { icon: '🌐', name: 'R', color: '#fbbf24', ifs: 2 },
    server: { icon: '🗄️', name: 'SRV', color: '#34d399', ifs: 1 }
};
let lab = { devs: [], links: [], sel: null, selLink: null, linkMode: false, linkFrom: null, counter: 100, flash: null, preset: 'starter', inited: false };
let drag = null;
const dev = id => lab.devs.find(d => d.id === id);
const linkKey = (a, b) => [a, b].sort().join('|');

function loadPreset(name) {
    lab.preset = name; lab.sel = null; lab.selLink = null; lab.linkFrom = null; lab.flash = null;
    $('#packetLayer').innerHTML = '';
    const mk = (id, type, nm, x, y, ifs, gw) => ({ id, type, name: nm, x, y, ifs: ifs || [], gw: gw || '' });
    if (name === 'empty') { lab.devs = []; lab.links = []; }
    else {
        const broken = name === 'broken';
        lab.devs = [
            mk('pc1', 'pc', 'PC1', 70, 90, [{ ip: '192.168.1.10', p: 24 }], broken ? '192.168.1.254' : '192.168.1.1'),
            mk('pc2', 'pc', 'PC2', 70, 320, [{ ip: '192.168.1.11', p: 24 }], '192.168.1.1'),
            mk('sw1', 'switch', 'SW1', 215, 205),
            mk('r1', 'router', 'R1', 350, 205, [{ ip: '192.168.1.1', p: 24 }, { ip: '10.0.0.1', p: 24 }]),
            mk('sw2', 'switch', 'SW2', 485, 205),
            mk('srv1', 'server', 'SRV1', 570, 330, [{ ip: '10.0.0.10', p: 24 }], broken ? '' : '10.0.0.1')
        ];
        lab.links = [['pc1', 'sw1'], ['pc2', 'sw1'], ['sw1', 'r1'], ['r1', 'sw2'], ['sw2', 'srv1']];
    }
    persistLab(); drawLab(); renderCfg(); refreshPingSrc();
    if (name === 'broken') toast('Challenge: make PC1 able to ping 10.0.0.10. There are two faults.', 'info');
}
function persistLab() {
    state.lab.topology = { devs: lab.devs, links: lab.links, preset: lab.preset };
    save();
}
function addDevice(type) {
    const t = DEVTYPES[type]; let n = 1; while (lab.devs.some(d => d.name === t.name + n)) n++;
    const ifs = []; for (let i = 0; i < t.ifs; i++) ifs.push({ ip: '', p: 24 });
    const d = { id: 'd' + (++lab.counter), type, name: t.name + n, x: 100 + rand(0, 440), y: 60 + rand(0, 320), ifs, gw: '' };
    lab.devs.push(d); lab.sel = d.id; lab.selLink = null;
    persistLab(); drawLab(); renderCfg(); refreshPingSrc();
}
function deleteSelected() {
    if (lab.sel) {
        lab.links = lab.links.filter(l => l[0] !== lab.sel && l[1] !== lab.sel);
        lab.devs = lab.devs.filter(d => d.id !== lab.sel); lab.sel = null;
    } else if (lab.selLink) {
        lab.links = lab.links.filter(l => linkKey(l[0], l[1]) !== lab.selLink); lab.selLink = null;
    } else { toast('Select a device or link first', 'info'); return; }
    persistLab(); drawLab(); renderCfg(); refreshPingSrc();
}

function drawLab() {
    const dup = {};
    lab.devs.forEach(d => d.ifs.forEach(i => { if (i.ip) dup[i.ip] = (dup[i.ip] || 0) + 1; }));
    $('#linkLayer').innerHTML = lab.links.map(l => {
        const a = dev(l[0]), b = dev(l[1]); if (!a || !b) return '';
        const k = linkKey(l[0], l[1]), fl = lab.flash && lab.flash.keys.has(k);
        return '<line class="lnk ' + (lab.selLink === k ? 'sel ' : '') + (fl ? 'flash ' + (lab.flash.ok ? '' : 'bad') : '') + '" x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '"/>' +
            '<line class="lnk-hit" data-link="' + k + '" x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '"/>';
    }).join('');
    $('#nodeLayer').innerHTML = lab.devs.map(d => {
        const t = DEVTYPES[d.type], ip = d.ifs[0] && d.ifs[0].ip ? d.ifs[0].ip + '/' + d.ifs[0].p : (d.type === 'switch' ? 'switch' : 'no IP');
        const conflict = d.ifs.some(i => i.ip && dup[i.ip] > 1);
        return '<g class="node ' + (lab.sel === d.id ? 'sel ' : '') + (lab.linkFrom === d.id ? 'from' : '') + '" data-id="' + d.id + '" style="color:' + t.color + '">' +
            '<rect x="' + (d.x - 32) + '" y="' + (d.y - 32) + '" width="64" height="64" rx="16" stroke="' + t.color + '"/>' +
            '<text class="ico" x="' + d.x + '" y="' + (d.y + 1) + '">' + t.icon + '</text>' +
            '<text class="nm" x="' + d.x + '" y="' + (d.y + 50) + '">' + esc(d.name) + '</text>' +
            '<text class="ip" x="' + d.x + '" y="' + (d.y + 64) + '">' + esc(ip) + '</text>' +
            (conflict ? '<text class="warnmark" x="' + (d.x + 30) + '" y="' + (d.y - 26) + '">⚠</text>' : '') + '</g>';
    }).join('');
    $('#linkMode').classList.toggle('on', lab.linkMode);
    $('#labHint').textContent = lab.linkMode
        ? (lab.linkFrom ? 'Link mode: now tap the second device.' : 'Link mode: tap two devices to connect them with a cable.')
        : 'Drag devices to move them. Tap one to configure it. Use 🔗 Link to connect two devices. ⚠ marks an IP conflict.';
    const ips = []; lab.devs.forEach(d => d.ifs.forEach(i => { if (validIp(i.ip)) ips.push(i.ip); }));
    $('#ipList').innerHTML = ips.map(i => '<option value="' + i + '">').join('');
}

function svgPoint(e) {
    const svg = $('#labSvg'), pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const m = svg.getScreenCTM(); return m ? pt.matrixTransform(m.inverse()) : { x: 0, y: 0 };
}
function nodeClicked(id) {
    if (lab.linkMode) {
        if (!lab.linkFrom) lab.linkFrom = id;
        else if (lab.linkFrom !== id) {
            const k = linkKey(lab.linkFrom, id);
            if (!lab.links.some(l => linkKey(l[0], l[1]) === k)) { lab.links.push([lab.linkFrom, id]); toast('Cable connected', 'info'); persistLab(); }
            lab.linkFrom = null;
        } else lab.linkFrom = null;
    } else { lab.sel = id; lab.selLink = null; }
    drawLab(); renderCfg();
}
function bindLabEvents() {
    const svg = $('#labSvg');
    svg.addEventListener('pointerdown', e => {
        const g = e.target.closest('[data-id]'), lk = e.target.closest('[data-link]');
        if (g) {
            const d = dev(g.dataset.id), p = svgPoint(e);
            drag = { id: d.id, dx: p.x - d.x, dy: p.y - d.y, sx: e.clientX, sy: e.clientY, moved: false };
            e.preventDefault();
        } else if (lk) { lab.selLink = lk.dataset.link; lab.sel = null; drawLab(); renderCfg(); }
        else { lab.sel = null; lab.selLink = null; lab.linkFrom = null; drawLab(); renderCfg(); }
    });
    window.addEventListener('pointermove', e => {
        if (!drag) return;
        if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 5) return;
        drag.moved = true;
        const d = dev(drag.id), p = svgPoint(e);
        d.x = clamp(Math.round(p.x - drag.dx), 40, 600); d.y = clamp(Math.round(p.y - drag.dy), 40, 380);
        drawLab();
    });
    window.addEventListener('pointerup', () => {
        if (!drag) return;
        const id = drag.id, moved = drag.moved; drag = null;
        if (moved) persistLab(); else nodeClicked(id);
    });
    $$('[data-add]').forEach(b => b.addEventListener('click', () => addDevice(b.dataset.add)));
    $$('[data-preset]').forEach(b => b.addEventListener('click', () => loadPreset(b.dataset.preset)));
    $('#linkMode').addEventListener('click', () => { lab.linkMode = !lab.linkMode; lab.linkFrom = null; drawLab(); });
    $('#delSel').addEventListener('click', deleteSelected);
    $('#pingBtn').addEventListener('click', runPing);
    $('#pingDst').addEventListener('keydown', e => { if (e.key === 'Enter') runPing(); });
    $('#clearLog').addEventListener('click', () => { $('#pingLog').innerHTML = ''; });
    const cfg = $('#cfgPanel');
    const onCfg = e => {
        const el = e.target, f = el.dataset.f, d = dev(lab.sel); if (!f || !d) return;
        if (f === 'name') d.name = el.value.slice(0, 10) || d.name;
        if (f === 'ip') { d.ifs[+el.dataset.i].ip = el.value.trim(); el.classList.toggle('bad', el.value.trim() !== '' && !validIp(el.value.trim())); }
        if (f === 'p') d.ifs[+el.dataset.i].p = +el.value;
        if (f === 'gw') { d.gw = el.value.trim(); el.classList.toggle('bad', el.value.trim() !== '' && !validIp(el.value.trim())); }
        persistLab(); drawLab(); if (f === 'name') refreshPingSrc();
    };
    cfg.addEventListener('input', onCfg); cfg.addEventListener('change', onCfg);
}

function renderCfg() {
    const box = $('#cfgPanel'), d = dev(lab.sel);
    if (!d) {
        box.innerHTML = '<header class="panel-head"><h3>Device settings</h3></header><p class="empty">Tap a device to change its name, IP address, subnet mask and default gateway. Then see what happens when you ping.</p>' +
            (lab.selLink ? '<p class="empty">Cable selected. Press 🗑 Delete to remove it.</p>' : '');
        return;
    }
    const t = DEVTYPES[d.type];
    let html = '<header class="panel-head"><h3>' + t.icon + ' ' + esc(d.name) + '</h3><span class="chip purple">' + d.type.toUpperCase() + '</span></header>' +
        '<div class="lab-field"><label>Name</label><input type="text" data-f="name" value="' + esc(d.name) + '" maxlength="10"></div>';
    if (d.type === 'switch') html += '<p class="empty">A switch has no IP address here. It simply passes frames between the devices plugged into it, keeping them in the same network.</p>';
    d.ifs.forEach((i, n) => {
        html += '<div class="lab-field"><label>' + (d.type === 'router' ? 'Interface eth' + n + ' (IP / mask)' : 'IP address / mask') + '</label><div class="ip-row"><input type="text" data-f="ip" data-i="' + n + '" value="' + esc(i.ip) + '" placeholder="192.168.1.10" inputmode="decimal" autocomplete="off"><select data-f="p" data-i="' + n + '">' +
            Array.from({ length: 23 }, (_, k) => 8 + k).map(p => '<option value="' + p + '"' + (p === i.p ? ' selected' : '') + '>/' + p + '</option>').join('') + '</select></div></div>';
    });
    if (d.type === 'pc' || d.type === 'server') html += '<div class="lab-field"><label>Default gateway</label><input type="text" data-f="gw" value="' + esc(d.gw) + '" placeholder="192.168.1.1" inputmode="decimal" autocomplete="off"></div>';
    box.innerHTML = html;
}
function refreshPingSrc() {
    const sel = $('#pingSrc'), prev = sel.value;
    const hosts = lab.devs.filter(d => d.type === 'pc' || d.type === 'server');
    sel.innerHTML = hosts.length ? hosts.map(d => '<option value="' + d.id + '">From ' + esc(d.name) + '</option>').join('') : '<option value="">Add a PC or server first</option>';
    if (hosts.some(d => d.id === prev)) sel.value = prev;
}

/* ----- layer-2 reachability: walk through switches only ----- */
function neighbours(id) { return lab.links.filter(l => l[0] === id || l[1] === id).map(l => (l[0] === id ? l[1] : l[0])); }
function l2path(a, b) {
    const q = [[a]], seen = new Set([a]);
    while (q.length) {
        const path = q.shift(), cur = path[path.length - 1];
        for (const nb of neighbours(cur)) {
            if (seen.has(nb)) continue; seen.add(nb);
            if (nb === b) return path.concat(nb);
            if (dev(nb) && dev(nb).type === 'switch') q.push(path.concat(nb));
        }
    }
    return null;
}

function doPing(srcId, targetIp) {
    const src = dev(srcId), r = { ok: false, cross: false, route: [srcId], err: 'Request timed out.', why: '', replyFrom: '' };
    if (!src) { r.why = 'Choose a source device first.'; return r; }
    const sIf = src.ifs[0];
    if (!validIp(targetIp)) { r.err = 'Ping request could not find host. Check the address.'; r.why = 'That is not a valid IPv4 address (four numbers from 0 to 255).'; return r; }
    if (!sIf || !validIp(sIf.ip)) { r.err = 'General failure.'; r.why = src.name + ' has no valid IP address. Tap it and configure one.'; return r; }
    const dupCount = lab.devs.filter(d => d.ifs.some(i => i.ip === sIf.ip)).length;
    if (dupCount > 1) { r.err = 'Request timed out (IP address conflict).'; r.why = 'Two devices use ' + sIf.ip + '. Replies go to the wrong machine. Give every device a unique address.'; return r; }
    const dst = lab.devs.find(d => d.id !== src.id && d.ifs.some(i => i.ip === targetIp));
    const sameNet = netOf(sIf.ip, sIf.p) === netOf(targetIp, sIf.p);
    if (targetIp === sIf.ip) { r.ok = true; r.route = [srcId]; r.ttl = 128; r.time = '<1'; return r; }

    if (sameNet) {
        if (!dst) { r.err = 'Destination host unreachable.'; r.why = 'No device answered the ARP request for ' + targetIp + '. Check the address, or that the device is plugged in and configured.'; return r; }
        const dIf = dst.ifs.find(i => i.ip === targetIp);
        const p = l2path(src.id, dst.id);
        if (!p) { r.err = 'Destination host unreachable.'; r.why = 'There is no cable/switch path between ' + src.name + ' and ' + dst.name + '. Connect them with the 🔗 Link tool.'; return r; }
        r.route = p;
        if (netOf(dIf.ip, dIf.p) !== netOf(sIf.ip, dIf.p)) { r.err = 'Request timed out.'; r.why = dst.name + ' has a different subnet mask, so it thinks ' + sIf.ip + ' is on another network and sends its reply to its gateway instead.'; return r; }
        r.ok = true; r.ttl = 128; r.time = rand(1, 3); return r;
    }

    if (!validIp(src.gw)) { r.err = 'Destination net unreachable.'; r.why = targetIp + ' is on a different network, so ' + src.name + ' must send it to a default gateway. None (or an invalid one) is configured.'; return r; }
    if (netOf(src.gw, sIf.p) !== netOf(sIf.ip, sIf.p)) { r.err = 'General failure (gateway not on local subnet).'; r.why = 'The gateway ' + src.gw + ' is not inside ' + src.name + '\'s own subnet. A host can only reach its gateway directly, so the gateway must be on the same network.'; return r; }
    const router = lab.devs.find(d => d.type === 'router' && d.ifs.some(i => i.ip === src.gw));
    if (!router) { r.err = 'Request timed out.'; r.why = 'Nothing answered at the default gateway address ' + src.gw + '. Is the gateway IP typed correctly, and is it assigned to a router interface?'; return r; }
    const p1 = l2path(src.id, router.id);
    if (!p1) { r.err = 'Request timed out.'; r.why = 'The gateway exists but there is no cable/switch path from ' + src.name + ' to ' + router.name + '.'; return r; }
    r.route = p1;
    const rIf = router.ifs.find(i => validIp(i.ip) && netOf(i.ip, i.p) === netOf(targetIp, i.p));
    if (!rIf) { r.err = 'Reply from ' + src.gw + ': Destination net unreachable.'; r.why = router.name + ' has no interface in the network of ' + targetIp + ' (this lab router only knows its directly connected networks).'; return r; }
    if (!dst) { r.err = 'Reply from ' + rIf.ip + ': Destination host unreachable.'; r.why = router.name + ' reached the right network but no device there owns ' + targetIp + '.'; return r; }
    const p2 = l2path(router.id, dst.id);
    if (!p2) { r.err = 'Reply from ' + rIf.ip + ': Destination host unreachable.'; r.why = router.name + ' cannot reach ' + dst.name + ' (missing cable or switch).'; return r; }
    r.route = p1.concat(p2.slice(1));
    if (!validIp(dst.gw) || dst.gw !== rIf.ip) { r.err = 'Request timed out.'; r.why = 'The packet arrived, but the reply from ' + dst.name + ' cannot find its way back. ' + dst.name + '\'s default gateway should be ' + rIf.ip + '.'; return r; }
    r.ok = true; r.cross = true; r.ttl = 127; r.time = rand(3, 9); return r;
}

function runPing() {
    const srcId = $('#pingSrc').value, ip = $('#pingDst').value.trim();
    if (!srcId) { toast('Add a PC or server first', 'info'); return; }
    if (!ip) { toast('Type a target IP address', 'info'); return; }
    const src = dev(srcId), res = doPing(srcId, ip), from = src.ifs[0] && src.ifs[0].ip ? src.ifs[0].ip : '?';
    let out = '<div class="entry"><span class="pr">$ ping ' + esc(ip) + '</span>  <span class="dim">(from ' + esc(src.name) + ' ' + esc(from) + ')</span>\n';
    for (let i = 0; i < 4; i++) out += res.ok ? 'Reply from ' + esc(ip) + ': bytes=32 time=' + (res.time === '<1' ? '<1' : res.time + rand(0, 2)) + 'ms TTL=' + res.ttl + '\n' : '<span class="err">' + esc(res.err) + '</span>\n';
    out += '<span class="dim">Packets: sent 4, received ' + (res.ok ? 4 : 0) + ', lost ' + (res.ok ? 0 : 4) + '</span>';
    if (res.why) out += '\n<span class="why">💡 ' + esc(res.why) + '</span>';
    if (res.ok) out += '\n<span class="ok">✔ Success' + (res.cross ? ': routed between networks via the default gateway.' : '.') + '</span>';
    out += '</div>';
    const log = $('#pingLog'); log.insertAdjacentHTML('afterbegin', out);
    while (log.children.length > 12) log.lastChild.remove();
    animatePacket(res.route, res.ok);

    bump('ping');
    if (res.ok) {
        state.lab.pings++;
        if (state.lab.pings === 1) addXp(20, 'first successful ping');
        if (res.cross && !state.lab.crossPing) { state.lab.crossPing = true; addXp(40, 'routed across subnets'); }
        if (lab.preset === 'broken' && srcId === 'pc1' && ip === '10.0.0.10' && !state.lab.fixed) { state.lab.fixed = true; addXp(80, 'network repaired'); }
        recordTopic('Routing', res.cross); checkBadges();
    } else if (!sameNetFail(src, ip)) recordTopic('Routing', false);
    save();
}
const sameNetFail = (src, ip) => { const i = src.ifs[0]; return !(i && validIp(i.ip) && validIp(ip)) || netOf(i.ip, i.p) === netOf(ip, i.p); };

function animatePacket(route, ok) {
    const pts = route.map(id => dev(id)).filter(Boolean).map(d => [d.x, d.y]);
    const keys = new Set(); for (let i = 0; i < route.length - 1; i++) keys.add(linkKey(route[i], route[i + 1]));
    lab.flash = { keys, ok }; drawLab();
    const clear = () => { lab.flash = null; drawLab(); };
    if (pts.length < 2 || reduceMotion()) { setTimeout(clear, 900); if (!ok && pts.length) markFail(pts[pts.length - 1]); return; }
    const layer = $('#packetLayer'), dot = document.createElementNS(NS, 'circle');
    dot.setAttribute('r', 7); dot.setAttribute('fill', ok ? '#22d3ee' : '#fb7185'); dot.setAttribute('style', 'filter:drop-shadow(0 0 6px ' + (ok ? '#22d3ee' : '#fb7185') + ')');
    layer.appendChild(dot);
    const start = performance.now(), dur = Math.max(800, (pts.length - 1) * 380);
    setTimeout(() => { if (dot.parentNode) { dot.remove(); clear(); } }, dur + 400); // safety net if frames are throttled
    (function frame(now) {
        const k = Math.min(1, (now - start) / dur), pos = k * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(pos)), f = pos - i;
        dot.setAttribute('cx', pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f); dot.setAttribute('cy', pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f);
        if (k < 1) requestAnimationFrame(frame); else { dot.remove(); if (!ok) markFail(pts[pts.length - 1]); setTimeout(clear, 500); }
    })(start);
}
function markFail(pt) {
    const t = document.createElementNS(NS, 'text'); t.textContent = '✖'; t.setAttribute('x', pt[0]); t.setAttribute('y', pt[1] - 40);
    t.setAttribute('fill', '#fb7185'); t.setAttribute('font-size', 24); t.setAttribute('text-anchor', 'middle');
    $('#packetLayer').appendChild(t); setTimeout(() => t.remove(), 1600);
}

function renderLab() {
    if (!lab.inited) {
        lab.inited = true; bindLabEvents();
        const t = state.lab.topology;
        if (t && t.devs && t.devs.length) { lab.devs = t.devs; lab.links = t.links || []; lab.preset = t.preset || 'starter'; drawLab(); renderCfg(); refreshPingSrc(); }
        else loadPreset('starter');
    } else { drawLab(); renderCfg(); refreshPingSrc(); }
}

/* =========================================================
   7. SUBNETTING ARENA
   ========================================================= */
let sn = { level: 'easy', q: null, answered: false, result: null };

function bitsHtml(ip, p) {
    const bin = ip.split('.').map(o => (+o).toString(2).padStart(8, '0')).join('');
    let h = ''; for (let i = 0; i < 32; i++) { if (i && i % 8 === 0) h += '<i>.</i>'; h += '<span class="' + (i < p ? 'nb' : 'hb') + '">' + bin[i] + '</span>'; }
    return '<div class="bits" aria-label="' + esc(ip) + ' in binary">' + h + '</div>';
}
function subnetSteps(ip, p) {
    const c = calc(ip, p), k = Math.min(3, Math.floor(p / 8)), bits = p - 8 * k, block = Math.pow(2, 8 - bits), oct = +ip.split('.')[k], mult = Math.floor(oct / block);
    return '<ol class="steps"><li>Mask /' + p + ' = <code>' + c.mask + '</code>. The interesting octet is number ' + (k + 1) + ', so the block size is <b>' + block + '</b> (256 − mask octet).</li>' +
        '<li>Octet ' + (k + 1) + ' of ' + ip + ' is ' + oct + '. ' + oct + ' ÷ ' + block + ' = ' + mult + ' (round down), so ' + mult + ' × ' + block + ' = <b>' + (mult * block) + '</b>.</li>' +
        '<li>Network address = <code>' + c.net + '</code>. Set every host bit to 1 for the broadcast = <code>' + c.bc + '</code>.</li>' +
        '<li>Usable range <code>' + c.first + '</code> to <code>' + c.last + '</code> = <b>' + c.hosts + '</b> hosts (2<sup>' + (32 - p) + '</sup> − 2).</li></ol>' +
        '<p class="sub">' + esc(ip) + '/' + p + ' in binary (cyan = network bits, purple = host bits)</p>' + bitsHtml(ip, p);
}
function randIp(hard) {
    if (!hard) return '192.168.' + rand(0, 255) + '.' + rand(1, 254);
    return pick([() => '192.168.' + rand(0, 255) + '.' + rand(1, 254), () => '10.' + rand(0, 255) + '.' + rand(0, 255) + '.' + rand(1, 254), () => '172.' + rand(16, 31) + '.' + rand(0, 255) + '.' + rand(1, 254)])();
}
function newSubnetQ() {
    const hard = sn.level === 'hard', type = pick(['prefix', 'hosts', 'network', 'broadcast', 'same']); let q;
    if (type === 'prefix') {
        const n = pick(hard ? [6, 12, 25, 29, 50, 100, 120, 250, 500, 1000] : [6, 12, 25, 29, 50, 100, 120]);
        let h = 1; while (Math.pow(2, h) - 2 < n) h++;
        const p = 32 - h, opts = [p, p - 1, p + 1, p + 2].filter(x => x >= 8 && x <= 30);
        q = { type, kind: 'choice', topic: 'Subnetting', text: 'A LAN needs <b>' + n + ' usable host addresses</b>. What is the smallest prefix that fits?', answer: '/' + p,
            options: shuffle(opts).map(x => ({ label: '/' + x + ' (' + Math.pow(2, 32 - x) + ' addresses)', value: '/' + x })),
            steps: '<ol class="steps"><li>Add 2 reserved addresses (network + broadcast): ' + n + ' + 2 = <b>' + (n + 2) + '</b>.</li><li>Find the smallest power of 2 that is at least ' + (n + 2) + ': 2<sup>' + h + '</sup> = <b>' + Math.pow(2, h) + '</b>.</li><li>That needs ' + h + ' host bits, so the prefix is 32 − ' + h + ' = <b>/' + p + '</b>, giving ' + (Math.pow(2, h) - 2) + ' usable hosts.</li></ol>' };
    } else if (type === 'hosts') {
        const p = rand(hard ? 16 : 24, 30), good = Math.pow(2, 32 - p) - 2;
        const cand = [...new Set([good, good + 2, (good + 2) * 2 - 2, (good + 2) / 2 - 2, (good + 2) * 4 - 2].filter(x => x >= 1))];
        const wrong = shuffle(cand.filter(x => x !== good)).slice(0, 3);
        q = { type, kind: 'choice', topic: 'Subnetting', text: 'How many <b>usable host addresses</b> are in a <b>/' + p + '</b> network?', answer: String(good),
            options: shuffle([good].concat(wrong)).map(x => ({ label: x.toLocaleString(), value: String(x) })),
            steps: '<ol class="steps"><li>Host bits = 32 − ' + p + ' = <b>' + (32 - p) + '</b>.</li><li>Total addresses = 2<sup>' + (32 - p) + '</sup> = <b>' + Math.pow(2, 32 - p) + '</b>.</li><li>Subtract the network and broadcast addresses: ' + Math.pow(2, 32 - p) + ' − 2 = <b>' + good + '</b> usable hosts.</li></ol>' };
    } else if (type === 'network' || type === 'broadcast') {
        const p = rand(hard ? 17 : 25, hard ? 29 : 30), ip = randIp(hard), c = calc(ip, p);
        q = { type, kind: 'text', topic: 'Subnetting', text: 'What is the <b>' + type + ' address</b> of <code>' + ip + '/' + p + '</code>?', answer: type === 'network' ? c.net : c.bc, steps: subnetSteps(ip, p) };
    } else {
        const p = rand(hard ? 20 : 25, 29), ip1 = randIp(hard), c = calc(ip1, p), same = Math.random() < .5;
        let ip2;
        if (same) ip2 = n2ip(ip2n(c.net) + rand(1, c.size - 2));
        else ip2 = n2ip(ip2n(c.net) + c.size * pick([1, 2]) + rand(1, c.size - 2));
        const same2 = calc(ip2, p).net === c.net;
        q = { type, kind: 'choice', topic: 'Subnetting', text: 'With mask <code>/' + p + '</code>, are <code>' + ip1 + '</code> and <code>' + ip2 + '</code> in the <b>same subnet</b>?', answer: same2 ? 'yes' : 'no',
            options: [{ label: 'Yes, same subnet', value: 'yes' }, { label: 'No, different subnets', value: 'no' }],
            steps: '<ol class="steps"><li>Network of ' + ip1 + '/' + p + ' = <code>' + c.net + '</code>.</li><li>Network of ' + ip2 + '/' + p + ' = <code>' + calc(ip2, p).net + '</code>.</li><li>' + (same2 ? 'They match, so the hosts are in the <b>same</b> subnet and can talk directly.' : 'They differ, so the hosts are in <b>different</b> subnets and need a router to communicate.') + '</li></ol>' + bitsHtml(ip1, p) + bitsHtml(ip2, p) };
    }
    sn.q = q; sn.answered = false; sn.result = null;
}
function renderSubnet() {
    if (!sn.q) newSubnetQ();
    drawSubnet();
}
function drawSubnet() {
    const s = state.subnet, q = sn.q, acc = s.total ? Math.round(s.correct / s.total * 100) : 0;
    let h = '<div class="stat-row"><span class="chip">🔥 STREAK ' + s.streak + '</span><span class="chip purple">BEST ' + s.best + '</span><span class="chip green">CORRECT ' + s.correct + ' / ' + s.total + '</span><span class="chip amber">ACCURACY ' + acc + '%</span></div>' +
        '<div class="seg" role="group" aria-label="Difficulty"><button data-sl="easy" class="' + (sn.level === 'easy' ? 'on' : '') + '">Beginner</button><button data-sl="hard" class="' + (sn.level === 'hard' ? 'on' : '') + '">Advanced</button></div>' +
        '<h4 class="sub">Puzzle</h4><p class="q">' + q.text + '</p>';
    if (q.kind === 'choice') {
        h += '<div class="options">' + q.options.map(o => {
            let cls = ''; if (sn.answered) { if (o.value === q.answer) cls = 'correct'; else if (o.value === sn.result.picked) cls = 'wrong'; }
            return '<button class="opt ' + cls + '" data-sa="' + esc(o.value) + '"' + (sn.answered ? ' disabled' : '') + '>' + esc(o.label) + '</button>';
        }).join('') + '</div>';
    } else {
        h += '<form class="answer-row" id="snForm"><input type="text" id="snInput" placeholder="e.g. 192.168.1.64" inputmode="decimal" autocomplete="off" ' + (sn.answered ? 'disabled' : '') + ' value="' + (sn.answered ? esc(sn.result.picked) : '') + '"><button class="btn btn-primary" type="submit"' + (sn.answered ? ' disabled' : '') + '>Check answer</button></form>';
    }
    if (sn.answered) {
        h += '<div class="feedback ' + (sn.result.ok ? 'ok' : 'err') + '">' + (sn.result.ok ? '🎯 Correct! +15 XP' : '❌ Not quite. The answer is <code>' + esc(q.answer) + '</code>.') + '</div>' +
            '<div class="explain"><b>Step by step</b>' + q.steps + '</div><div class="btn-row" style="margin-top:14px"><button class="btn btn-primary" data-act="snext">Next puzzle →</button></div>';
    } else h += '<p class="empty">Tip: always subtract 2 for the network and broadcast addresses when counting hosts.</p>';
    $('#subnetCard').innerHTML = h;

    $('#subnetSide').innerHTML = '<header class="panel-head"><h3>Cheat sheet</h3><span class="chip">/24 – /30</span></header><table class="tbl"><thead><tr><th>PREFIX</th><th>MASK</th><th>BLOCK</th><th>HOSTS</th></tr></thead><tbody>' +
        [24, 25, 26, 27, 28, 29, 30].map(p => { const c = calc('192.168.0.0', p); return '<tr><td>/' + p + '</td><td>' + c.mask + '</td><td>' + c.size + '</td><td>' + c.hosts + '</td></tr>'; }).join('') +
        '</tbody></table><p class="empty" style="margin-top:12px">Block size = 256 − the last non-255 octet of the mask. Networks start at multiples of the block size.</p>';
}
function submitSubnet(val) {
    if (sn.answered) return;
    const q = sn.q, picked = String(val).trim(), ok = picked === q.answer;
    sn.answered = true; sn.result = { ok, picked };
    const s = state.subnet; s.total++;
    recordTopic('Subnetting', ok);
    if (ok) { s.correct++; s.streak++; s.best = Math.max(s.best, s.streak); addXp(15, 'subnetting'); bump('subnet'); }
    else s.streak = 0;
    checkBadges(); save(); drawSubnet();
}

/* =========================================================
   8. PROTOCOL LAB
   ========================================================= */
const PROTOCOLS = {
    dns: {
        name: 'DNS', icon: '🌐', port: 'UDP/TCP 53', actors: ['Browser', 'Resolver', 'Root/TLD', 'Auth NS'],
        intro: 'DNS is the phonebook of the internet. It turns a name like www.example.com into an IP address your computer can connect to.',
        steps: [
            { f: 0, t: 1, title: 'Browser asks the resolver', text: 'Your PC asks its configured DNS resolver: "What is the IP address of www.example.com?"', pkt: 'UDP 53 · Type A · RD=1' },
            { f: 1, t: 2, title: 'Resolver asks a root/TLD server', text: 'If the answer is not cached, the resolver asks the root and .com servers who is responsible for example.com.', pkt: 'Query NS example.com' },
            { f: 2, t: 1, title: 'Referral to the authoritative server', text: 'The root/TLD servers reply with the name server that holds the real records, for example ns1.example.com.', pkt: 'Referral: ns1.example.com' },
            { f: 1, t: 3, title: 'Resolver asks the authoritative server', text: 'Now the resolver asks the authoritative name server directly for the A record.', pkt: 'Query A www.example.com' },
            { f: 3, t: 1, title: 'Authoritative answer', text: 'The authoritative server answers with the IP address and a TTL telling resolvers how long they may cache it.', pkt: 'A 203.0.113.10 · TTL 3600' },
            { f: 1, t: 0, title: 'Answer delivered to the browser', text: 'The resolver caches the result and returns it. The browser can now open a TCP connection to 203.0.113.10.', pkt: 'Answer: 203.0.113.10' }
        ],
        failLabel: 'DNS server is down',
        failSteps: [
            { f: 0, t: 1, drop: true, title: 'Query sent, no reply', text: 'The browser asks the resolver but nothing comes back. The server is down or unreachable.', pkt: 'Query A www.example.com → (silence)' },
            { f: 0, t: 1, drop: true, title: 'Retry #1', text: 'After about 2 seconds the client tries again, and still gets no response.', pkt: 'Retry after 2s' },
            { f: 0, t: 1, drop: true, title: 'Retry #2', text: 'One more attempt (often the secondary DNS server is tried now).', pkt: 'Retry after 4s' },
            { f: 0, t: 0, title: 'Browser gives up', text: 'The page fails with "server not found". Pinging an IP address would still work, which is the classic sign of a DNS fault.', pkt: 'DNS_PROBE_FINISHED_NXDOMAIN / timed out' }
        ],
        fix: 'Fix: check the DNS server addresses in your network settings (try 8.8.8.8 or your router) and make sure the DNS service is running.',
        quiz: { q: 'You can ping 8.8.8.8 but not www.example.com. What is most likely broken?', o: ['DNS', 'The default gateway', 'The network cable', 'The subnet mask'], a: 0 }
    },
    dhcp: {
        name: 'DHCP', icon: '🏷️', port: 'UDP 67/68', actors: ['Client', 'DHCP Server'],
        intro: 'DHCP hands out IP settings automatically. The four-step conversation is remembered as DORA: Discover, Offer, Request, Acknowledge.',
        steps: [
            { f: 0, t: 1, title: 'DISCOVER (broadcast)', text: 'A new client has no IP yet, so it shouts to everyone: "Is there a DHCP server out there?" from 0.0.0.0 to 255.255.255.255.', pkt: 'src 0.0.0.0 → dst 255.255.255.255' },
            { f: 1, t: 0, title: 'OFFER', text: 'The server offers an address with a mask, gateway, DNS servers and a lease time.', pkt: '192.168.1.50 /24 · gw 192.168.1.1 · lease 8h' },
            { f: 0, t: 1, title: 'REQUEST (broadcast)', text: 'The client accepts the offer and requests that address. It is broadcast so other DHCP servers know they were not chosen.', pkt: 'Request 192.168.1.50' },
            { f: 1, t: 0, title: 'ACKNOWLEDGE', text: 'The server confirms the lease and records it. The client may now use the address until the lease expires.', pkt: 'ACK 192.168.1.50 · lease 8h' },
            { f: 0, t: 0, title: 'Client configures itself', text: 'The client applies the address, mask, gateway and DNS settings. It will try to renew at about half the lease time.', pkt: 'Interface up: 192.168.1.50' }
        ],
        failLabel: 'DHCP server is offline',
        failSteps: [
            { f: 0, t: 1, drop: true, title: 'DISCOVER sent, no OFFER', text: 'The client broadcasts a Discover but no server answers.', pkt: 'Discover → (silence)' },
            { f: 0, t: 1, drop: true, title: 'Retry #1', text: 'The client waits a few seconds and tries again.', pkt: 'Discover retry' },
            { f: 0, t: 1, drop: true, title: 'Retry #2', text: 'Still nothing. The client is about to give up on DHCP.', pkt: 'Discover retry' },
            { f: 0, t: 0, title: 'APIPA address', text: 'The client assigns itself an address from 169.254.0.0/16. It can talk to similar neighbours, but has no gateway and no internet.', pkt: 'Self-assigned 169.254.37.12 /16' }
        ],
        fix: 'Fix: restore the DHCP service, check the cable/VLAN to the server, and run ipconfig /renew.',
        quiz: { q: 'What is the correct order of the DHCP process?', o: ['Discover, Offer, Request, Acknowledge', 'Request, Offer, Discover, Acknowledge', 'Offer, Discover, Acknowledge, Request', 'Acknowledge, Request, Offer, Discover'], a: 0 }
    },
    tcp: {
        name: 'TCP', icon: '🤝', port: 'Many (80, 443, 22...)', actors: ['Client', 'Server'],
        intro: 'TCP gives reliable, ordered delivery. It begins with a three-way handshake before any data is sent, and ends with a polite close.',
        steps: [
            { f: 0, t: 1, title: 'SYN', text: 'The client says "I want to connect" and proposes a starting sequence number.', pkt: 'SYN · seq=1000' },
            { f: 1, t: 0, title: 'SYN-ACK', text: 'The server agrees, acknowledges the client\'s number and offers its own.', pkt: 'SYN,ACK · seq=5000 · ack=1001' },
            { f: 0, t: 1, title: 'ACK: connection established', text: 'The client confirms. Both sides now know the other is reachable and agree on sequence numbers.', pkt: 'ACK · seq=1001 · ack=5001' },
            { f: 0, t: 1, title: 'Data: HTTP request', text: 'The client sends application data over the connection.', pkt: 'PSH,ACK · GET /index.html' },
            { f: 1, t: 0, title: 'Data: HTTP response', text: 'The server acknowledges the data and returns the page. TCP resends anything that gets lost.', pkt: 'ACK · 200 OK (1,460 bytes)' },
            { f: 0, t: 1, title: 'FIN', text: 'The client has finished and asks to close the connection.', pkt: 'FIN,ACK' },
            { f: 1, t: 0, title: 'FIN-ACK', text: 'The server acknowledges and closes its side too.', pkt: 'FIN,ACK' },
            { f: 0, t: 1, title: 'Final ACK', text: 'The client acknowledges. The connection is fully closed.', pkt: 'ACK' }
        ],
        failLabel: 'Firewall drops the SYN',
        failSteps: [
            { f: 0, t: 1, drop: true, title: 'SYN dropped', text: 'The client sends a SYN, but a firewall silently discards it.', pkt: 'SYN → (dropped)' },
            { f: 0, t: 1, drop: true, title: 'Retransmit after 1s', text: 'With no SYN-ACK, TCP retransmits.', pkt: 'SYN (retry 1)' },
            { f: 0, t: 1, drop: true, title: 'Retransmit after 2s', text: 'The wait doubles each time (exponential back-off).', pkt: 'SYN (retry 2)' },
            { f: 0, t: 0, title: 'Connection timed out', text: 'After several retries the application reports a timeout. A closed port would instead answer with a quick RST ("connection refused").', pkt: 'ERR_CONNECTION_TIMED_OUT' }
        ],
        fix: 'Fix: allow the port in the firewall, or check that the server is listening. Timeout usually means filtered; refused means nothing listening.',
        quiz: { q: 'What are the three steps of the TCP handshake?', o: ['SYN, SYN-ACK, ACK', 'ACK, SYN, FIN', 'SYN, ACK, FIN', 'GET, POST, ACK'], a: 0 }
    },
    smtp: {
        name: 'SMTP', icon: '✉️', port: 'TCP 25 / 587', actors: ['Mail app', 'Our SMTP', 'Their SMTP'],
        intro: 'SMTP moves email between servers. Your mail app submits the message to your server (port 587), which then relays it to the recipient\'s server (port 25).',
        steps: [
            { f: 0, t: 1, title: 'Submit the message', text: 'Your mail app connects on port 587, upgrades to TLS and logs in with your username and password.', pkt: 'EHLO · STARTTLS · AUTH' },
            { f: 1, t: 0, title: 'Queued for delivery', text: 'Your server accepts the message and promises to deliver it.', pkt: '250 2.0.0 Queued' },
            { f: 1, t: 2, title: 'Envelope to the other server', text: 'After finding the recipient\'s server through its MX record, your server introduces itself and names sender and recipient.', pkt: 'EHLO · MAIL FROM · RCPT TO' },
            { f: 2, t: 1, title: 'Recipient accepted', text: 'The receiving server confirms the mailbox exists.', pkt: '250 OK · 250 Recipient OK' },
            { f: 1, t: 2, title: 'DATA: headers and body', text: 'Your server sends the message itself, ending with a single dot on its own line.', pkt: 'DATA · Subject: Hello · .' },
            { f: 2, t: 1, title: 'Message accepted', text: 'The message is now in the recipient\'s mailbox, where IMAP or POP3 will fetch it.', pkt: '250 OK queued as 8F2A1' }
        ],
        failLabel: 'Port 25 blocked by the network',
        failSteps: [
            { f: 0, t: 1, drop: true, title: 'Connect on port 25 fails', text: 'The mail app tries the relay port 25, but the hotel network drops that traffic.', pkt: 'TCP SYN :25 → (dropped)' },
            { f: 0, t: 1, drop: true, title: 'Retry', text: 'The app retries and times out again.', pkt: 'TCP SYN :25 (retry)' },
            { f: 0, t: 0, title: 'Sending fails', text: 'The message stays in the outbox. Switching the client to port 587 with authentication will usually work.', pkt: 'Timeout connecting to smtp server' }
        ],
        fix: 'Fix: use port 587 (STARTTLS) or 465 (TLS) with your login. Port 25 is meant for server-to-server mail.',
        quiz: { q: 'Which port should an email client normally use to submit outgoing mail?', o: ['587', '110', '53', '25 (always)'], a: 0 }
    }
};
let pr = { key: 'dns', step: 0, fail: false, quizPick: {}, timer: null };

function stopAutoplay() { if (pr.timer) { clearInterval(pr.timer); pr.timer = null; } }
function protoSteps() { const P = PROTOCOLS[pr.key]; return pr.fail ? P.failSteps : P.steps; }

function seqSvg(P, steps, upto) {
    const host = $('#protoBody'), W = clamp((host.clientWidth || 640) / 1.5 - 40, 300, 560);
    const n = P.actors.length, colW = W / n, X = i => colW * (i + .5), top = 52, rowH = 46, H = top + steps.length * rowH + 20, bw = Math.min(colW - 8, 100);
    let s = '<svg class="seq" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="' + esc(P.name) + ' sequence diagram"><defs>' +
        ['', ' fwdh', ' backh', ' badh'].map((c, k) => '<marker id="ah' + k + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="' + ['#3a4f78', '#22d3ee', '#8b5cf6', '#fb7185'][k] + '"/></marker>').join('') + '</defs>';
    P.actors.forEach((a, i) => {
        s += '<line class="life" x1="' + X(i) + '" y1="36" x2="' + X(i) + '" y2="' + (H - 6) + '"/><rect class="actor" x="' + (X(i) - bw / 2) + '" y="6" width="' + bw + '" height="30" rx="8"/><text class="actor-t" x="' + X(i) + '" y="21">' + esc(a) + '</text>';
    });
    steps.slice(0, upto).forEach((st, i) => {
        const y = top + i * rowH + 22, cur = i === upto - 1, dir = st.f === st.t ? '' : (st.t > st.f ? 'fwd' : 'back');
        if (st.f === st.t) {
            const x = X(st.f);
            s += '<path class="arrow ' + (cur ? 'cur fwd' : '') + '" d="M' + x + ' ' + (y - 12) + ' h38 v24 h-38" marker-end="url(#ah' + (cur ? 1 : 0) + ')"/><circle class="badge ' + (cur ? 'cur' : '') + '" cx="' + (x + 52) + '" cy="' + y + '" r="11"/><text class="bnum" x="' + (x + 52) + '" y="' + y + '">' + (i + 1) + '</text>';
            return;
        }
        let x1 = X(st.f), x2 = X(st.t); const dx = x2 - x1;
        if (st.drop) x2 = x1 + dx * .62;
        const mk = st.drop ? 3 : (cur ? (dir === 'fwd' ? 1 : 2) : 0);
        s += '<line class="arrow ' + dir + (cur ? ' cur' : '') + (st.drop ? ' bad' : '') + '" x1="' + x1 + '" y1="' + y + '" x2="' + (x2 - Math.sign(dx) * 2) + '" y2="' + y + '"' + (st.drop ? '' : ' marker-end="url(#ah' + mk + ')"') + '/>';
        if (st.drop) s += '<text class="xmark" x="' + (x2 + Math.sign(dx) * 8) + '" y="' + y + '">✖</text>';
        const mx = (X(st.f) + X(st.t)) / 2;
        s += '<circle class="badge ' + (cur ? 'cur' : '') + '" cx="' + mx + '" cy="' + y + '" r="11"/><text class="bnum" x="' + mx + '" y="' + y + '">' + (i + 1) + '</text>';
    });
    return s + '</svg>';
}

function renderProtocols() {
    $('#protoTabs').innerHTML = Object.keys(PROTOCOLS).map(k => '<button class="tab ' + (k === pr.key ? 'on' : '') + '" data-ptab="' + k + '">' + PROTOCOLS[k].icon + ' ' + PROTOCOLS[k].name + (state.protocols.includes(k) ? ' ✓' : '') + '</button>').join('');
    drawProto();
}
function drawProto() {
    const P = PROTOCOLS[pr.key], steps = protoSteps(), n = steps.length, k = pr.step;
    const atEnd = k >= n;
    let h = '<div class="proto-grid"><article class="panel"><header class="panel-head"><h3>' + P.icon + ' ' + P.name + ' simulation</h3><span class="chip purple">' + esc(P.port) + '</span></header>' +
        '<p style="margin-bottom:12px;font-size:13px">' + esc(P.intro) + '</p>' + seqSvg(P, steps, k) +
        '<div class="proto-ctrl"><button class="btn btn-ghost btn-sm" data-pact="prev"' + (k === 0 ? ' disabled' : '') + '>← Back</button><button class="btn btn-primary btn-sm" data-pact="next"' + (atEnd ? ' disabled' : '') + '>' + (k === 0 ? 'Start' : 'Next step') + ' →</button>' +
        '<button class="btn btn-ghost btn-sm" data-pact="play"' + (atEnd ? ' disabled' : '') + '>' + (pr.timer ? '⏸ Pause' : '▶ Auto-play') + '</button><button class="btn btn-ghost btn-sm" data-pact="reset">↺ Reset</button>' +
        '<label class="switch"><input type="checkbox" data-pact="fail"' + (pr.fail ? ' checked' : '') + '> Break it: ' + esc(P.failLabel) + '</label></div></article>' +
        '<article class="panel"><header class="panel-head"><h3>What is happening</h3><span class="chip ' + (pr.fail ? 'red' : '') + '">' + k + ' / ' + n + '</span></header>';
    if (k === 0) h += '<p class="empty">Press <b>Start</b> to watch the conversation one message at a time. Try the "Break it" switch afterwards.</p>';
    else {
        h += '<ul class="step-log">' + steps.slice(0, k).map((st, i) => ({ st, i })).reverse().map(o => '<li class="' + (o.i === k - 1 ? 'cur ' : '') + (o.st.drop ? 'bad' : '') + '"><span class="num">' + (o.i + 1) + '</span><div><b>' + esc(o.st.title) + '</b><p>' + esc(o.st.text) + '</p><code>' + esc(o.st.pkt) + '</code></div></li>').join('') + '</ul>';
    }
    if (atEnd && pr.fail) h += '<div class="explain" style="margin-top:12px">' + esc(P.fix) + '</div>';
    if (atEnd && !pr.fail) {
        const done = state.protocols.includes(pr.key), pick1 = pr.quizPick[pr.key], qz = P.quiz;
        h += '<h4 class="sub">Quick check' + (done ? ' · completed ✓' : ' · +40 XP') + '</h4><p class="q">' + esc(qz.q) + '</p><div class="options">' +
            qz.o.map((o, i) => '<button class="opt ' + (pick1 === undefined ? '' : (i === qz.a ? 'correct' : (i === pick1 ? 'wrong' : ''))) + '" data-pq="' + i + '"' + (pick1 === qz.a ? ' disabled' : '') + '>' + esc(o) + '</button>').join('') + '</div>' +
            (pick1 !== undefined ? '<div class="feedback ' + (pick1 === qz.a ? 'ok' : 'err') + '">' + (pick1 === qz.a ? '🎯 Correct!' : '❌ Not quite. Replay the steps and try again.') + '</div>' : '');
    }
    h += '</article></div>';
    $('#protoBody').innerHTML = h;
}
function protoAction(a) {
    const n = protoSteps().length;
    if (a === 'next') pr.step = Math.min(n, pr.step + 1);
    else if (a === 'prev') { pr.step = Math.max(0, pr.step - 1); stopAutoplay(); }
    else if (a === 'reset') { pr.step = 0; stopAutoplay(); pr.quizPick[pr.key] = undefined; }
    else if (a === 'play') {
        if (pr.timer) stopAutoplay();
        else { if (pr.step >= n) pr.step = 0; pr.step++; pr.timer = setInterval(() => { if (pr.step >= protoSteps().length) { stopAutoplay(); drawProto(); return; } pr.step++; drawProto(); if (pr.step >= protoSteps().length) stopAutoplay(); drawProto(); }, 1700); }
    }
    if (pr.step >= n) stopAutoplay();
    drawProto();
}
function protoQuiz(i) {
    const P = PROTOCOLS[pr.key]; pr.quizPick[pr.key] = i;
    const ok = i === P.quiz.a; recordTopic(P.name === 'SMTP' ? 'Ports' : P.name === 'TCP' ? 'TCP/UDP' : P.name, ok);
    if (ok && !state.protocols.includes(pr.key)) { state.protocols.push(pr.key); save(); addXp(40, P.name + ' simulation'); bump('protocol'); }
    else save();
    renderProtocols();
}

/* =========================================================
   9. EXAM CHALLENGE
   ========================================================= */
const BANK = [
    { t: 'OSI Model', q: 'At which OSI layer do routers make their forwarding decisions using IP addresses?', o: ['Network (Layer 3)', 'Data Link (Layer 2)', 'Transport (Layer 4)', 'Physical (Layer 1)'], a: 0, why: 'Routers work at the Network layer and forward packets by IP address.' },
    { t: 'OSI Model', q: 'Which layer uses MAC addresses to deliver frames on a local network?', o: ['Data Link (Layer 2)', 'Network (Layer 3)', 'Session (Layer 5)', 'Application (Layer 7)'], a: 0, why: 'MAC addresses belong to the Data Link layer, where switches operate.' },
    { t: 'OSI Model', q: 'What is the name of the data unit at the Transport layer for TCP?', o: ['Segment', 'Frame', 'Packet', 'Bit'], a: 0, why: 'TCP data is called a segment; IP uses packets and Ethernet uses frames.' },
    { t: 'IP Addressing', q: 'Which of these is a private IPv4 address?', o: ['172.20.5.9', '172.32.1.1', '11.0.0.1', '192.169.1.1'], a: 0, why: 'The private range 172.16.0.0 to 172.31.255.255 includes 172.20.5.9.' },
    { t: 'IP Addressing', q: 'What is the purpose of the address 127.0.0.1?', o: ['Loopback: it refers to the local machine', 'The default gateway', 'A broadcast address', 'A DHCP server'], a: 0, why: '127.0.0.1 always points back at the device itself and is used for testing.' },
    { t: 'IP Addressing', q: 'How many bits are in an IPv6 address?', o: ['128', '32', '64', '48'], a: 0, why: 'IPv6 uses 128-bit addresses; IPv4 uses 32.' },
    { t: 'Subnetting', q: 'How many usable host addresses are in a /26 network?', o: ['62', '64', '60', '30'], a: 0, why: '2^6 = 64 addresses, minus network and broadcast = 62.' },
    { t: 'Subnetting', q: 'What is the subnet mask for /27?', o: ['255.255.255.224', '255.255.255.192', '255.255.255.240', '255.255.255.248'], a: 0, why: '27 bits = 255.255.255.224 (the last octet has 3 network bits: 128+64+32).' },
    { t: 'Subnetting', q: 'What is the network address of 192.168.10.77/26?', o: ['192.168.10.64', '192.168.10.0', '192.168.10.76', '192.168.10.128'], a: 0, why: 'Block size is 64. 77 falls in the 64 to 127 block, so the network is .64.' },
    { t: 'Subnetting', q: 'What is the broadcast address of 10.0.0.0/30?', o: ['10.0.0.3', '10.0.0.1', '10.0.0.2', '10.0.0.255'], a: 0, why: 'A /30 has 4 addresses (.0 to .3); the last one, .3, is the broadcast.' },
    { t: 'DNS', q: 'Which DNS record maps a hostname to an IPv4 address?', o: ['A', 'MX', 'CNAME', 'PTR'], a: 0, why: 'The A record holds an IPv4 address; AAAA holds IPv6.' },
    { t: 'DNS', q: 'Which port does DNS normally use?', o: ['53', '80', '67', '443'], a: 0, why: 'DNS uses port 53 (UDP for most queries, TCP for large ones).' },
    { t: 'DHCP', q: 'What is the correct order of the DHCP process?', o: ['Discover, Offer, Request, Acknowledge', 'Request, Discover, Acknowledge, Offer', 'Offer, Request, Discover, Acknowledge', 'Acknowledge, Offer, Discover, Request'], a: 0, why: 'DORA: Discover, Offer, Request, Acknowledge.' },
    { t: 'DHCP', q: 'A PC shows the address 169.254.12.8. What does this mean?', o: ['It could not reach a DHCP server (APIPA)', 'It has a valid public address', 'It is connected to the internet', 'DNS is misconfigured'], a: 0, why: '169.254.0.0/16 addresses are self-assigned when DHCP fails.' },
    { t: 'TCP/UDP', q: 'Which sequence is the TCP three-way handshake?', o: ['SYN, SYN-ACK, ACK', 'SYN, ACK, FIN', 'ACK, SYN, SYN-ACK', 'FIN, ACK, SYN'], a: 0, why: 'The client sends SYN, the server replies SYN-ACK, and the client finishes with ACK.' },
    { t: 'TCP/UDP', q: 'Which protocol is usually preferred for live voice and video calls?', o: ['UDP', 'TCP', 'FTP', 'SMTP'], a: 0, why: 'UDP has lower delay; a late packet is worthless in a live call, so retransmitting it is pointless.' },
    { t: 'Ports', q: 'What is the default port for HTTPS?', o: ['443', '80', '22', '21'], a: 0, why: 'HTTPS uses port 443; HTTP uses 80.' },
    { t: 'Ports', q: 'Which port is normally used by email clients to submit outgoing mail with authentication?', o: ['587', '110', '143', '53'], a: 0, why: 'Port 587 is the standard mail submission port.' },
    { t: 'Switching', q: 'A switch forwards frames mainly based on which information?', o: ['Destination MAC address', 'Destination IP address', 'Source port number', 'URL'], a: 0, why: 'Switches learn MAC addresses and forward frames out the matching port.' },
    { t: 'Switching', q: 'Which device separates broadcast domains?', o: ['Router', 'Hub', 'Switch (without VLANs)', 'Repeater'], a: 0, why: 'Routers do not forward broadcasts, so each router interface is its own broadcast domain.' },
    { t: 'Routing', q: 'What does a default gateway do?', o: ['Sends traffic for other networks onward', 'Assigns IP addresses', 'Translates names to IPs', 'Encrypts the traffic'], a: 0, why: 'Anything not in the local subnet is sent to the default gateway.' },
    { t: 'Routing', q: 'What is the purpose of the TTL field in an IP packet?', o: ['Stops packets looping forever', 'Encrypts the payload', 'Sets the packet priority', 'Stores the MAC address'], a: 0, why: 'TTL drops by 1 at each router; at 0 the packet is discarded.' },
    { t: 'Security', q: 'What does ARP spoofing achieve?', o: ['Maps the attacker\'s MAC to a legitimate IP', 'Floods a server with SYN packets', 'Steals DNS records', 'Cracks Wi-Fi passwords'], a: 0, why: 'The attacker makes victims send traffic to the attacker\'s MAC, enabling man-in-the-middle attacks.' },
    { t: 'Security', q: 'Which switch feature helps defend against a rogue DHCP server?', o: ['DHCP snooping', 'Storm control', 'Port mirroring', 'Spanning tree'], a: 0, why: 'DHCP snooping only trusts DHCP replies from authorised ports.' },
    { t: 'Security', q: 'What is the main job of a firewall?', o: ['Allow or block traffic according to rules', 'Assign IP addresses', 'Convert names to IPs', 'Store web pages'], a: 0, why: 'A firewall filters traffic based on rules such as address, port and protocol.' },
    { t: 'Troubleshooting', q: 'Pinging 8.8.8.8 works, but pinging google.com fails. Where is the likely fault?', o: ['DNS', 'The cable', 'The default gateway', 'The switch'], a: 0, why: 'IP connectivity works, so only name resolution (DNS) is failing.' },
    { t: 'Troubleshooting', q: 'Which command shows the path packets take to a destination?', o: ['tracert / traceroute', 'ipconfig', 'nslookup', 'netstat'], a: 0, why: 'Traceroute lists each router hop between you and the target.' }
];
const SECS_PER_Q = 30;
let ex = { stage: 'setup', mode: 'timed', count: 10, list: [], i: 0, score: 0, locked: false, picked: null, remaining: SECS_PER_Q, timer: null, per: {}, missed: [], xpGained: 0 };

function stopExamTimer() { if (ex.timer) { clearInterval(ex.timer); ex.timer = null; } }
function prep(q) { const o = q.o.map((t, i) => ({ t, ok: i === q.a })); return Object.assign({}, q, { opts: shuffle(o) }); }
function startExam(list, mode) {
    ex = { stage: 'q', mode, count: list.length, list: list.map(prep), i: 0, score: 0, locked: false, picked: null, remaining: SECS_PER_Q, timer: null, per: {}, missed: [], xpGained: 0 };
    renderExam();
}
function renderExam() {
    const host = $('#examBody');
    if (ex.stage === 'setup') {
        host.innerHTML = '<div class="exam-wrap"><div class="section-heading"><div><p class="eyebrow">TEST YOUR KNOWLEDGE</p><h2>Exam challenge</h2><p class="lead">Practice tests with ' + BANK.length + ' questions across ' + new Set(BANK.map(b => b.t)).size + ' topics. Your weak topics are tracked and recommended for revision.</p></div><span class="chip amber">BEST ' + state.examBest + '%</span></div>' +
            '<article class="panel"><h4 class="sub" style="margin-top:0">Choose a mode</h4><div class="mode-cards"><button class="mode-card ' + (ex.mode === 'timed' ? 'on' : '') + '" data-xm="timed"><span style="font-size:24px">⏱️</span><h4>Timed</h4><p>' + SECS_PER_Q + ' seconds per question. Unanswered questions count as wrong.</p></button>' +
            '<button class="mode-card ' + (ex.mode === 'practice' ? 'on' : '') + '" data-xm="practice"><span style="font-size:24px">🧘</span><h4>Untimed practice</h4><p>Take your time and read each explanation.</p></button></div>' +
            '<h4 class="sub">Number of questions</h4><div class="seg">' + [5, 10, 15].map(n => '<button data-xc="' + n + '" class="' + (ex.count === n ? 'on' : '') + '">' + n + '</button>').join('') + '</div>' +
            '<div class="btn-row" style="margin-top:18px"><button class="btn btn-primary" data-act="xstart">Start exam</button>' + (state.topics && Object.keys(state.topics).length ? '<button class="btn btn-ghost" data-act="xweak">Focus on my weak topics</button>' : '') + '</div></article></div>';
        return;
    }
    if (ex.stage === 'result') return renderExamResult(host);
    const q = ex.list[ex.i], timed = ex.mode === 'timed';
    host.innerHTML = '<div class="exam-wrap"><article class="panel"><div class="panel-head"><span class="eyebrow">QUESTION ' + (ex.i + 1) + ' OF ' + ex.list.length + '</span><span class="chip">' + esc(q.t) + '</span></div>' +
        (timed ? '<div class="timer-track ' + (ex.remaining <= 8 ? 'low' : '') + '" id="timerTrack"><i style="width:' + (ex.remaining / SECS_PER_Q * 100) + '%"></i></div>' : '') +
        '<p class="q" style="font-size:17px">' + esc(q.q) + '</p><div class="options">' +
        q.opts.map((o, i) => { let cls = ''; if (ex.locked) { if (o.ok) cls = 'correct'; else if (i === ex.picked) cls = 'wrong'; } return '<button class="opt ' + cls + '" data-xo="' + i + '"' + (ex.locked ? ' disabled' : '') + '>' + esc(o.t) + '</button>'; }).join('') + '</div>' +
        (ex.locked ? '<div class="explain"><b>' + (ex.picked !== null && q.opts[ex.picked].ok ? 'Correct.' : (ex.picked === null ? 'Time is up.' : 'Not quite.')) + '</b> ' + esc(q.why) + '</div><div class="btn-row" style="margin-top:14px"><button class="btn btn-primary" data-act="xnext">' + (ex.i + 1 >= ex.list.length ? 'See results' : 'Next question →') + '</button></div>' : '') +
        '</article></div>';
    if (timed && !ex.locked && !ex.timer) startExamTimer();
}
function startExamTimer() {
    stopExamTimer();
    ex.timer = setInterval(() => {
        ex.remaining--;
        const tr = $('#timerTrack');
        if (tr) { tr.firstElementChild.style.width = (Math.max(ex.remaining, 0) / SECS_PER_Q * 100) + '%'; tr.classList.toggle('low', ex.remaining <= 8); }
        if (ex.remaining <= 0) answerExam(null);
    }, 1000);
}
function answerExam(i) {
    if (ex.locked) return;
    stopExamTimer(); ex.locked = true; ex.picked = i;
    const q = ex.list[ex.i], ok = i !== null && q.opts[i].ok;
    const p = ex.per[q.t] || (ex.per[q.t] = { right: 0, wrong: 0 });
    if (ok) { ex.score++; p.right++; bump('exam'); } else { p.wrong++; ex.missed.push(BANK.find(b => b.q === q.q)); }
    recordTopic(q.t, ok); save(); renderExam();
}
function nextExam() {
    if (ex.i + 1 >= ex.list.length) { finishExam(); return; }
    ex.i++; ex.locked = false; ex.picked = null; ex.remaining = SECS_PER_Q; renderExam();
}
function finishExam() {
    stopExamTimer();
    const pct = Math.round(ex.score / ex.list.length * 100);
    ex.stage = 'result'; ex.pct = pct;
    state.examsTaken++; if (pct > state.examBest) state.examBest = pct;
    const xp = ex.score * 10 + (pct >= 80 ? 50 : 0); ex.xpGained = xp;
    save(); if (xp) addXp(xp, 'exam'); else { checkBadges(); save(); }
    renderExam();
}
function renderExamResult(host) {
    const pct = ex.pct, weak = Object.keys(ex.per).map(t => ({ t, acc: ex.per[t].right / (ex.per[t].right + ex.per[t].wrong) })).sort((a, b) => a.acc - b.acc);
    const need = weak.filter(w => w.acc < .7);
    host.innerHTML = '<div class="exam-wrap"><div class="result-grid"><article class="panel"><p class="eyebrow">RESULT</p><div class="score-ring grad">' + pct + '%</div><p>' + ex.score + ' of ' + ex.list.length + ' correct · +' + ex.xpGained + ' XP' + (pct > 0 && pct >= state.examBest ? ' · new best!' : '') + '</p>' +
        '<p style="margin-top:8px">' + (pct >= 80 ? '🏆 Excellent work, detective.' : pct >= 50 ? '👍 Solid effort. A little revision will lift this.' : '📚 Good start. Review the topics on the right and try again.') + '</p>' +
        '<div class="btn-row" style="margin-top:16px">' + (ex.missed.length ? '<button class="btn btn-primary btn-sm" data-act="xretry">Retry my mistakes (' + ex.missed.length + ')</button>' : '') + '<button class="btn btn-ghost btn-sm" data-act="xnew">New exam</button></div></article>' +
        '<article class="panel"><header class="panel-head"><h3>Topic breakdown</h3></header>' + weak.map(w => '<div class="bar-row"><span>' + esc(w.t) + '</span><div class="bar ' + (w.acc < .6 ? 'warn' : '') + '"><i style="width:' + Math.round(w.acc * 100) + '%"></i></div><b>' + Math.round(w.acc * 100) + '%</b></div>').join('') +
        (need.length ? '<h4 class="sub">Recommended revision</h4>' + need.map(w => { const v = TOPIC_VIEW[w.t] || 'cases'; return '<p style="font-size:13px;margin:6px 0">📌 <b style="color:var(--text)">' + esc(w.t) + '</b>: practise in <a href="#' + v + '">' + VIEWS[v].title + '</a></p>'; }).join('') : '<p class="empty" style="margin-top:10px">No weak topics this time. Nice!</p>') + '</article></div></div>';
}

/* =========================================================
   10. ACHIEVEMENTS
   ========================================================= */
function renderBadges() {
    $('#badgeHost').innerHTML = '<div class="section-heading"><div><p class="eyebrow">YOUR COLLECTION</p><h2>Achievements</h2><p class="lead">' + state.badges.length + ' of ' + BADGES.length + ' badges unlocked · Level ' + level() + ' ' + esc(rank()) + ' · ' + state.xp + ' XP</p></div>' +
        '<button class="btn btn-ghost btn-sm danger" data-act="reset">Reset progress</button></div><div class="badge-grid">' +
        BADGES.map(b => { const got = state.badges.includes(b.id); return '<article class="badge-card ' + (got ? 'got' : '') + '"><div class="b-ico">' + b.icon + '</div><h4>' + esc(b.name) + '</h4><p>' + esc(b.desc) + '</p><span class="chip ' + (got ? 'green' : '') + '" style="margin-top:10px">' + (got ? 'UNLOCKED' : 'LOCKED') + '</span></article>'; }).join('') + '</div>';
}

/* =========================================================
   11. GLOBAL EVENTS + START-UP
   ========================================================= */
function bindGlobal() {
    document.addEventListener('click', e => {
        const t = e.target.closest('button, [data-go], [data-case], a'); if (!t) return;
        if (t.dataset.go) { go(t.dataset.go); return; }
        if (t.dataset.case) { pendingCase = t.dataset.case; resetCaseUi(); if (current === 'cases') renderCases(); else go('cases'); return; }
        if (t.dataset.open) { openCaseId = t.dataset.open; resetCaseUi(); renderCases(); window.scrollTo(0, 0); return; }
        if (t.dataset.opt !== undefined && current === 'cases') { chooseCaseOption(+t.dataset.opt); return; }
        if (t.dataset.sl) { sn.level = t.dataset.sl; newSubnetQ(); drawSubnet(); return; }
        if (t.dataset.sa !== undefined) { submitSubnet(t.dataset.sa); return; }
        if (t.dataset.ptab) { stopAutoplay(); pr = { key: t.dataset.ptab, step: 0, fail: false, quizPick: pr.quizPick, timer: null }; renderProtocols(); return; }
        if (t.dataset.pact && t.dataset.pact !== 'fail') { protoAction(t.dataset.pact); return; }
        if (t.dataset.pq !== undefined) { protoQuiz(+t.dataset.pq); return; }
        if (t.dataset.xm) { ex.mode = t.dataset.xm; renderExam(); return; }
        if (t.dataset.xc) { ex.count = +t.dataset.xc; renderExam(); return; }
        if (t.dataset.xo !== undefined) { answerExam(+t.dataset.xo); return; }
        switch (t.dataset.act) {
            case 'back': openCaseId = null; renderCases(); break;
            case 'hint': { const c = CASES.find(x => x.id === openCaseId); if (caseUi.hints < c.hints.length) { caseUi.hints++; renderCaseRoom($('#caseHost')); } break; }
            case 'snext': newSubnetQ(); drawSubnet(); break;
            case 'xstart': startExam(shuffle(BANK).slice(0, ex.count), ex.mode); break;
            case 'xweak': {
                const weakT = Object.keys(state.topics).map(k => ({ k, acc: state.topics[k].right / Math.max(1, state.topics[k].right + state.topics[k].wrong) })).sort((a, b) => a.acc - b.acc).slice(0, 3).map(x => x.k);
                const pool = BANK.filter(b => weakT.includes(b.t)); startExam(shuffle(pool.length >= 3 ? pool : BANK).slice(0, ex.count), ex.mode); break;
            }
            case 'xnext': nextExam(); break;
            case 'xretry': startExam(shuffle(ex.missed.filter(Boolean)), 'practice'); break;
            case 'xnew': ex.stage = 'setup'; ex.mode = 'timed'; renderExam(); break;
            case 'reset': if (confirm('Reset all XP, solved cases, badges and exam scores on this device?')) { state = defaultState(); save(); lab.inited = false; sn.q = null; ex.stage = 'setup'; openCaseId = null; refreshChrome(); show('dashboard'); location.hash = 'dashboard'; } break;
        }
    });
    document.addEventListener('change', e => {
        if (e.target.dataset && e.target.dataset.pact === 'fail') { stopAutoplay(); pr.fail = e.target.checked; pr.step = 0; drawProto(); }
    });
    document.addEventListener('submit', e => {
        if (e.target.id === 'snForm') { e.preventDefault(); const v = $('#snInput').value.trim(); if (v) submitSubnet(v); }
    });
    window.addEventListener('hashchange', () => show(location.hash.slice(1)));
    window.addEventListener('resize', () => { clearTimeout(bindGlobal.t); bindGlobal.t = setTimeout(() => { if (current === 'protocols') drawProto(); }, 150); });
}

document.addEventListener('DOMContentLoaded', () => {
    bindGlobal();
    startHeroCanvas();
    refreshChrome();
    show(location.hash.slice(1) || 'dashboard');
});
