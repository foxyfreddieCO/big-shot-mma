/* =========================================================================
   BIG SHOT MMA — EDITABLE UI & MENU STRINGS OVERRIDES
   Managed by Big Shot MMA Studio.
   ========================================================================= */
window.BSMMA_STRINGS = {
  "pageTitle": "Big Shot MMA",
  "mainMenu": {}
};

(function () {
  function applyStrings() {
    var st = window.BSMMA_STRINGS;
    if (!st) return;
    if (st.pageTitle) document.title = st.pageTitle;
    var mm = st.mainMenu || {};
    var map = [
      ['btn-nav-fight-now', mm.fightNowTitle, mm.fightNowDesc],
      ['btn-nav-story',     mm.storyTitle,    mm.storyDesc],
      ['btn-nav-modes',     mm.modesTitle,    mm.modesDesc],
      ['btn-nav-settings',  mm.settingsTitle, mm.settingsDesc]
    ];
    map.forEach(function (row) {
      var btn = document.getElementById(row[0]);
      if (!btn) return;
      if (row[1]) btn.setAttribute('data-mm-title', row[1]);
      var desc = btn.querySelector('.mm-item-desc');
      if (desc && row[2]) desc.textContent = row[2];
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', applyStrings);
  else applyStrings();
})();
