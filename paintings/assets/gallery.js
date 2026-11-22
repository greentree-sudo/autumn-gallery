/* Heo Gallery · 그림 전시회 — 계절과 빛, 마음의 풍경
   배경음악(드뷔시 달빛) · 라이트박스 · 하트(좋아요) · 스크롤 등장 */
(function () {
  "use strict";
  var doc = document;

  /* ---------------- 배경음악 ---------------- */
  var audio = doc.getElementById("bgm");
  var bgmBox = doc.getElementById("bgmBox");
  var bgmBtn = doc.getElementById("bgmBtn");
  var bgmState = doc.getElementById("bgmState");
  var bgmIcon = bgmBtn ? bgmBtn.querySelector(".bgm-icon") : null;
  var fadeT = null;
  var TARGET = 0.22;      /* 미술관 배경음 — 은은하게 */

  function bgmUI(playing) {
    if (!bgmBox) return;
    bgmBox.classList.toggle("playing", !!playing);
    if (bgmIcon) bgmIcon.textContent = playing ? "❚❚" : "▶";
    if (bgmState) bgmState.textContent = playing ? "재생 중 · 끄기" : "음악 켜기";
    if (bgmBtn) {
      bgmBtn.setAttribute("aria-pressed", playing ? "true" : "false");
      bgmBtn.setAttribute(
        "aria-label",
        (playing ? "배경 음악 끄기 — " : "배경 음악 켜기 — ") + "드뷔시 달빛"
      );
    }
  }
  function fadeTo(to) {
    if (!audio) return;
    if (fadeT) { clearInterval(fadeT); fadeT = null; }
    var step = 0.02;
    fadeT = setInterval(function () {
      var cur = audio.volume;
      var v = cur + (to > cur ? step : -step);
      if ((to > cur && v >= to) || (to < cur && v <= to)) { v = to; clearInterval(fadeT); fadeT = null; }
      try { audio.volume = Math.max(0, Math.min(1, v)); } catch (e) {}
    }, 40);
  }
  function startBgm() {
    if (!audio) return;
    try { audio.volume = 0; } catch (e) {}
    var p = audio.play();
    if (p && typeof p.then === "function") {
      p.then(function () { fadeTo(TARGET); bgmUI(true); })
       .catch(function () { bgmUI(false); if (bgmState) bgmState.textContent = "음악 켜기"; });
    } else { fadeTo(TARGET); bgmUI(true); }
  }
  function pauseBgm() {
    if (!audio) return;
    if (fadeT) { clearInterval(fadeT); fadeT = null; }
    if (!audio.paused) audio.pause();
    bgmUI(false);
  }

  if (audio) {
    audio.loop = true;
    audio.volume = TARGET;
    audio.addEventListener("play", function () { bgmUI(true); });
    audio.addEventListener("pause", function () { bgmUI(false); });
    audio.addEventListener("error", function () {
      if (bgmState) bgmState.textContent = "음악을 불러오지 못했습니다";
      bgmUI(false);
    });
    if (bgmBtn) {
      bgmBtn.addEventListener("click", function () {
        if (audio.paused) startBgm(); else pauseBgm();
      });
    }
  }
  doc.addEventListener("visibilitychange", function () {
    if (doc.hidden && audio && !audio.paused) pauseBgm();
  });

  /* ---------------- 스크롤 등장 ---------------- */
  var reveals = doc.querySelectorAll(".reveal");
  if (reveals.length) {
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
        });
      }, { rootMargin: "0px 0px -10% 0px", threshold: 0.05 });
      for (var r = 0; r < reveals.length; r++) io.observe(reveals[r]);
    } else {
      for (var r2 = 0; r2 < reveals.length; r2++) reveals[r2].classList.add("in");
    }
  }

  /* ---------------- 내비게이션 현재 위치 ---------------- */
  var navLinks = doc.querySelectorAll(".nav a[data-nav]");
  var secs = [];
  for (var n = 0; n < navLinks.length; n++) {
    var id = navLinks[n].getAttribute("data-nav");
    var el = doc.getElementById(id);
    if (el) secs.push({ key: id, el: el });
  }
  function setActive(key) {
    for (var i = 0; i < navLinks.length; i++) {
      navLinks[i].classList.toggle("active", navLinks[i].getAttribute("data-nav") === key);
    }
  }
  function syncNav() {
    if (!secs.length) return;
    var line = window.pageYOffset + window.innerHeight * 0.34;
    var key = secs[0].key;
    for (var i = 0; i < secs.length; i++) {
      var top = secs[i].el.getBoundingClientRect().top + window.pageYOffset;
      if (top - 8 <= line) key = secs[i].key;
    }
    setActive(key);
  }
  if (secs.length) {
    var navTick = false;
    window.addEventListener("scroll", function () {
      if (navTick) return;
      navTick = true;
      requestAnimationFrame(function () { navTick = false; syncNav(); });
    }, { passive: true });
    window.addEventListener("resize", syncNav);
    syncNav();
  }

  /* ---------------- 하트(좋아요) ---------------- */
  var KEY = "heo.paintings.likes.v1";
  var store = {};
  try { store = JSON.parse(window.localStorage.getItem(KEY) || "{}") || {}; } catch (e) { store = {}; }
  if (!store || typeof store !== "object") store = {};

  function likedOf(k) { return !!(store[k] && store[k].liked); }
  function countOf(k) { var s = store[k]; return s && s.count ? s.count : 0; }
  function saveStore() { try { window.localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} }
  function syncLike(k) {
    var liked = likedOf(k), c = countOf(k);
    var btns = doc.querySelectorAll('[data-like="' + k + '"]');
    for (var b = 0; b < btns.length; b++) {
      btns[b].classList.toggle("on", liked);
      btns[b].setAttribute("aria-pressed", liked ? "true" : "false");
      var h = btns[b].querySelector(".heart"); if (h) h.textContent = liked ? "♥" : "♡";
      var cn = btns[b].querySelector(".cnt"); if (cn) cn.textContent = String(c);
      var lbl = btns[b].querySelector(".lbl"); if (lbl) lbl.textContent = liked ? "좋아요" : "좋아요";
    }
  }
  function toggleLike(k) {
    var s = store[k] || { liked: false, count: 0 };
    if (s.liked) { s.liked = false; s.count = Math.max(0, (s.count || 1) - 1); }
    else { s.liked = true; s.count = (s.count || 0) + 1; }
    store[k] = s; saveStore(); syncLike(k);
  }
  doc.addEventListener("click", function (e) {
    var el = e.target;
    while (el && el !== doc.body) {
      var v = el.getAttribute && el.getAttribute("data-like");
      if (v !== null && v !== undefined && v !== "") { e.preventDefault(); toggleLike(v); return; }
      el = el.parentNode;
    }
  }, false);

  /* ---------------- 라이트박스 ---------------- */
  var lb = doc.getElementById("lb");
  if (!lb) {
    var cards0 = doc.querySelectorAll("[data-like]");
    for (var c0 = 0; c0 < cards0.length; c0++) syncLike(cards0[c0].getAttribute("data-like"));
    return;
  }
  var WORKS = window.HEO_PAINTINGS || [];
  var lbImg = doc.getElementById("lbImg");
  var lbNo = doc.getElementById("lbNo");
  var lbTitle = doc.getElementById("lbTitle");
  var lbEn = doc.getElementById("lbEn");
  var lbNote = doc.getElementById("lbNote");
  var lbCount = doc.getElementById("lbCount");
  var lbLike = doc.getElementById("lbLike");
  var lbClose = doc.getElementById("lbClose");
  var prevBtn = doc.getElementById("lbPrev");
  var nextBtn = doc.getElementById("lbNext");
  var current = 0, lastFocus = null;

  for (var n0 = 0; n0 < WORKS.length; n0++) syncLike(String(n0));

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  var pics = doc.querySelectorAll(".work .mat img");

  function paint() {
    var w = WORKS[current] || {};
    if (lbImg && pics[current]) {
      lbImg.src = pics[current].getAttribute("src");
      lbImg.alt = pics[current].getAttribute("alt") || w.alt || "";
      lbImg.width = pics[current].getAttribute("width") || 900;
      lbImg.height = pics[current].getAttribute("height") || 1200;
    }
    if (lbNo) lbNo.textContent = w.no || "";
    if (lbTitle) lbTitle.textContent = w.title || "";
    if (lbEn) lbEn.textContent = w.en || "";
    if (lbNote) lbNote.textContent = w.note || "";
    if (lbCount) lbCount.textContent = (w.no || pad(current + 1)) + " / " + pad(WORKS.length);
    if (lbLike) {
      lbLike.setAttribute("data-like", String(current));
      lbLike.setAttribute("aria-label", (w.title || "") + " 좋아요");
      syncLike(String(current));
    }
  }
  function openLb(idx) {
    if (!WORKS.length) return;
    current = Math.max(0, Math.min(WORKS.length - 1, idx));
    paint();
    lastFocus = doc.activeElement;
    lb.hidden = false;
    doc.body.classList.add("lock");
    requestAnimationFrame(function () { lb.classList.add("open"); });
    if (lbClose) lbClose.focus();
  }
  function closeLb() {
    lb.classList.remove("open");
    lb.hidden = true;
    doc.body.classList.remove("lock");
    if (lbImg) lbImg.removeAttribute("src");
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
  }
  function step(d) {
    current = (current + d + WORKS.length) % WORKS.length;
    paint();
  }

  var frames = doc.querySelectorAll(".frame");
  for (var f = 0; f < frames.length; f++) {
    frames[f].addEventListener("click", function () {
      var idx = parseInt(this.getAttribute("data-i"), 10);
      if (!isNaN(idx)) openLb(idx);
    });
  }
  if (lbClose) lbClose.addEventListener("click", function (e) { e.preventDefault(); closeLb(); });
  var lbBack = doc.getElementById("lbBack");
  if (lbBack) lbBack.addEventListener("click", closeLb);
  if (prevBtn) prevBtn.addEventListener("click", function (e) { e.preventDefault(); step(-1); });
  if (nextBtn) nextBtn.addEventListener("click", function (e) { e.preventDefault(); step(1); });

  doc.addEventListener("keydown", function (e) {
    if (lb.hidden) return;
    if (e.key === "Escape" || e.key === "Esc") { e.preventDefault(); closeLb(); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
    else if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
  });

  var tx = 0, ty = 0;
  lb.addEventListener("touchstart", function (e) {
    if (e.touches.length !== 1) return;
    tx = e.touches[0].clientX; ty = e.touches[0].clientY;
  }, { passive: true });
  lb.addEventListener("touchend", function (e) {
    if (e.changedTouches.length !== 1) return;
    var dx = e.changedTouches[0].clientX - tx;
    var dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.6) step(dx < 0 ? 1 : -1);
  }, { passive: true });

  window.heoPaintings = { open: openLb, close: closeLb, startBgm: startBgm, pauseBgm: pauseBgm };
})();
