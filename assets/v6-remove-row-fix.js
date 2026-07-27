(function () {
  'use strict';

  function isRemoveButton(target) {
    return target && target.closest && target.closest(
      'button.remove, button.stable-remove, button.glossary-remove, [data-action="remove-row"]'
    );
  }

  function signalChange(container) {
    try {
      container.dispatchEvent(new Event('input', { bubbles: true }));
      container.dispatchEvent(new Event('change', { bubbles: true }));
      document.dispatchEvent(new CustomEvent('tmax-row-removed'));
      if (window.TMAX_V4 && typeof window.TMAX_V4.flush === 'function') {
        Promise.resolve(window.TMAX_V4.flush()).catch(function () {});
      }
      ['refresh', 'updateProgress', 'refreshProgress'].forEach(function (name) {
        try { if (typeof window[name] === 'function') window[name](); } catch (_) {}
      });
    } catch (_) {}
  }

  // Capture-phase delegation also works for rows restored from saved HTML.
  document.addEventListener('click', function (event) {
    const button = isRemoveButton(event.target);
    if (!button) return;

    const row = button.closest('tr');
    const item = row || button.closest('.record, .item, .entry, .card-row, li');
    if (!item) return;

    event.preventDefault();
    event.stopImmediatePropagation();

    const parent = item.parentElement || document.body;
    item.remove();
    signalChange(parent);
  }, true);

  // Prevent floating print controls from covering the right-side Action column.
  function adjustFloatingControls() {
    document.querySelectorAll('.plot-fab').forEach(function (button) {
      button.style.left = '18px';
      button.style.right = 'auto';
      button.style.maxWidth = '240px';
      button.style.zIndex = '8000';
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', adjustFloatingControls, { once: true });
  } else {
    adjustFloatingControls();
  }
})();
