/* 駅へ移るときの幕。トップで駅の案内を押すと、駅名の幕が出てからページを移り、着いたページで幕が開く。
   トップ側: __tlVeil.depart(駅, 移る処理) / 着いた側: このファイルを読むだけ (data-arrive="off" なら何もしない) */
(function () {
  var KEY = 'tl-arrive', me = document.currentScript;
  function el(tag, css, text) { var e = document.createElement(tag); e.style.cssText = css; if (text != null) e.textContent = text; return e; }
  function make(info, shown) {
    var c = /^#[0-9A-Fa-f]{6}$/.test(info.color) ? info.color : '#4FB3FF';
    var v = el('div', 'position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:24px;background:#050914;color:#F2F8FF;text-align:center;pointer-events:none;transition:opacity .55s ease;opacity:' + (shown ? 1 : 0) + ';font-family:"Zen Maru Gothic",-apple-system,"Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif');
    v.id = 'tl-veil'; v.setAttribute('aria-hidden', 'true');
    var box = el('div', 'transition:transform .9s cubic-bezier(.2,.8,.2,1);transform:scale(' + (shown ? 1 : .82) + ')');
    box.appendChild(el('div', 'width:116px;height:116px;margin:0 auto 20px;border-radius:50%;border:2px solid ' + c + ';box-shadow:0 0 44px ' + c + ',inset 0 0 28px ' + c + ';display:grid;place-items:center;font:800 42px/1 Outfit,-apple-system,sans-serif;color:' + c, String(info.no || '').slice(0, 3)));
    box.appendChild(el('div', 'font:800 12px/1 Outfit,-apple-system,sans-serif;letter-spacing:.28em;color:' + c, 'STATION'));
    box.appendChild(el('div', 'margin-top:10px;font-size:24px;font-weight:900;line-height:1.4', String(info.name || '').slice(0, 40)));
    v.appendChild(box); v._box = box; return v;
  }
  function clear() { var v = document.getElementById('tl-veil'); if (v) v.remove(); }
  window.__tlVeil = {
    depart: function (info, done) {
      try { sessionStorage.setItem(KEY, JSON.stringify({ no: info.no, name: info.name, color: info.color, t: Date.now() })); } catch (e) {}
      clear(); var v = make(info, false); document.body.appendChild(v);
      requestAnimationFrame(function () { requestAnimationFrame(function () { v.style.opacity = 1; v._box.style.transform = 'none'; }); });
      setTimeout(done, 700);
    },
    clear: clear
  };
  if (me && me.getAttribute('data-arrive') === 'off') return;
  var info = null;
  try { info = JSON.parse(sessionStorage.getItem(KEY)); sessionStorage.removeItem(KEY); } catch (e) {}
  if (!info || !(Date.now() - info.t < 8000) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var v = make(info, true); document.documentElement.appendChild(v);
  var opened = false;
  function open() { if (opened) return; opened = true; v.style.opacity = 0; v._box.style.transform = 'scale(1.14)'; setTimeout(function () { v.remove(); }, 650); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(open, 420); }); else setTimeout(open, 420);
  setTimeout(open, 2500); // 読み込みが遅くても、幕は必ず開ける
})();
