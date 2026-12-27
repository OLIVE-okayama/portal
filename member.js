/* 参画機関限定ページの入口。合言葉が合えば member.html を表示する。
   ※ 画面上の目隠しであり、暗号化はしていません。機密情報は載せないでください。 */
(function(){
  var KEY = 'olive-member-ok';
  var WORD = 'OLIVE2026';
  function norm(v){ v = String(v || ''); if(v.normalize) v = v.normalize('NFKC'); return v.replace(/\s+/g, '').toUpperCase(); }
  function isOk(){ try{ return sessionStorage.getItem(KEY) === '1'; }catch(e){ return false; } }
  function remember(){ try{ sessionStorage.setItem(KEY, '1'); }catch(e){} }

  var body = document.getElementById('memberBody');
  var gate = document.getElementById('memberGate');
  function open(){
    if(body){ body.hidden = false; if(gate) gate.hidden = true; window.scrollTo(0, 0); }
    else { location.href = 'member.html'; }
  }
  if(body && isOk()){ body.hidden = false; if(gate) gate.hidden = true; }

  Array.prototype.forEach.call(document.querySelectorAll('.mgate'), function(box){
    var start = box.querySelector('.mgate-start');
    var form = box.querySelector('.mgate-form');
    var input = box.querySelector('.mgate-input');
    var msg = box.querySelector('.mgate-msg');
    if(!form || !input) return;
    if(start){
      start.addEventListener('click', function(){
        if(isOk()){ open(); return; }
        start.hidden = true; form.hidden = false; input.focus();
      });
    }
    form.addEventListener('submit', function(ev){
      ev.preventDefault();
      if(norm(input.value) === WORD){ remember(); if(msg) msg.textContent = ''; open(); }
      else {
        if(msg) msg.textContent = 'パスワードが違います。もう一度お試しください。';
        input.value = ''; input.focus();
        box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
      }
    });
  });

  var out = document.getElementById('memberLogout');
  if(out) out.addEventListener('click', function(){ try{ sessionStorage.removeItem(KEY); }catch(e){} location.href = 'stakeholders.html#member'; });
})();
