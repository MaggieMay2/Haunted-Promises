// Haunted Promises - app.js
// Tasks 3, 7, 8, 9, 10, 11, 12, 13, 24 implemented here.

// ============================================================
// Task 7.1 — Store: all localStorage I/O under the "hp:" namespace
// ============================================================
var store = (function () {
  var NS = 'hp:';

  function key(k) { return NS + k; }

  function read(k) {
    try {
      var raw = localStorage.getItem(key(k));
      return raw === null ? null : JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  function write(k, val) {
    try {
      localStorage.setItem(key(k), JSON.stringify(val));
    } catch (e) {
      showStorageError();
    }
  }

  function remove(k) {
    try { localStorage.removeItem(key(k)); } catch (e) {}
  }

  // ── Users ──────────────────────────────────────────────────
  var USERS = [
    { id: 'ada',      name: 'Ada Okafor' },
    { id: 'chidinma', name: 'Chidinma Eze' }
  ];

  function getUsers() { return USERS; }

  function getActiveUser() {
    var id = read('activeUser');
    return USERS.find(function (u) { return u.id === id; }) || USERS[0];
  }

  function hasActiveUser() {
    return read('activeUser') !== null;
  }

  function setActiveUser(id) {
    write('activeUser', id);
  }

  function switchUser() {
    var current = getActiveUser();
    var next = USERS.find(function (u) { return u.id !== current.id; });
    setActiveUser(next.id);
  }

  // ── App clock ──────────────────────────────────────────────
  // clockOffset is a number of days added to the real today.
  function getClockOffset() {
    var val = read('clockOffset');
    return typeof val === 'number' ? val : 0;
  }

  function advanceClock() {
    write('clockOffset', getClockOffset() + 1);
    // Re-evaluate all pacts after clock advance
    _evaluateAllPacts();
    renderTopBar();
    router();
  }

  function getAppDate() {
    var d = new Date();
    d.setDate(d.getDate() + getClockOffset());
    return _isoDate(d);
  }

  function _isoDate(d) {
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var dd = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + dd;
  }

  function _addDays(isoDate, n) {
    var parts = isoDate.split('-');
    var d = new Date(+parts[0], +parts[1] - 1, +parts[2]);
    d.setDate(d.getDate() + n);
    return _isoDate(d);
  }

  // ── Pacts ──────────────────────────────────────────────────
  function getPacts() {
    return read('pacts') || [];
  }

  function getPact(id) {
    return getPacts().find(function (p) { return p.id === id; }) || null;
  }

  function savePact(pact) {
    var pacts = getPacts();
    var idx = pacts.findIndex(function (p) { return p.id === pact.id; });
    if (idx >= 0) {
      pacts[idx] = pact;
    } else {
      pacts.push(pact);
    }
    write('pacts', pacts);
  }

  // ── Ledger ─────────────────────────────────────────────────
  function getLedgerEntries() {
    return read('ledger') || [];
  }

  function saveLedgerEntry(entry) {
    var entries = getLedgerEntries();
    var idx = entries.findIndex(function (e) { return e.id === entry.id; });
    if (idx >= 0) {
      entries[idx] = entry;
    } else {
      entries.push(entry);
    }
    write('ledger', entries);
  }

  // ── First load / demo reset ────────────────────────────────
  function isFirstLoad() {
    return read('initialised') !== true;
  }

  function markInitialised() {
    write('initialised', true);
  }

  function resetDemo() {
    // Clear all hp: keys
    try {
      var toRemove = [];
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(NS) === 0) toRemove.push(k);
      }
      toRemove.forEach(function (k) { localStorage.removeItem(k); });
    } catch (e) {}
    location.reload();
  }

  // ── Internal helpers ───────────────────────────────────────
  function _evaluateAllPacts() {
    var appDate = getAppDate();
    var pacts = getPacts();
    pacts.forEach(function (pact) {
      var newStatus = window.judgement(pact, appDate);
      if (newStatus !== pact.status) {
        pact.status = newStatus;
        savePact(pact);
        // If newly broken, ensure a ledger entry exists
        if (newStatus === 'broken') {
          _ensureLedgerEntry(pact);
        }
      }
    });
  }

  function _ensureLedgerEntry(pact) {
    var entries = getLedgerEntries();
    var exists = entries.some(function (e) { return e.pactId === pact.id; });
    if (!exists) {
      saveLedgerEntry({
        id: pact.id + '-ledger',
        pactId: pact.id,
        debtorId: pact.creatorId,
        creditorId: pact.penaltyReceiver === 'partner' ? pact.partnerId : null,
        penaltyReceiver: pact.penaltyReceiver,
        amount: pact.penaltyAmount,
        paid: false
      });
    }
  }

  return {
    getUsers: getUsers,
    getActiveUser: getActiveUser,
    hasActiveUser: hasActiveUser,
    setActiveUser: setActiveUser,
    switchUser: switchUser,
    getClockOffset: getClockOffset,
    advanceClock: advanceClock,
    getAppDate: getAppDate,
    getPacts: getPacts,
    getPact: getPact,
    savePact: savePact,
    getLedgerEntries: getLedgerEntries,
    saveLedgerEntry: saveLedgerEntry,
    isFirstLoad: isFirstLoad,
    markInitialised: markInitialised,
    resetDemo: resetDemo,
    _evaluateAllPacts: _evaluateAllPacts,
    _ensureLedgerEntry: _ensureLedgerEntry,
    _isoDate: _isoDate,
    _addDays: _addDays
  };
})();

// ============================================================
// Storage error handler
// ============================================================
function showStorageError() {
  var app = document.getElementById('app');
  if (app) {
    app.innerHTML = '<p style="padding:2rem;color:#E88B9B;">Storage unavailable. Please enable cookies/localStorage and reload.</p>';
  }
}

// ============================================================
// Task 24 — Demo data initialiser (relative dates)
// ============================================================
function initDemoData() {
  if (!store.isFirstLoad()) return;

  var today = store.getAppDate();

  // Helper: build ISO date offset from today
  function daysAgo(n) { return store._addDays(today, -n); }
  function daysAhead(n) { return store._addDays(today, n); }

  // Rotating note pools for each pact type
  var writingNotes = [
    'Wrote before work ☕',
    'Got 600 words in this morning 📝',
    'Slower than usual but showed up ✍️',
    'Wrote through the tiredness 🌙',
    'Best session this week ✨',
    'Short but focused session 📖',
    'Early morning pages done 🌅'
  ];
  var readingNotes = [
    'Chapter done before bed 🌙',
    'Read over lunch 📖',
    'Finished the chapter early 🌟',
    'Quiet evening with the book 🕯️',
    'Two chapters — couldn\'t stop 😊',
    'Read on the balcony 🌿',
    'Short chapter but it counts ✅'
  ];
  var runningNotes = [
    'Laced up and went 🏃',
    'Quick jog in the evening 🌆',
    'Morning run before work 🌅',
    'Rainy day run — still did it! ☔',
    'Short but kept the streak ⚡'
  ];

  // Build an array of approved check-ins covering [start..end] inclusive.
  // Pass pendingLast=true to leave the final entry with approved:false.
  function buildCheckIns(startIso, endIso, notes, pendingLast) {
    var checkIns = [];
    var parts = startIso.split('-');
    var current = new Date(+parts[0], +parts[1] - 1, +parts[2]);
    var endParts = endIso.split('-');
    var end = new Date(+endParts[0], +endParts[1] - 1, +endParts[2]);
    var idx = 0;
    while (current <= end) {
      var note = notes ? notes[idx % notes.length] : '';
      checkIns.push({ date: store._isoDate(current), note: note, approved: true });
      current.setDate(current.getDate() + 1);
      idx++;
    }
    // Optionally mark last entry pending so the partner has something to approve
    if (pendingLast && checkIns.length > 0) {
      checkIns[checkIns.length - 1].approved = false;
    }
    return checkIns;
  }

  // Build check-ins up to (but not including) a certain date.
  // The most recent check-in is left unapproved so the partner
  // sees an Approve button immediately after Reset demo.
  function buildCheckInsUpTo(startIso, exclusiveEndIso, notes) {
    var parts = exclusiveEndIso.split('-');
    var dayBefore = new Date(+parts[0], +parts[1] - 1, +parts[2]);
    dayBefore.setDate(dayBefore.getDate() - 1);
    return buildCheckIns(startIso, store._isoDate(dayBefore), notes, true);
  }

  // ── Kept pact ────────────────────────────────────────────────────────────
  // Ada creator, Chidinma partner; 10 days ago → 2 days ago; all approved.
  var keptStart    = daysAgo(10);
  var keptDeadline = daysAgo(2);
  var keptCheckIns = buildCheckIns(keptStart, keptDeadline, readingNotes, false);
  var keptPact = {
    id: 'demo-kept',
    creatorId: 'ada',
    partnerId: 'chidinma',
    title: 'Evening Read',
    goal: 'Read one chapter every day',
    startDate: keptStart,
    deadline: keptDeadline,
    graceDays: 0,
    penaltyAmount: 2000,
    penaltyReceiver: 'partner',
    checkIns: keptCheckIns,
    status: 'kept'
  };
  // Confirm via judgement
  keptPact.status = window.judgement(keptPact, today);
  store.savePact(keptPact);

  // ── Broken pact ──────────────────────────────────────────────────────────
  // Chidinma creator, Ada partner; 8 days ago → 1 day ago; only first 2 days
  // have approved check-ins → 7 missed days, 0 grace → broken.
  var brokenStart    = daysAgo(8);
  var brokenDeadline = daysAgo(1);
  var brokenCheckIns = buildCheckIns(brokenStart, daysAgo(7), runningNotes);
  var brokenPact = {
    id: 'demo-broken',
    creatorId: 'chidinma',
    partnerId: 'ada',
    title: 'Daily Run',
    goal: 'Exercise for 20 minutes',
    startDate: brokenStart,
    deadline: brokenDeadline,
    graceDays: 0,
    penaltyAmount: 5000,
    penaltyReceiver: 'partner',
    checkIns: brokenCheckIns,
    status: 'broken'
  };
  brokenPact.status = window.judgement(brokenPact, today);
  store.savePact(brokenPact);

  // Create ledger entry for the broken pact
  store.saveLedgerEntry({
    id: 'demo-broken-ledger',
    pactId: 'demo-broken',
    debtorId: 'chidinma',
    creditorId: 'ada',
    penaltyReceiver: 'partner',
    amount: 5000,
    paid: false
  });

  // ── In-progress pact ─────────────────────────────────────────────────────
  // Ada creator, Chidinma partner; 3 days ago → 5 days ahead; check-ins for
  // all days up to (but not including) today (so today is pending).
  var inProgStart    = daysAgo(3);
  var inProgDeadline = daysAhead(5);
  var inProgCheckIns = buildCheckInsUpTo(inProgStart, today, writingNotes);
  var inProgPact = {
    id: 'demo-inprog',
    creatorId: 'ada',
    partnerId: 'chidinma',
    title: 'Morning Pages',
    goal: 'Write 500 words every morning',
    startDate: inProgStart,
    deadline: inProgDeadline,
    graceDays: 1,
    penaltyAmount: 3000,
    penaltyReceiver: 'partner',
    checkIns: inProgCheckIns,
    status: 'active'
  };
  inProgPact.status = window.judgement(inProgPact, today);
  store.savePact(inProgPact);

  store.markInitialised();
}

// ============================================================
// Task 10.0 — Moon phase + SVG renderer
// ============================================================

/**
 * moonPhase(startDate, deadlineDate, appDate)
 * Returns a value in [0, 1].
 * 1.0 = full moon (start), approaches 0 near deadline, 0 after deadline.
 */
function moonPhase(startDate, deadlineDate, appDate) {
  function parseD(s) {
    var p = s.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }
  var start = parseD(startDate);
  var end   = parseD(deadlineDate);
  var app   = parseD(appDate);

  var totalMs = end.getTime() - start.getTime();
  if (totalMs <= 0) return 1;

  var elapsed = app.getTime() - start.getTime();
  if (elapsed <= 0) return 1;
  if (elapsed >= totalMs) return 0;

  return 1 - (elapsed / totalMs);
}

/**
 * renderMoonSVG(phase, hasMistOverlay, isFlickering)
 * phase: 0–1  (1 = full, 0 = new/dark)
 * Returns a wrapper <div class="moon-svg-wrap"> containing an <svg>.
 */
function renderMoonSVG(phase, hasMistOverlay, isFlickering) {
  var wrap = document.createElement('div');
  wrap.className = 'moon-svg-wrap';
  if (isFlickering) wrap.classList.add('moon--flicker');

  var R = 36; // moon radius in px
  var size = R * 2 + 4; // SVG viewBox size with a little padding
  var cx = size / 2;
  var cy = size / 2;

  // The moon is drawn as:
  //   1. A right-facing semicircle (the illuminated right half)
  //   2. An elliptical left half whose x-radius scales with cos(phase*π)
  //      positive x-radius = lit shadow on left (gibbous); negative = dark shadow (crescent)
  //
  // phase 1 → full disc; phase 0 → near-invisible crescent.
  //
  // The shadow ellipse has x-radius = R * cos(phase * π).
  //   phase = 1 → cos(π) = -1 → ellipse flips to show full disc
  //   phase = 0.5 → cos(π/2) = 0 → straight half-moon
  //   phase → 0 → cos(0) = 1 → thin crescent
  //
  // We draw the lit area as a path:
  //   Start at top (cx, cy-R), arc right semicircle to (cx, cy+R),
  //   then arc back along ellipse of x-radius = R * |cos(phase*π)| with
  //   sweep direction depending on sign.

  var xRadius = R * Math.cos(phase * Math.PI); // negative means bulges left
  var absX = Math.abs(xRadius);
  // If xRadius < 0 we sweep the ellipse the same direction as the outer arc
  // (large-arc=0, sweep=0 for the left-going return path gives us a crescent).
  // The lit shape is always the right portion.

  var moonColor = '#E6ECFF'; // --color-moonlight
  var moonGlow  = 'rgba(230, 236, 255, 0.15)';

  // Build the SVG path for the lit face:
  // Right semicircle: top → bottom going right (sweep=1)
  // Return path: bottom → top via ellipse
  var largeArc = 0;
  var sweepReturn = xRadius >= 0 ? 0 : 1;

  var d = [
    'M', cx, cy - R,                            // top of moon
    'A', R, R, 0, 0, 1, cx, cy + R,             // right semicircle (lit right half)
    'A', absX || 0.1, R, 0, largeArc, sweepReturn, cx, cy - R  // ellipse return
  ].join(' ');

  // Dim colour for the dark disc behind the crescent
  var darkDisc = 'rgba(14, 20, 50, 0.85)';

  var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 ' + size + ' ' + size);
  svg.setAttribute('width', '80');
  svg.setAttribute('height', '80');
  svg.setAttribute('aria-hidden', 'true');

  // Dark disc background (shows the unlit portion)
  var disc = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  disc.setAttribute('cx', cx);
  disc.setAttribute('cy', cy);
  disc.setAttribute('r', R);
  disc.setAttribute('fill', darkDisc);
  svg.appendChild(disc);

  // Lit face path
  var lit = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  lit.setAttribute('d', d);
  lit.setAttribute('fill', moonColor);
  svg.appendChild(lit);

  // Soft glow ring
  var glow = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  glow.setAttribute('cx', cx);
  glow.setAttribute('cy', cy);
  glow.setAttribute('r', R);
  glow.setAttribute('fill', 'none');
  glow.setAttribute('stroke', moonGlow);
  glow.setAttribute('stroke-width', '6');
  svg.appendChild(glow);

  wrap.appendChild(svg);

  // Mist overlay
  if (hasMistOverlay) {
    var mist = document.createElement('div');
    mist.className = 'moon-mist';
    wrap.appendChild(mist);
  }

  return wrap;
}

// ============================================================
// Ghost renderer (task 12)
// ============================================================
function renderGhost() {
  var ghost = document.createElement('div');
  ghost.className = 'ghost';

  var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 48 60');
  svg.setAttribute('width', '48');
  svg.setAttribute('height', '60');
  svg.setAttribute('aria-hidden', 'true');

  // Wisp body
  var wisp = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  wisp.setAttribute('d',
    'M6,24 Q6,8 24,8 Q42,8 42,24 L42,48 Q36,42 30,48 Q24,54 18,48 Q12,42 6,48 Z'
  );
  wisp.setAttribute('fill', 'rgba(169,155,232,0.5)');
  svg.appendChild(wisp);

  // Left eye
  var eye1 = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
  eye1.setAttribute('cx', '18');
  eye1.setAttribute('cy', '26');
  eye1.setAttribute('rx', '3');
  eye1.setAttribute('ry', '4');
  eye1.setAttribute('fill', 'rgba(11,16,38,0.9)');
  svg.appendChild(eye1);

  // Right eye
  var eye2 = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
  eye2.setAttribute('cx', '30');
  eye2.setAttribute('cy', '26');
  eye2.setAttribute('rx', '3');
  eye2.setAttribute('ry', '4');
  eye2.setAttribute('fill', 'rgba(11,16,38,0.9)');
  svg.appendChild(eye2);

  ghost.appendChild(svg);
  return ghost;
}

// ============================================================
// Star SVG renderer (task 12 — Constellation)
// ============================================================
function renderStarSVG() {
  var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 48 48');
  svg.setAttribute('width', '48');
  svg.setAttribute('height', '48');
  svg.setAttribute('aria-hidden', 'true');

  var points = [];
  for (var i = 0; i < 10; i++) {
    var angle = (Math.PI / 5) * i - Math.PI / 2;
    var r = i % 2 === 0 ? 22 : 9;
    points.push(
      (24 + r * Math.cos(angle)).toFixed(2) + ',' +
      (24 + r * Math.sin(angle)).toFixed(2)
    );
  }

  var star = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
  star.setAttribute('points', points.join(' '));
  star.setAttribute('fill', '#F5D98B');
  svg.appendChild(star);
  return svg;
}

// ============================================================
// Utility — format date for display
// ============================================================
function formatDate(isoStr) {
  if (!isoStr) return '';
  var p = isoStr.split('-');
  var d = new Date(+p[0], +p[1] - 1, +p[2]);
  return d.toLocaleDateString('en-NG', { day: 'numeric', month: 'long', year: 'numeric' });
}

function formatNaira(amount) {
  if (typeof amount !== 'number') return '₦0';
  return '₦' + amount.toLocaleString('en-NG');
}

function daysBetween(isoA, isoB) {
  function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  return Math.round((parse(isoB) - parse(isoA)) / 86400000);
}

// ============================================================
// Task 7.2 — Hash router
// ============================================================
function router() {
  var hash = location.hash || '#sky';
  var app  = document.getElementById('app');
  if (!app) return;

  // Fade out
  app.classList.add('fading');

  setTimeout(function () {
    app.innerHTML = '';

    if (hash === '#sky' || hash === '') {
      renderSky();
    } else if (hash === '#make') {
      renderMakePact();
    } else if (hash === '#ledger') {
      renderLedger();
    } else if (hash.indexOf('#pact/') === 0) {
      var id = hash.slice(6);
      renderPactDetail(id);
    } else if (hash.indexOf('#certificate/') === 0) {
      var certId = hash.slice(13);
      renderCertificate(certId);
    } else {
      app.innerHTML = '<div class="not-found"><p>Page not found.</p></div>';
    }

    // Fade in
    app.classList.remove('fading');
  }, 150);
}

function navigate(hash) {
  location.hash = hash;
}

// ============================================================
// Task 8 — Top bar renderer
// ============================================================
function renderTopBar() {
  var topbar = document.getElementById('topbar');
  if (!topbar) return;

  var user = store.getActiveUser();
  var appDate = store.getAppDate();

  topbar.innerHTML = '';

  // Left
  var left = document.createElement('div');
  left.className = 'topbar-left';

  var title = document.createElement('a');
  title.className = 'topbar-title';
  title.href = '#sky';
  title.textContent = 'Haunted Promises';
  left.appendChild(title);

  var dateEl = document.createElement('span');
  dateEl.className = 'topbar-date';
  dateEl.textContent = formatDate(appDate);
  left.appendChild(dateEl);

  // Right
  var right = document.createElement('div');
  right.className = 'topbar-right';

  var userEl = document.createElement('span');
  userEl.className = 'topbar-user';
  userEl.textContent = user.name;
  right.appendChild(userEl);

  // Nav links: Sky + Ledger with active highlight
  var currentHash = location.hash || '#sky';
  function navLink(href, label) {
    var a = document.createElement('a');
    a.className = 'topbar-nav-link';
    a.href = href;
    a.textContent = label;
    // Treat '' and '#sky' as the same page
    var active = (href === '#sky')
      ? (currentHash === '#sky' || currentHash === '')
      : currentHash === href;
    if (active) a.classList.add('topbar-nav--active');
    return a;
  }

  right.appendChild(navLink('#sky', 'Sky'));

  // Ledger link with unpaid count badge
  var unpaidCount = store.getLedgerEntries().filter(function (e) { return !e.paid; }).length;
  var ledgerLink = navLink('#ledger', 'Ledger');
  ledgerLink.classList.add('topbar-ledger-link');
  if (unpaidCount > 0) {
    var badge = document.createElement('span');
    badge.className = 'topbar-ledger-badge';
    badge.textContent = unpaidCount;
    ledgerLink.appendChild(badge);
  }
  right.appendChild(ledgerLink);

  var switchBtn = document.createElement('button');
  switchBtn.className = 'btn-ghost btn-small';
  switchBtn.textContent = 'Switch user';
  switchBtn.addEventListener('click', function () {
    store.switchUser();
    renderTopBar();
    navigate('#sky');
  });
  right.appendChild(switchBtn);

  var skipBtn = document.createElement('button');
  skipBtn.className = 'btn-ghost btn-small';
  skipBtn.innerHTML = '🌙 Demo';
  skipBtn.title = 'Skip ahead 1 day';
  skipBtn.addEventListener('click', function () {
    store.advanceClock();
  });
  right.appendChild(skipBtn);

  var resetBtn = document.createElement('button');
  resetBtn.className = 'btn-ghost btn-small';
  resetBtn.textContent = 'Reset demo';
  resetBtn.addEventListener('click', function () {
    store.resetDemo();
  });
  right.appendChild(resetBtn);

  topbar.appendChild(left);
  topbar.appendChild(right);
}

// ============================================================
// Task 9 — Sky dashboard (moon card grid)
// ============================================================
function renderSky() {
  var app = document.getElementById('app');
  var appDate = store.getAppDate();
  var user = store.getActiveUser();

  // Evaluate all pacts first
  store._evaluateAllPacts();

  var allPacts = store.getPacts();

  // Filter to pacts the active user is involved in
  var myPacts = allPacts.filter(function (p) {
    return p.creatorId === user.id || p.partnerId === user.id;
  });

  var activePacts = myPacts.filter(function (p) { return p.status === 'active'; });
  var keptPacts   = myPacts.filter(function (p) { return p.status === 'kept'; });
  var brokenPacts = myPacts.filter(function (p) { return p.status === 'broken'; });

  // ── T3 — Missed check-in banner ──────────────────────────
  var missedPact = activePacts.find(function (p) {
    if (p.creatorId !== user.id) return false;
    if (appDate < p.startDate) return false;
    return !p.checkIns.some(function (ci) { return ci.date === appDate; });
  });

  if (missedPact) {
    var banner = document.createElement('div');
    banner.className = 'sky-banner';
    var bannerText = document.createTextNode('Mist is gathering… you haven\'t checked in today. ');
    banner.appendChild(bannerText);
    var bannerLink = document.createElement('a');
    bannerLink.href = '#pact/' + missedPact.id;
    bannerLink.textContent = 'Check in now';
    banner.appendChild(bannerLink);
    app.appendChild(banner);
  }

  // ── Header row ────────────────────────────────────────────
  var header = document.createElement('div');
  header.className = 'sky-header';

  var heading = document.createElement('h1');
  heading.textContent = 'The Sky';
  header.appendChild(heading);

  // Task 13 — "Make a pact" button
  var makeBtn = document.createElement('button');
  makeBtn.className = 'btn-primary';
  makeBtn.textContent = 'Make a pact';
  makeBtn.addEventListener('click', function () { navigate('#make'); });
  header.appendChild(makeBtn);

  app.appendChild(header);

  // ── Active pact moon grid ─────────────────────────────────
  if (activePacts.length === 0 && keptPacts.length === 0 && brokenPacts.length === 0) {
    var empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'No pacts yet. Make your first promise.';
    app.appendChild(empty);
  } else {
    if (activePacts.length > 0) {
      var grid = document.createElement('div');
      grid.className = 'pact-grid';

      activePacts.forEach(function (pact) {
        var card = buildMoonCard(pact, appDate);
        grid.appendChild(card);
      });

      app.appendChild(grid);
    }

    // ── Task 12 — Constellation row ───────────────────────────
    if (keptPacts.length > 0) {
      var constTitle = document.createElement('h2');
      constTitle.className = 'section-title';
      constTitle.textContent = 'Constellation';
      app.appendChild(constTitle);

      var constRow = document.createElement('div');
      constRow.className = 'constellation-row';

      keptPacts.forEach(function (pact) {
        var starWrap = document.createElement('div');
        starWrap.className = 'star-kept star-kept--clickable';
        starWrap.setAttribute('role', 'button');
        starWrap.setAttribute('tabindex', '0');
        starWrap.setAttribute('title', pact.goal);
        starWrap.appendChild(renderStarSVG());

        var label = document.createElement('span');
        label.textContent = pact.goal;
        starWrap.appendChild(label);

        starWrap.addEventListener('click', function () { navigate('#pact/' + pact.id); });
        starWrap.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate('#pact/' + pact.id); }
        });

        constRow.appendChild(starWrap);
      });

      app.appendChild(constRow);
    }

    // ── Task 12 — Mist row (broken pacts as ghosts) ──────────
    if (brokenPacts.length > 0) {
      var mistTitle = document.createElement('h2');
      mistTitle.className = 'section-title';
      mistTitle.textContent = 'Mist';
      app.appendChild(mistTitle);

      var mistRow = document.createElement('div');
      mistRow.className = 'mist-row';

      brokenPacts.forEach(function (pact) {
        var ghostWrap = renderGhost();
        ghostWrap.setAttribute('role', 'button');
        ghostWrap.setAttribute('tabindex', '0');
        ghostWrap.setAttribute('title', pact.goal);
        ghostWrap.classList.add('ghost--clickable');

        var label = document.createElement('span');
        label.textContent = pact.goal;
        ghostWrap.appendChild(label);

        ghostWrap.addEventListener('click', function () { navigate('#pact/' + pact.id); });
        ghostWrap.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate('#pact/' + pact.id); }
        });

        mistRow.appendChild(ghostWrap);
      });

      app.appendChild(mistRow);
    }
  }
}

// Build a single moon card for an active pact (tasks 9, 10, 11)
function buildMoonCard(pact, appDate) {
  var card = document.createElement('div');
  card.className = 'moon-card';
  card.addEventListener('click', function () { navigate('#pact/' + pact.id); });

  // Task 10 — moon phase SVG
  var phase = moonPhase(pact.startDate, pact.deadline, appDate);

  // Task 11 — detect missed check-in for today
  var hasMissed = !pact.checkIns.some(function (ci) {
    return ci.date === appDate;
  });
  // Only show mist/flicker if the pact has started (appDate >= startDate)
  var pactStarted = appDate >= pact.startDate;
  var showMist = pactStarted && hasMissed;

  var moonWrap = renderMoonSVG(phase, showMist, showMist);
  card.appendChild(moonWrap);

  // T2 — optional title above goal
  if (pact.title) {
    var titleEl = document.createElement('div');
    titleEl.className = 'moon-card__title';
    titleEl.textContent = pact.title;
    card.appendChild(titleEl);
  }

  var goal = document.createElement('div');
  goal.className = 'moon-card__goal';
  goal.textContent = pact.goal;
  card.appendChild(goal);

  // Partner name
  var users = store.getUsers();
  var partnerId = store.getActiveUser().id === pact.creatorId ? pact.partnerId : pact.creatorId;
  var partner = users.find(function (u) { return u.id === partnerId; });

  var meta = document.createElement('div');
  meta.className = 'moon-card__meta';
  meta.textContent = 'with ' + (partner ? partner.name : partnerId);
  card.appendChild(meta);

  // Days remaining
  var daysLeft = daysBetween(appDate, pact.deadline);
  var daysEl = document.createElement('div');
  daysEl.className = 'moon-card__days';
  if (daysLeft > 0) {
    daysEl.textContent = daysLeft + ' day' + (daysLeft !== 1 ? 's' : '') + ' left';
  } else if (daysLeft === 0) {
    daysEl.textContent = 'Last day';
  } else {
    daysEl.textContent = Math.abs(daysLeft) + ' day' + (Math.abs(daysLeft) !== 1 ? 's' : '') + ' overdue';
  }
  card.appendChild(daysEl);

  return card;
}

// ============================================================
// Task 14 & 15 — Make a Pact form + validation + submission
// ============================================================

function renderMakePact() {
  var app = document.getElementById('app');
  var user = store.getActiveUser();
  var users = store.getUsers();
  var appDate = store.getAppDate();

  // The other user is the only partner option
  var otherUser = users.find(function (u) { return u.id !== user.id; });

  var container = document.createElement('div');
  container.className = 'make-pact-page';

  var heading = document.createElement('h1');
  heading.textContent = 'Make a pact';
  container.appendChild(heading);

  var form = document.createElement('form');
  form.className = 'make-pact-form';
  form.noValidate = true;

  // Helper: build a labelled field wrapper
  function field(id, labelText, inputEl) {
    var wrap = document.createElement('div');
    wrap.className = 'form-field';

    var lbl = document.createElement('label');
    lbl.setAttribute('for', id);
    lbl.textContent = labelText;
    wrap.appendChild(lbl);

    inputEl.id = id;
    wrap.appendChild(inputEl);

    var err = document.createElement('span');
    err.className = 'form-error';
    err.id = id + '-error';
    err.setAttribute('aria-live', 'polite');
    wrap.appendChild(err);

    return wrap;
  }

  // Title (optional, max 40 chars)
  var titleInput = document.createElement('input');
  titleInput.type = 'text';
  titleInput.name = 'title';
  titleInput.maxLength = 40;
  titleInput.placeholder = 'e.g. Morning Pages';
  form.appendChild(field('title', 'Title (optional)', titleInput));

  // Goal
  var goalInput = document.createElement('input');
  goalInput.type = 'text';
  goalInput.name = 'goal';
  goalInput.placeholder = 'What do you promise to do every day?';
  form.appendChild(field('goal', 'Goal', goalInput));

  // Deadline
  var deadlineInput = document.createElement('input');
  deadlineInput.type = 'date';
  deadlineInput.name = 'deadline';
  form.appendChild(field('deadline', 'Deadline', deadlineInput));

  // Grace days
  var graceInput = document.createElement('input');
  graceInput.type = 'number';
  graceInput.name = 'graceDays';
  graceInput.min = '0';
  graceInput.step = '1';
  graceInput.placeholder = '0';
  form.appendChild(field('graceDays', 'Grace days (missed days allowed)', graceInput));

  // Partner (select — only the other user)
  var partnerSelect = document.createElement('select');
  partnerSelect.name = 'partner';
  var defaultOpt = document.createElement('option');
  defaultOpt.value = '';
  defaultOpt.textContent = '— choose a partner —';
  partnerSelect.appendChild(defaultOpt);
  if (otherUser) {
    var opt = document.createElement('option');
    opt.value = otherUser.id;
    opt.textContent = otherUser.name;
    partnerSelect.appendChild(opt);
  }
  form.appendChild(field('partner', 'Partner', partnerSelect));

  // Penalty amount
  var penaltyInput = document.createElement('input');
  penaltyInput.type = 'number';
  penaltyInput.name = 'penaltyAmount';
  penaltyInput.min = '1';
  penaltyInput.step = '1';
  penaltyInput.placeholder = 'e.g. 5000';
  form.appendChild(field('penaltyAmount', 'Penalty amount (₦)', penaltyInput));

  // Penalty receiver (radio)
  var receiverWrap = document.createElement('div');
  receiverWrap.className = 'form-field';

  var receiverLabel = document.createElement('label');
  receiverLabel.textContent = 'Penalty goes to';
  receiverWrap.appendChild(receiverLabel);

  var radioGroup = document.createElement('div');
  radioGroup.className = 'form-radio-group';

  function makeRadio(val, labelText) {
    var lbl = document.createElement('label');
    var radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'penaltyReceiver';
    radio.value = val;
    if (val === 'partner') radio.checked = true;
    lbl.appendChild(radio);
    lbl.appendChild(document.createTextNode(' ' + labelText));
    return lbl;
  }
  radioGroup.appendChild(makeRadio('partner', 'Partner'));
  radioGroup.appendChild(makeRadio('charity', 'Candlelight Fund'));
  receiverWrap.appendChild(radioGroup);

  var receiverErr = document.createElement('span');
  receiverErr.className = 'form-error';
  receiverErr.id = 'penaltyReceiver-error';
  receiverWrap.appendChild(receiverErr);

  form.appendChild(receiverWrap);

  // Submit button
  var submitBtn = document.createElement('button');
  submitBtn.type = 'submit';
  submitBtn.className = 'btn-primary';
  submitBtn.textContent = 'Seal the pact';
  form.appendChild(submitBtn);

  // ── Validation & submission ───────────────────────────────
  form.addEventListener('submit', function (e) {
    e.preventDefault();

    // Clear previous errors
    form.querySelectorAll('.form-error').forEach(function (el) { el.textContent = ''; });

    var valid = true;

    function setErr(id, msg) {
      var el = document.getElementById(id + '-error');
      if (el) el.textContent = msg;
      valid = false;
    }

    var goalVal = goalInput.value.trim();
    if (!goalVal) setErr('goal', 'Please enter a goal.');

    var deadlineVal = deadlineInput.value;
    if (!deadlineVal) {
      setErr('deadline', 'Please choose a deadline.');
    } else if (deadlineVal <= appDate) {
      setErr('deadline', 'Deadline must be after today (' + formatDate(appDate) + ').');
    }

    var graceVal = graceInput.value.trim();
    var graceNum = parseInt(graceVal, 10);
    if (graceVal === '' || isNaN(graceNum) || graceNum < 0 || graceNum !== parseFloat(graceVal)) {
      setErr('graceDays', 'Enter a whole number of 0 or more.');
    }

    var partnerVal = partnerSelect.value;
    if (!partnerVal) setErr('partner', 'Please choose a partner.');

    var penaltyVal = penaltyInput.value.trim();
    var penaltyNum = parseInt(penaltyVal, 10);
    if (penaltyVal === '' || isNaN(penaltyNum) || penaltyNum <= 0 || penaltyNum !== parseFloat(penaltyVal)) {
      setErr('penaltyAmount', 'Enter a positive whole number.');
    }

    var receiverVal = form.querySelector('input[name="penaltyReceiver"]:checked');
    if (!receiverVal) setErr('penaltyReceiver', 'Please choose where the penalty goes.');

    if (!valid) return;

    // Generate UUID with fallback
    var id;
    try {
      id = crypto.randomUUID();
    } catch (_) {
      id = 'pact-' + Date.now() + '-' + Math.floor(Math.random() * 1000000);
    }

    var newPact = {
      id: id,
      creatorId: user.id,
      partnerId: partnerVal,
      title: titleInput.value.trim().slice(0, 40),
      goal: goalVal,
      startDate: appDate,
      deadline: deadlineVal,
      graceDays: graceNum,
      penaltyAmount: penaltyNum,
      penaltyReceiver: receiverVal.value,
      checkIns: [],
      status: 'active'
    };

    store.savePact(newPact);
    navigate('#sky');
  });

  container.appendChild(form);
  app.appendChild(container);
}

// ============================================================
// Task 16, 17, 18 — Pact Detail page (detail + check-in + approve)
// ============================================================

function renderPactDetail(id) {
  var app = document.getElementById('app');
  var pact = store.getPact(id);
  if (!pact) {
    app.innerHTML = '<div class="not-found"><p>Pact not found.</p></div>';
    return;
  }

  var appDate = store.getAppDate();
  var user = store.getActiveUser();
  var users = store.getUsers();

  function userName(uid) {
    var u = users.find(function (x) { return x.id === uid; });
    return u ? u.name : uid;
  }

  var detail = document.createElement('div');
  detail.className = 'pact-detail';

  // ── Moon SVG ──────────────────────────────────────────────
  var phase = moonPhase(pact.startDate, pact.deadline, appDate);
  var hasMissed = pact.status === 'active' && !pact.checkIns.some(function (ci) {
    return ci.date === appDate;
  });
  var pactStarted = appDate >= pact.startDate;
  var moonEl = renderMoonSVG(phase, pactStarted && hasMissed, pactStarted && hasMissed);
  moonEl.style.marginBottom = '8px';
  detail.appendChild(moonEl);

  // ── Goal heading ──────────────────────────────────────────
  var goalH = document.createElement('h1');
  goalH.textContent = pact.goal;
  goalH.style.textAlign = 'center';
  detail.appendChild(goalH);

  // T2 — optional title shown beneath the goal heading
  if (pact.title) {
    var titleSubEl = document.createElement('div');
    titleSubEl.className = 'pact-detail__title';
    titleSubEl.textContent = pact.title;
    detail.appendChild(titleSubEl);
  }

  // ── Metadata grid ─────────────────────────────────────────
  var metaGrid = document.createElement('div');
  metaGrid.className = 'pact-detail__meta';

  function metaItem(label, value) {
    var item = document.createElement('div');
    item.className = 'pact-meta-item';
    var lbl = document.createElement('span');
    lbl.className = 'pact-meta-label';
    lbl.textContent = label;
    var val = document.createElement('span');
    val.className = 'pact-meta-value';
    val.textContent = value;
    item.appendChild(lbl);
    item.appendChild(val);
    return item;
  }

  metaGrid.appendChild(metaItem('Creator', userName(pact.creatorId)));
  metaGrid.appendChild(metaItem('Partner', userName(pact.partnerId)));
  metaGrid.appendChild(metaItem('Started', formatDate(pact.startDate)));
  metaGrid.appendChild(metaItem('Deadline', formatDate(pact.deadline)));
  metaGrid.appendChild(metaItem('Grace days', pact.graceDays));
  metaGrid.appendChild(metaItem('Penalty', formatNaira(pact.penaltyAmount) + (pact.penaltyReceiver === 'partner' ? ' → ' + userName(pact.partnerId) : ' → Candlelight Fund')));
  detail.appendChild(metaGrid);

  // ── T4 — Consecutive approved check-in streak ─────────────
  (function () {
    // Collect all approved check-in dates on or before appDate
    var approvedDates = pact.checkIns
      .filter(function (ci) { return ci.approved && ci.date <= appDate; })
      .map(function (ci) { return ci.date; })
      .sort(); // ascending

    if (approvedDates.length === 0) return;

    // Walk backwards from the latest approved date, counting consecutive days
    var streak = 1;
    for (var si = approvedDates.length - 1; si > 0; si--) {
      var prev = approvedDates[si - 1];
      var curr = approvedDates[si];
      // Check if prev is exactly 1 day before curr
      var pParts = prev.split('-');
      var cParts = curr.split('-');
      var pDate = new Date(+pParts[0], +pParts[1] - 1, +pParts[2]);
      var cDate = new Date(+cParts[0], +cParts[1] - 1, +cParts[2]);
      var diff = Math.round((cDate - pDate) / 86400000);
      if (diff === 1) {
        streak++;
      } else {
        break;
      }
    }

    if (streak > 0) {
      var streakBanner = document.createElement('div');
      streakBanner.className = 'streak-banner';
      streakBanner.textContent = streak + ' day' + (streak !== 1 ? 's' : '') + ' kept in a row';
      detail.appendChild(streakBanner);
    }
  })();

  // ── Task 17 — Check-in section (creator + active only) ────
  if (user.id === pact.creatorId && pact.status === 'active') {
    var checkinSection = document.createElement('div');
    checkinSection.className = 'checkin-section';
    checkinSection.style.width = '100%';

    var noteArea = document.createElement('textarea');
    noteArea.className = 'checkin-note';
    noteArea.placeholder = 'Add a note (optional)…';
    noteArea.style.width = '100%';

    var alreadyCheckedIn = pact.checkIns.some(function (ci) { return ci.date === appDate; });

    var checkinBtn = document.createElement('button');
    checkinBtn.className = 'btn-primary';
    checkinBtn.textContent = 'Check in';
    checkinBtn.style.marginTop = '8px';
    if (alreadyCheckedIn) checkinBtn.disabled = true;

    checkinBtn.addEventListener('click', function () {
      var note = noteArea.value.trim();
      var updatedPact = store.getPact(pact.id);
      updatedPact.checkIns.push({ date: appDate, note: note, approved: false });
      store.savePact(updatedPact);
      pact = updatedPact;
      checkinBtn.disabled = true;
      noteArea.value = '';
      showToast('The moon remembers.');
      rebuildCheckinList();
    });

    var noteWrap = document.createElement('div');
    noteWrap.className = 'form-field';
    var noteLbl = document.createElement('label');
    noteLbl.textContent = "Today's check-in";
    noteWrap.appendChild(noteLbl);
    noteWrap.appendChild(noteArea);
    noteWrap.appendChild(checkinBtn);
    checkinSection.appendChild(noteWrap);

    detail.appendChild(checkinSection);
  }

  // ── Check-in history ──────────────────────────────────────
  var historyTitle = document.createElement('h2');
  historyTitle.className = 'section-title';
  historyTitle.style.width = '100%';
  historyTitle.textContent = 'Check-in history';
  detail.appendChild(historyTitle);

  var listContainer = document.createElement('div');
  listContainer.id = 'checkin-list-' + pact.id;
  listContainer.style.width = '100%';
  detail.appendChild(listContainer);

  // Build (or rebuild) the check-in list
  function rebuildCheckinList() {
    var freshPact = store.getPact(pact.id);
    var list = document.createElement('div');
    list.className = 'checkin-list';

    var sorted = freshPact.checkIns.slice().sort(function (a, b) {
      return a.date < b.date ? 1 : -1; // reverse chronological
    });

    if (sorted.length === 0) {
      var noCheckins = document.createElement('p');
      noCheckins.className = 'empty-state';
      noCheckins.textContent = 'No check-ins yet.';
      list.appendChild(noCheckins);
    } else {
      sorted.forEach(function (ci) {
        var item = document.createElement('div');
        item.className = 'checkin-item' + (ci.approved ? ' checkin-item--approved' : '');

        var dateEl = document.createElement('div');
        dateEl.className = 'checkin-item__date';
        dateEl.textContent = formatDate(ci.date);
        item.appendChild(dateEl);

        var noteEl = document.createElement('div');
        noteEl.className = 'checkin-item__note';
        noteEl.textContent = ci.note || '—';
        item.appendChild(noteEl);

        var badge = document.createElement('span');
        badge.className = 'checkin-badge ' + (ci.approved ? 'checkin-badge--approved' : 'checkin-badge--pending');
        badge.textContent = ci.approved ? 'Approved' : 'Pending';
        item.appendChild(badge);

        // Task 18 — Approve button (partner only, unapproved only)
        if (user.id === pact.partnerId && !ci.approved) {
          var approveBtn = document.createElement('button');
          approveBtn.className = 'btn-ghost btn-small';
          approveBtn.textContent = 'Approve';
          approveBtn.addEventListener('click', function () {
            var latestPact = store.getPact(pact.id);
            latestPact.checkIns.forEach(function (c) {
              if (c.date === ci.date) c.approved = true;
            });
            store.savePact(latestPact);
            pact = latestPact;
            rebuildCheckinList();
          });
          item.appendChild(approveBtn);
        }

        list.appendChild(item);
      });
    }

    var container = document.getElementById('checkin-list-' + pact.id);
    if (container) {
      container.innerHTML = '';
      container.appendChild(list);
    }
  }

  // ── Task 19 — Pact Certificate button ─────────────────────
  var certBtn = document.createElement('button');
  certBtn.className = 'btn-ghost';
  certBtn.textContent = 'Pact Certificate';
  certBtn.style.marginTop = '8px';
  certBtn.style.alignSelf = 'center';
  certBtn.addEventListener('click', function () {
    navigate('#certificate/' + pact.id);
  });
  detail.appendChild(certBtn);

  // Append detail to the DOM before building the check-in list,
  // so document.getElementById can find 'checkin-list-<id>'.
  app.appendChild(detail);
  rebuildCheckinList();
}

// ============================================================
// Toast helper (used by task 17)
// ============================================================
function showToast(message) {
  var toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    toast.id = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('toast--visible');
  setTimeout(function () {
    toast.classList.remove('toast--visible');
  }, 2500);
}

// ============================================================
// Task 20.0 — Ledger page
// ============================================================
function renderLedger() {
  var app = document.getElementById('app');
  var user = store.getActiveUser();
  var users = store.getUsers();
  var allEntries = store.getLedgerEntries();

  function userName(uid) {
    if (!uid) return 'Candlelight Fund';
    var u = users.find(function (x) { return x.id === uid; });
    return u ? u.name : uid;
  }

  // Filter to entries where this user is debtor or creditor
  var myEntries = allEntries.filter(function (e) {
    return e.debtorId === user.id || e.creditorId === user.id;
  });

  var unpaidTotal = allEntries.reduce(function (sum, e) {
    return sum + (e.paid ? 0 : e.amount);
  }, 0);

  var heading = document.createElement('h1');
  heading.textContent = 'Ledger';
  app.appendChild(heading);

  var totalEl = document.createElement('div');
  totalEl.className = 'ledger-total';
  totalEl.textContent = formatNaira(unpaidTotal) + ' unpaid';
  app.appendChild(totalEl);

  // T5 — total pledged to Candlelight Fund
  var charityTotal = allEntries.reduce(function (sum, e) {
    return sum + (e.penaltyReceiver === 'charity' ? e.amount : 0);
  }, 0);
  if (charityTotal > 0) {
    var charityEl = document.createElement('div');
    charityEl.className = 'ledger-charity-total';
    charityEl.textContent = formatNaira(charityTotal) + ' pledged to Candlelight Fund';
    app.appendChild(charityEl);
  }

  if (myEntries.length === 0) {
    var empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'No ledger entries yet.';
    app.appendChild(empty);
    return;
  }

  var list = document.createElement('div');
  list.className = 'ledger-list';

  myEntries.forEach(function (entry) {
    renderLedgerEntry(entry, list, userName, totalEl, allEntries);
  });

  app.appendChild(list);
}

function computeUnpaidTotal(entries) {
  return entries.reduce(function (sum, e) { return sum + (e.paid ? 0 : e.amount); }, 0);
}

function renderLedgerEntry(entry, container, userName, totalEl, allEntries) {
  var card = document.createElement('div');
  card.className = 'ghost-card' + (entry.paid ? ' ghost-card--paid' : '');
  card.dataset.entryId = entry.id;

  var ghostEl = renderGhost();
  ghostEl.className += ' ghost-icon';
  card.appendChild(ghostEl);

  var textEl = document.createElement('div');
  textEl.className = 'ghost-card__text';

  var entryText;
  if (entry.penaltyReceiver === 'charity') {
    entryText = formatNaira(entry.amount) + ' pledged to Candlelight Fund by ' + userName(entry.debtorId);
  } else {
    entryText = userName(entry.debtorId) + ' owes ' + userName(entry.creditorId) + ' ' + formatNaira(entry.amount);
  }
  textEl.textContent = entryText;
  card.appendChild(textEl);

  if (entry.paid) {
    var restLabel = document.createElement('div');
    restLabel.className = 'ghost-rest-label';
    restLabel.textContent = 'The ghost is at rest.';
    card.appendChild(restLabel);
  } else {
    var markPaidBtn = document.createElement('button');
    markPaidBtn.className = 'btn-ghost btn-small';
    markPaidBtn.textContent = 'Mark as paid';
    markPaidBtn.addEventListener('click', function () {
      markPaidBtn.disabled = true;
      animateGhostPaid(ghostEl, function () {
        // Update store
        var updatedEntry = store.getLedgerEntries().find(function (e) { return e.id === entry.id; });
        if (updatedEntry) {
          updatedEntry.paid = true;
          store.saveLedgerEntry(updatedEntry);
        }
        // Replace card content
        card.classList.add('ghost-card--paid');
        card.innerHTML = '';

        var paidGhost = renderGhost();
        paidGhost.className += ' ghost-icon';
        card.appendChild(paidGhost);

        var paidText = document.createElement('div');
        paidText.className = 'ghost-card__text';
        paidText.textContent = entryText;
        card.appendChild(paidText);

        var restLabel = document.createElement('div');
        restLabel.className = 'ghost-rest-label';
        restLabel.textContent = 'The ghost is at rest.';
        card.appendChild(restLabel);

        // Update running total display
        var fresh = store.getLedgerEntries();
        var newTotal = computeUnpaidTotal(fresh);
        if (totalEl) totalEl.textContent = formatNaira(newTotal) + ' unpaid';

        // Update topbar ledger badge
        renderTopBar();
      });
    });
    card.appendChild(markPaidBtn);
  }

  container.appendChild(card);
}

// ============================================================
// Task 21 — Ghost paid animation
// ============================================================
function animateGhostPaid(ghostEl, onComplete) {
  var prefersReduced = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReduced) {
    onComplete();
    return;
  }

  var done = false;
  function finish() {
    if (done) return;
    done = true;
    onComplete();
  }

  ghostEl.classList.add('ghost--paid');
  ghostEl.addEventListener('transitionend', function handler() {
    ghostEl.removeEventListener('transitionend', handler);
    finish();
  });

  // Fallback: if transitionend never fires (hidden element etc.), complete after 700ms
  setTimeout(finish, 700);
}

// ============================================================
// Task 19 — Pact Certificate button (added to renderPactDetail)
// and Task 22 — Pact Certificate page renderer
// ============================================================
function renderCertificate(id) {
  var app = document.getElementById('app');
  var pact = store.getPact(id);
  if (!pact) {
    app.innerHTML = '<div class="not-found"><p>Pact not found.</p></div>';
    return;
  }

  var users = store.getUsers();
  function userName(uid) {
    var u = users.find(function (x) { return x.id === uid; });
    return u ? u.name : uid;
  }

  var durationDays = daysBetween(pact.startDate, pact.deadline) + 1;

  var cert = document.createElement('div');
  cert.className = 'certificate';

  // ── Header: moon-and-mist SVG + title ────────────────────
  var certHeader = document.createElement('div');
  certHeader.className = 'certificate-header';

  // Small inline moon SVG (decorative)
  var moonSvgWrap = renderMoonSVG(0.6, false, false);
  moonSvgWrap.querySelector('svg').setAttribute('width', '48');
  moonSvgWrap.querySelector('svg').setAttribute('height', '48');
  certHeader.appendChild(moonSvgWrap);

  var certTitleWrap = document.createElement('div');
  var certTitle = document.createElement('h1');
  certTitle.textContent = 'Pact Certificate';
  certTitleWrap.appendChild(certTitle);
  var certSubtitle = document.createElement('p');
  certSubtitle.style.fontSize = '13px';
  certSubtitle.style.color = '#555';
  certSubtitle.textContent = 'Haunted Promises — a personal accountability record';
  certTitleWrap.appendChild(certSubtitle);
  certHeader.appendChild(certTitleWrap);

  cert.appendChild(certHeader);

  // ── Parties ──────────────────────────────────────────────
  var partiesH = document.createElement('h2');
  partiesH.textContent = 'The Parties';
  partiesH.style.marginBottom = '8px';
  cert.appendChild(partiesH);

  var partiesTable = document.createElement('table');
  partiesTable.style.width = '100%';
  partiesTable.style.borderCollapse = 'collapse';
  partiesTable.style.marginBottom = '16px';

  function tableRow(label, value) {
    var tr = document.createElement('tr');
    var td1 = document.createElement('td');
    td1.style.padding = '4px 8px 4px 0';
    td1.style.fontWeight = '600';
    td1.style.width = '40%';
    td1.textContent = label;
    var td2 = document.createElement('td');
    td2.style.padding = '4px 0';
    td2.textContent = value;
    tr.appendChild(td1);
    tr.appendChild(td2);
    return tr;
  }

  partiesTable.appendChild(tableRow('Creator', userName(pact.creatorId)));
  partiesTable.appendChild(tableRow('Partner', userName(pact.partnerId)));
  cert.appendChild(partiesTable);

  // ── Pact details ─────────────────────────────────────────
  var detailsH = document.createElement('h2');
  detailsH.textContent = 'The Commitment';
  detailsH.style.marginBottom = '8px';
  cert.appendChild(detailsH);

  var detailsTable = document.createElement('table');
  detailsTable.style.width = '100%';
  detailsTable.style.borderCollapse = 'collapse';
  detailsTable.style.marginBottom = '16px';

  detailsTable.appendChild(tableRow('Goal', pact.goal));
  if (pact.title) {
    detailsTable.appendChild(tableRow('Title', pact.title));
  }
  detailsTable.appendChild(tableRow('Start date', formatDate(pact.startDate)));
  detailsTable.appendChild(tableRow('Deadline', formatDate(pact.deadline)));
  detailsTable.appendChild(tableRow('Duration', durationDays + ' day' + (durationDays !== 1 ? 's' : '')));
  detailsTable.appendChild(tableRow('Check-in frequency', 'Daily'));
  detailsTable.appendChild(tableRow('Grace days', pact.graceDays + ' day' + (pact.graceDays !== 1 ? 's' : '')));
  detailsTable.appendChild(tableRow('Penalty amount', formatNaira(pact.penaltyAmount)));
  detailsTable.appendChild(tableRow('Penalty receiver',
    pact.penaltyReceiver === 'partner' ? userName(pact.partnerId) : 'Candlelight Fund'));
  cert.appendChild(detailsTable);

  // ── Emergency clause ─────────────────────────────────────
  var clauseH = document.createElement('h2');
  clauseH.textContent = 'Emergency Clause';
  clauseH.style.marginBottom = '8px';
  cert.appendChild(clauseH);

  var clauseP = document.createElement('p');
  clauseP.style.marginBottom = '16px';
  clauseP.textContent = 'The Partner may pause or extend the pact for illness, bereavement, or hospital admission.';
  cert.appendChild(clauseP);

  // ── Signature lines ───────────────────────────────────────
  var sigRow = document.createElement('div');
  sigRow.className = 'certificate-sig-row';

  function sigLine(role, name) {
    var wrap = document.createElement('div');
    wrap.className = 'certificate-sig-line';
    wrap.textContent = name + ' (' + role + ')  ·  Date: _______________';
    return wrap;
  }

  sigRow.appendChild(sigLine('Creator', userName(pact.creatorId)));
  sigRow.appendChild(sigLine('Partner', userName(pact.partnerId)));
  cert.appendChild(sigRow);

  // ── Footer ────────────────────────────────────────────────
  var footer = document.createElement('p');
  footer.className = 'certificate-footer';
  footer.textContent = 'A personal accountability agreement, not a legally binding contract.';
  cert.appendChild(footer);

  // ── Print button ──────────────────────────────────────────
  var printBtn = document.createElement('button');
  printBtn.className = 'btn-primary no-print';
  printBtn.textContent = 'Print / Save as PDF';
  printBtn.style.marginTop = '24px';
  printBtn.addEventListener('click', function () { window.print(); });
  cert.appendChild(printBtn);

  app.appendChild(cert);
}

// ============================================================
// T7 — Welcome screen
// ============================================================
function maybeShowWelcome() {
  if (store.hasActiveUser()) return false;

  var app = document.getElementById('app');
  if (!app) return false;

  app.innerHTML = '';
  app.className = '';

  var screen = document.createElement('div');
  screen.className = 'welcome-screen';

  var heading = document.createElement('h1');
  heading.className = 'welcome-heading';
  heading.textContent = 'Who\u2019s checking in tonight?';
  screen.appendChild(heading);

  var cards = document.createElement('div');
  cards.className = 'welcome-cards';

  store.getUsers().forEach(function (user) {
    var card = document.createElement('div');
    card.className = 'user-card';
    card.setAttribute('role', 'button');
    card.setAttribute('tabindex', '0');

    // Small moon icon
    var iconWrap = renderMoonSVG(0.75, false, false);
    iconWrap.querySelector('svg').setAttribute('width', '56');
    iconWrap.querySelector('svg').setAttribute('height', '56');
    card.appendChild(iconWrap);

    var nameEl = document.createElement('div');
    nameEl.className = 'user-card__name';
    nameEl.textContent = user.name;
    card.appendChild(nameEl);

    function choose() {
      store.setActiveUser(user.id);
      renderTopBar();
      // navigate('#sky'), but if already on #sky the hashchange won't fire
      if (location.hash === '#sky' || location.hash === '') {
        document.getElementById('app').innerHTML = '';
        renderSky();
      } else {
        navigate('#sky');
      }
    }

    card.addEventListener('click', choose);
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(); }
    });

    cards.appendChild(card);
  });

  screen.appendChild(cards);
  app.appendChild(screen);
  return true;
}

// ============================================================
// Bootstrap
// ============================================================
document.addEventListener('DOMContentLoaded', function () {
  // Task 3: Ambient star-field and fog layer
  var STAR_COUNT = 40;
  for (var i = 0; i < STAR_COUNT; i++) {
    var star = document.createElement('span');
    star.className = 'star';
    star.style.top  = Math.random() * 100 + 'vh';
    star.style.left = Math.random() * 100 + 'vw';
    star.style.animationDelay    = (Math.random() * 3).toFixed(2) + 's';
    star.style.animationDuration = (2.5 + Math.random() * 1.5).toFixed(2) + 's';
    document.body.appendChild(star);
  }

  var fog = document.createElement('div');
  fog.className = 'fog-layer';
  document.body.appendChild(fog);

  // Task 24: seed demo data on first load
  initDemoData();

  // T7: show welcome screen if no user chosen yet
  if (maybeShowWelcome()) return;

  // Task 8: render top bar
  renderTopBar();

  // Task 7.2: initial route
  router();
});

// Task 7.2: listen for hash changes
window.addEventListener('hashchange', function () {
  renderTopBar();
  router();
});
