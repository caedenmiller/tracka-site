/* CREATOR PAGES: the one thing the bar does. A press on the code puts it on the clipboard, so it can be pasted at
   sign up, and says so for a moment. The page says everything without this. Counted as web_code_copied (track.js). */
(function () {
  'use strict';
  var code = document.getElementById('code');
  if (!code || code.tagName !== 'BUTTON') return;
  var word = code.querySelector('b').textContent.trim(), was = code.innerHTML, back = 0, counted = false;
  function copy() {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(word).catch(old);
    return Promise.resolve(old());
  }
  // In-app browsers without the clipboard: a hidden field and the old command.
  function old() {
    var t = document.createElement('textarea');
    t.value = word; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
    document.body.appendChild(t); t.select(); t.setSelectionRange(0, word.length);
    var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(t);
    if (!ok) throw new Error('no clipboard');
  }
  code.addEventListener('click', function () {
    Promise.resolve().then(copy).then(function () {
      clearTimeout(back);
      if (!code.hasAttribute('data-done')) code.style.minWidth = code.offsetWidth + 'px';
      code.setAttribute('data-done', '');
      code.innerHTML = '<b></b> copied<i class="k-i k-i-check" aria-hidden="true"></i>';
      code.firstChild.textContent = word;
      back = setTimeout(function () { code.removeAttribute('data-done'); code.innerHTML = was; code.style.minWidth = ''; }, 1800);
      if (!counted && window.tvTrack && !/[?&]preview_(tiktok|android)=1(&|$)/.test(location.search)) {
        counted = true;
        var ct = /[?&]ct=([^&]+)/.exec((document.querySelector('.get') || {}).href || '');
        try { window.tvTrack('web_code_copied', { ct: ct ? ct[1] : null }); } catch (e) {}
      }
    }).catch(function () { /* nothing to say: the code is still there to read */ });
  });
})();
