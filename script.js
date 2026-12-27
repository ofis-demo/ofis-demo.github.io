// Tek sayfa sunumu: fare tekeri, ok tuşları, parmakla kaydırma ve noktalarla
// fotoğraf slaytları arasında geçiş. Sayfa kaymaz; her slayt tam ekrandır.
(function () {
  'use strict';

  var slaytlar = Array.prototype.slice.call(document.querySelectorAll('.slayt'));
  if (!slaytlar.length) return;

  var body = document.body;
  var noktalar = Array.prototype.slice.call(document.querySelectorAll('[data-nokta]'));
  var sayi = document.getElementById('sayfa-sayi');
  var toplam = document.getElementById('sayfa-toplam');
  var duyuru = document.getElementById('duyuru');
  var aktif = 0;
  var ilk = true;
  var kilit = 0;

  body.classList.add('sunum');
  if (toplam) toplam.textContent = iki(slaytlar.length);

  function iki(n) { return (n < 10 ? '0' : '') + n; }

  function goster(i, secenek) {
    secenek = secenek || {};
    i = Math.max(0, Math.min(slaytlar.length - 1, i));
    if (!ilk && i === aktif) return;
    ilk = false;
    aktif = i;

    slaytlar.forEach(function (s, n) {
      var acik = n === i;
      s.classList.toggle('etkin', acik);
      s.setAttribute('aria-hidden', acik ? 'false' : 'true');
      try { s.inert = !acik; } catch (e) { /* eski tarayıcı */ }
    });
    noktalar.forEach(function (n, k) {
      var acik = k === i;
      n.classList.toggle('acik', acik);
      if (acik) n.setAttribute('aria-current', 'true');
      else n.removeAttribute('aria-current');
    });
    body.classList.toggle('son-slayt', i === slaytlar.length - 1);
    if (sayi) sayi.textContent = iki(i + 1);
    if (duyuru) {
      var ad = slaytlar[i].getAttribute('aria-label') || '';
      duyuru.textContent = (i + 1) + ' / ' + slaytlar.length + (ad ? ' — ' + ad : '');
    }
    if (secenek.kaydet !== false) {
      try { history.replaceState(null, '', '#slayt-' + (i + 1)); } catch (e) { /* yok */ }
    }
  }

  function ilerle(yon) {
    var simdi = Date.now();
    if (simdi < kilit) return;
    kilit = simdi + 780;
    goster(aktif + yon);
  }

  // 1) Fare tekeri: yalnızca tekerlek döndürülünce fotoğraf değişir; sayfa kaymaz.
  var birikim = 0;
  var sonTeker = 0;
  window.addEventListener('wheel', function (ev) {
    if (ev.ctrlKey) return; // tarayıcının sayfa yakınlaştırması bozulmasın
    ev.preventDefault();
    var simdi = Date.now();
    if (simdi - sonTeker > 260) birikim = 0;
    sonTeker = simdi;
    var birim = ev.deltaMode === 1 ? 33 : (ev.deltaMode === 2 ? 400 : 1);
    birikim += ev.deltaY * birim;
    if (Math.abs(birikim) < 50) return;
    var yon = birikim > 0 ? 1 : -1;
    birikim = 0;
    ilerle(yon);
  }, { passive: false });

  // 2) Klavye
  window.addEventListener('keydown', function (ev) {
    var t = ev.target;
    if (t && t.closest && t.closest('input,textarea,select')) return;
    var k = ev.key;
    if (k === 'ArrowDown' || k === 'PageDown' || k === ' ') {
      if (t && t.closest && t.closest('button,a') && k === ' ') return; // düğmeye basmak için boşluk
      ev.preventDefault(); ilerle(1);
    } else if (k === 'ArrowUp' || k === 'PageUp') {
      ev.preventDefault(); ilerle(-1);
    } else if (k === 'Home') {
      ev.preventDefault(); goster(0);
    } else if (k === 'End') {
      ev.preventDefault(); goster(slaytlar.length - 1);
    }
  });

  // 3) Dokunmatik: parmakla yukarı/aşağı kaydırma
  var basY = null;
  var basX = null;
  window.addEventListener('touchstart', function (ev) {
    if (ev.touches.length !== 1) { basY = null; return; }
    basY = ev.touches[0].clientY;
    basX = ev.touches[0].clientX;
  }, { passive: true });
  window.addEventListener('touchend', function (ev) {
    if (basY === null) return;
    var t = ev.changedTouches[0];
    var dy = basY - t.clientY;
    var dx = basX - t.clientX;
    basY = null; basX = null;
    if (Math.abs(dy) < 45 || Math.abs(dy) < Math.abs(dx)) return;
    ilerle(dy > 0 ? 1 : -1);
  }, { passive: true });

  // 4) Noktalar, düğmeler ve örnek WhatsApp notu
  document.addEventListener('click', function (ev) {
    var hedef = ev.target;
    if (!hedef || !hedef.closest) return;
    var nokta = hedef.closest('[data-nokta]');
    if (nokta) { goster(Number(nokta.getAttribute('data-nokta'))); return; }
    var git = hedef.closest('[data-git]');
    if (git) {
      if (git.tagName === 'A') ev.preventDefault();
      goster(Number(git.getAttribute('data-git')) - 1);
      return;
    }
    var wa = hedef.closest('[data-ornek-wa]');
    if (wa) {
      var not = document.getElementById('wa-not');
      if (not) { not.hidden = false; if (not.focus) not.focus({ preventScroll: true }); }
    }
  });

  // 5) Adres çubuğundaki #slayt-N ve geri/ileri düğmeleri
  function adrestenOku() {
    var m = /^#slayt-(\d+)$/.exec(location.hash || '');
    return m ? Math.max(0, Math.min(slaytlar.length - 1, Number(m[1]) - 1)) : null;
  }
  window.addEventListener('hashchange', function () {
    var h = adrestenOku();
    if (h !== null) goster(h, { kaydet: false });
  });

  // 6) Sağdaki randevu formu: alanları toplar, talebi WhatsApp mesajı olarak hazırlar
  var form = document.getElementById('randevu-form');
  if (form) {
    var tarihInput = form.querySelector('input[name="tarih"]');
    if (tarihInput) {
      var bugun = new Date();
      tarihInput.min = bugun.getFullYear() + '-' + iki(bugun.getMonth() + 1) + '-' + iki(bugun.getDate());
    }
    var formNot = document.getElementById('randevu-not');
    function formNotu(metin) {
      if (!formNot) return;
      formNot.hidden = false;
      formNot.textContent = metin;
      if (formNot.focus) formNot.focus({ preventScroll: true });
    }
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var d = new FormData(form);
      var hizmet = String(d.get('hizmet') || '').trim();
      var tarih = String(d.get('tarih') || '').trim();
      var saat = String(d.get('saat') || '').trim();
      var ad = String(d.get('ad') || '').trim();
      var tel = String(d.get('telefon') || '').trim();
      if (!hizmet || !tarih || !saat || !ad || !tel) {
        formNotu('Lütfen hizmet, tarih, saat, ad ve telefon alanlarını doldurun.');
        return;
      }
      var wa = String(form.getAttribute('data-wa') || '').replace(/\D/g, '');
      if (!wa) {
        formNotu('Bu bir örnek sayfadır. Gerçek sitede randevu talebi işletmenin WhatsApp numarasına gönderilir.');
        return;
      }
      var mesaj = 'Merhaba, randevu almak istiyorum.' +
        '\nHizmet: ' + hizmet + '\nTarih: ' + tarih + '\nSaat: ' + saat + '\nAd: ' + ad + '\nTelefon: ' + tel;
      window.open('https://wa.me/' + wa + '?text=' + encodeURIComponent(mesaj), '_blank', 'noopener');
      formNotu('WhatsApp açılıyor. Açılmazsa WhatsApp uygulamasından yazabilirsiniz.');
    });
  }

  goster(adrestenOku() || 0, { kaydet: false });
})();
