(function () {
  var script = document.currentScript;
  var excludeSessionId = script.getAttribute('data-exclude-session-id') || '';
  var form = document.getElementById('session-form');
  if (!form) return;

  var startAt = document.getElementById('startAt');
  var endAt = document.getElementById('endAt');
  var fieldset = document.getElementById('targetGroups-fieldset');
  var warningBox = document.getElementById('conflict-warning');
  var timer = null;

  function getSelectedTargetGroupIds() {
    return Array.prototype.slice
      .call(fieldset.querySelectorAll('input[type=checkbox]:checked'))
      .map(function (el) { return el.value; });
  }

  function checkConflicts() {
    if (!startAt.value || !endAt.value) return;
    var params = new URLSearchParams();
    params.set('startAt', new Date(startAt.value).toISOString());
    params.set('endAt', new Date(endAt.value).toISOString());
    if (excludeSessionId) params.set('excludeSessionId', excludeSessionId);
    getSelectedTargetGroupIds().forEach(function (id) { params.append('targetGroupIds', id); });

    fetch('/api/sessions/conflicts?' + params.toString())
      .then(function (res) { return res.json(); })
      .then(function (data) {
        if (!data.conflicts || !data.conflicts.length) {
          warningBox.style.display = 'none';
          warningBox.innerHTML = '';
          return;
        }
        var items = data.conflicts
          .map(function (c) {
            return '<li>' + c.name + ' (' + new Date(c.startAt).toLocaleString('lv-LV') + ') — kopīgas mērķgrupas: ' + c.sharedGroupNames.join(', ') + '</li>';
          })
          .join('');
        warningBox.innerHTML = '<strong>Brīdinājums — konstatēta iespējama pārklāšanās:</strong><ul>' + items + '</ul>';
        warningBox.style.display = 'block';
      })
      .catch(function () {});
  }

  function scheduleCheck() {
    clearTimeout(timer);
    timer = setTimeout(checkConflicts, 300);
  }

  [startAt, endAt].forEach(function (el) { el.addEventListener('change', scheduleCheck); });
  fieldset.addEventListener('change', scheduleCheck);
})();
