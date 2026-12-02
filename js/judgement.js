// Haunted Promises - judgement.js
// Pure judgement function: no imports, no exports, attaches to window.

window.judgement = (function () {

  // Private helpers — not global, not exported.

  /**
   * Parse an ISO date string "YYYY-MM-DD" into a local midnight Date.
   * Returns null if the string is missing or invalid.
   */
  var _parseISODate = function (str) {
    if (!str || typeof str !== 'string') return null;
    var parts = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!parts) return null;
    var d = new Date(
      parseInt(parts[1], 10),
      parseInt(parts[2], 10) - 1,
      parseInt(parts[3], 10)
    );
    // Verify the date is valid (e.g. not Feb 30)
    if (
      d.getFullYear()  !== parseInt(parts[1], 10) ||
      d.getMonth()     !== parseInt(parts[2], 10) - 1 ||
      d.getDate()      !== parseInt(parts[3], 10)
    ) return null;
    return d;
  };

  /**
   * Render a Date as an ISO date string "YYYY-MM-DD" (local time).
   */
  var _isoDateString = function (date) {
    var y  = date.getFullYear();
    var m  = String(date.getMonth() + 1).padStart(2, '0');
    var d  = String(date.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  };

  /**
   * judgement(pact, evaluationDate)
   *
   * pact: {
   *   startDate:    "YYYY-MM-DD",
   *   deadline:     "YYYY-MM-DD",
   *   graceDays:    number (non-negative integer),
   *   checkIns:     [{ date: "YYYY-MM-DD", approved: boolean }, ...]
   * }
   * evaluationDate: "YYYY-MM-DD"
   *
   * Returns: 'active' | 'kept' | 'broken'
   */
  return function judgement(pact, evaluationDate) {
    var evalDate     = _parseISODate(evaluationDate);
    var deadlineDate = _parseISODate(pact.deadline);
    var startDate    = _parseISODate(pact.startDate);

    // If evaluationDate is on or before the deadline, the pact is still active.
    if (evalDate <= deadlineDate) {
      return 'active';
    }

    // Build a set of dates that have an approved check-in.
    var approvedSet = {};
    var checkIns = pact.checkIns || [];
    for (var i = 0; i < checkIns.length; i++) {
      if (checkIns[i].approved) {
        approvedSet[checkIns[i].date] = true;
      }
    }

    // Count days in [startDate, deadline] with no approved check-in.
    var missedDays = 0;
    var current = new Date(startDate.getTime());
    while (current <= deadlineDate) {
      var key = _isoDateString(current);
      if (!approvedSet[key]) {
        missedDays++;
      }
      current.setDate(current.getDate() + 1);
    }

    var graceDays = typeof pact.graceDays === 'number' ? pact.graceDays : 0;

    return missedDays <= graceDays ? 'kept' : 'broken';
  };

})();
