// Haunted Promises — judgement.test.js
// No import, no export. Assumes window.judgement is already defined.
// Populates window.testResults = [{ name, passed, error? }]

window.testResults = [];

(function runTests() {

  function test(name, fn) {
    try {
      fn();
      window.testResults.push({ name: name, passed: true });
    } catch (err) {
      window.testResults.push({ name: name, passed: false, error: err.message || String(err) });
    }
  }

  function assert(condition, message) {
    if (!condition) {
      throw new Error(message || 'Assertion failed');
    }
  }

  function assertEqual(actual, expected, message) {
    if (actual !== expected) {
      throw new Error(
        (message || 'Expected ' + JSON.stringify(expected) + ' but got ' + JSON.stringify(actual))
      );
    }
  }

  // Helper: build a pact with approved check-ins for every day in [startDate, deadline]
  function allApprovedCheckIns(startDate, deadline) {
    var checkIns = [];
    var current = new Date(
      parseInt(startDate.slice(0, 4), 10),
      parseInt(startDate.slice(5, 7), 10) - 1,
      parseInt(startDate.slice(8, 10), 10)
    );
    var end = new Date(
      parseInt(deadline.slice(0, 4), 10),
      parseInt(deadline.slice(5, 7), 10) - 1,
      parseInt(deadline.slice(8, 10), 10)
    );
    while (current <= end) {
      var y = current.getFullYear();
      var m = String(current.getMonth() + 1).padStart(2, '0');
      var d = String(current.getDate()).padStart(2, '0');
      checkIns.push({ date: y + '-' + m + '-' + d, approved: true });
      current.setDate(current.getDate() + 1);
    }
    return checkIns;
  }

  // ── Test 1: Evaluation date equals the deadline → 'active' ────────────────
  test('Evaluation date equals the deadline → active', function () {
    var pact = {
      startDate: '2025-01-01',
      deadline:  '2025-01-10',
      graceDays: 2,
      checkIns:  []
    };
    assertEqual(window.judgement(pact, '2025-01-10'), 'active',
      'On the deadline day itself, pact should be active');
  });

  // ── Test 2: Evaluation date equals the start date → 'active' ──────────────
  test('Evaluation date equals the start date → active', function () {
    var pact = {
      startDate: '2025-03-05',
      deadline:  '2025-03-15',
      graceDays: 0,
      checkIns:  []
    };
    assertEqual(window.judgement(pact, '2025-03-05'), 'active',
      'On the start day, pact should be active');
  });

  // ── Test 3: Missed days equal grace days exactly (post-deadline) → 'kept' ──
  test('Missed days equal grace days exactly (post-deadline) → kept', function () {
    // 5-day pact, graceDays = 2, 2 missed days (3 approved)
    var pact = {
      startDate: '2025-02-01',
      deadline:  '2025-02-05',
      graceDays: 2,
      checkIns: [
        { date: '2025-02-01', approved: true },
        { date: '2025-02-02', approved: true },
        { date: '2025-02-03', approved: true }
        // Feb 4 and Feb 5 not checked in → 2 missed
      ]
    };
    assertEqual(window.judgement(pact, '2025-02-06'), 'kept',
      'Missed days equal to grace days should be kept');
  });

  // ── Test 4: Missed days less than grace days (post-deadline) → 'kept' ──────
  test('Missed days less than grace days (post-deadline) → kept', function () {
    // 5-day pact, graceDays = 3, 1 missed day
    var pact = {
      startDate: '2025-02-01',
      deadline:  '2025-02-05',
      graceDays: 3,
      checkIns: [
        { date: '2025-02-01', approved: true },
        { date: '2025-02-02', approved: true },
        { date: '2025-02-03', approved: true },
        { date: '2025-02-04', approved: true }
        // Feb 5 missing → 1 missed
      ]
    };
    assertEqual(window.judgement(pact, '2025-02-07'), 'kept',
      'Missed days less than grace days should be kept');
  });

  // ── Test 5: Missed days exceed grace days (post-deadline) → 'broken' ───────
  test('Missed days exceed grace days (post-deadline) → broken', function () {
    // 5-day pact, graceDays = 1, 3 missed days
    var pact = {
      startDate: '2025-02-01',
      deadline:  '2025-02-05',
      graceDays: 1,
      checkIns: [
        { date: '2025-02-01', approved: true },
        { date: '2025-02-02', approved: true }
        // Feb 3, 4, 5 missing → 3 missed
      ]
    };
    assertEqual(window.judgement(pact, '2025-02-06'), 'broken',
      'Missed days exceeding grace days should be broken');
  });

  // ── Test 6: 0 grace days, 0 missed days (all check-ins approved) → 'kept' ──
  test('0 grace days, 0 missed days (all approved) → kept', function () {
    var pact = {
      startDate: '2025-04-01',
      deadline:  '2025-04-03',
      graceDays: 0,
      checkIns: allApprovedCheckIns('2025-04-01', '2025-04-03')
    };
    assertEqual(window.judgement(pact, '2025-04-04'), 'kept',
      'All days approved with 0 grace days should be kept');
  });

  // ── Test 7: 0 grace days, 1 missed day → 'broken' ─────────────────────────
  test('0 grace days, 1 missed day → broken', function () {
    var pact = {
      startDate: '2025-04-01',
      deadline:  '2025-04-03',
      graceDays: 0,
      checkIns: [
        { date: '2025-04-01', approved: true },
        { date: '2025-04-02', approved: true }
        // Apr 3 missing → 1 missed, 0 grace → broken
      ]
    };
    assertEqual(window.judgement(pact, '2025-04-04'), 'broken',
      '0 grace days with 1 missed day should be broken');
  });

  // ── Test 8: Single-day pact (start == deadline), no check-in, day after → 'broken' ──
  test('Single-day pact, no check-in, evaluated the day after → broken', function () {
    var pact = {
      startDate: '2025-05-10',
      deadline:  '2025-05-10',
      graceDays: 0,
      checkIns:  []
    };
    assertEqual(window.judgement(pact, '2025-05-11'), 'broken',
      'Single-day pact with no check-in should be broken the day after');
  });

  // ── Test 9: Unapproved check-ins only, 0 grace days → 'broken' ────────────
  test('Unapproved check-ins only, 0 grace days → broken', function () {
    var pact = {
      startDate: '2025-06-01',
      deadline:  '2025-06-03',
      graceDays: 0,
      checkIns: [
        { date: '2025-06-01', approved: false },
        { date: '2025-06-02', approved: false },
        { date: '2025-06-03', approved: false }
      ]
    };
    assertEqual(window.judgement(pact, '2025-06-04'), 'broken',
      'Unapproved check-ins should count as missed days');
  });

  // ── Test 10: Evaluation date far in the future; all check-ins approved → 'kept' ──
  test('Evaluation far in the future, all check-ins approved → kept', function () {
    var pact = {
      startDate: '2025-07-01',
      deadline:  '2025-07-05',
      graceDays: 0,
      checkIns: allApprovedCheckIns('2025-07-01', '2025-07-05')
    };
    assertEqual(window.judgement(pact, '2026-01-01'), 'kept',
      'All days approved, even when evaluation is far in the future, should be kept');
  });

})();
