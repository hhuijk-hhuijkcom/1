/* ===== 元旦新年 · 交互与动画 =====
 * 纯原生 JS，无依赖。
 * - 星空 + 雪花背景
 * - 烟花粒子（自动 + 点击发射）
 * - 倒计时与祝福语
 */
(function () {
  "use strict";

  /* ---------- 配置 ---------- */
  var TARGET_YEAR = 2027;
  var TARGET = new Date(TARGET_YEAR, 0, 1, 0, 0, 0); // 2027-01-01 00:00:00 本地时间

  var WISHES = [
    "愿新的一年，所求皆如愿，所行化坦途。",
    "岁岁常欢愉，年年皆胜意。",
    "元旦快乐，万事顺遂，前程似锦！",
    "新年新气象，愿你眼里有光，心中有梦。",
    "山河远阔，人间烟火，愿你所愿成真。",
    "旧岁已展千重锦，新年再进百尺竿。"
  ];

  var PALETTE = [
    "#ffd76e", "#ffb02e", "#ff5e7e", "#ff8fab",
    "#7ee8fa", "#8bd3ff", "#c08bff", "#fff7d6"
  ];

  var reducedMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 画布初始化 ---------- */
  var bgCanvas = document.getElementById("bg-canvas");
  var fxCanvas = document.getElementById("fx-canvas");
  var bgCtx = bgCanvas.getContext("2d");
  var fxCtx = fxCanvas.getContext("2d");

  var W = 0, H = 0, DPR = 1;
  var stars = [];
  var snowflakes = [];

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    [bgCanvas, fxCanvas].forEach(function (c) {
      c.width = Math.floor(W * DPR);
      c.height = Math.floor(H * DPR);
      c.style.width = W + "px";
      c.style.height = H + "px";
    });
    bgCtx.setTransform(DPR, 0, 0, DPR, 0, 0);
    fxCtx.setTransform(DPR, 0, 0, DPR, 0, 0);
    buildStars();
    buildSnow();
  }

  function rand(min, max) { return min + Math.random() * (max - min); }

  function buildStars() {
    stars = [];
    var count = Math.round((W * H) / 9000);
    count = Math.max(60, Math.min(count, 260));
    for (var i = 0; i < count; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H * 0.92,
        r: rand(0.4, 1.7),
        base: rand(0.25, 0.9),
        speed: rand(0.4, 1.6),
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  function buildSnow() {
    snowflakes = [];
    if (reducedMotion) return;
    var count = Math.round(W / 26);
    count = Math.max(30, Math.min(count, 110));
    for (var i = 0; i < count; i++) {
      snowflakes.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: rand(1, 3.4),
        vy: rand(0.35, 1.2),
        drift: rand(-0.4, 0.4),
        phase: Math.random() * Math.PI * 2,
        alpha: rand(0.3, 0.85)
      });
    }
  }

  /* ---------- 烟花 ---------- */
  var rockets = [];
  var particles = [];

  function launchRocket(targetX, targetY) {
    var x = targetX != null ? targetX : rand(W * 0.15, W * 0.85);
    var ty = targetY != null ? targetY : rand(H * 0.12, H * 0.5);
    var color = PALETTE[(Math.random() * PALETTE.length) | 0];
    rockets.push({
      x: x,
      y: H + 10,
      tx: x + rand(-40, 40),
      ty: ty,
      vy: rand(-13, -9.5),
      color: color,
      trail: []
    });
  }

  function explode(x, y, color) {
    var hue = color;
    var count = 60 + Math.floor(Math.random() * 60);
    var ring = Math.random() < 0.45;
    var speed = rand(2.2, 5.2);
    for (var i = 0; i < count; i++) {
      var ang = (Math.PI * 2 * i) / count + rand(-0.05, 0.05);
      var sp = ring ? speed : rand(1.2, speed + 1.5);
      var c = Math.random() < 0.72 ? hue : PALETTE[(Math.random() * PALETTE.length) | 0];
      particles.push({
        x: x, y: y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        life: 1,
        decay: rand(0.008, 0.018),
        color: c,
        size: rand(1, 2.6),
        glimmer: Math.random() < 0.35
      });
    }
    // 闪白中心
    for (var k = 0; k < 14; k++) {
      particles.push({
        x: x, y: y,
        vx: rand(-1.4, 1.4),
        vy: rand(-1.4, 1.4),
        life: 1, decay: rand(0.02, 0.04),
        color: "#ffffff", size: rand(1, 2), glimmer: false
      });
    }
  }

  function updateFireworks() {
    // 拖尾：仅擦除烟花层已有像素，不影响下方星空
    fxCtx.globalCompositeOperation = "destination-out";
    fxCtx.fillStyle = "rgba(0,0,0,0.16)";
    fxCtx.fillRect(0, 0, W, H);
    fxCtx.globalCompositeOperation = "lighter";

    // 火箭
    for (var i = rockets.length - 1; i >= 0; i--) {
      var r = rockets[i];
      r.y += r.vy;
      r.x += (r.tx - r.x) * 0.012;
      // 尾焰
      fxCtx.beginPath();
      fxCtx.fillStyle = r.color;
      fxCtx.globalAlpha = 0.9;
      fxCtx.arc(r.x, r.y, 1.8, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.globalAlpha = 1;
      if (r.y <= r.ty || r.vy > -1) {
        explode(r.x, r.y, r.color);
        rockets.splice(i, 1);
      }
    }

    // 粒子
    for (var j = particles.length - 1; j >= 0; j--) {
      var p = particles[j];
      p.vy += 0.045;        // 重力
      p.vx *= 0.985;
      p.vy *= 0.985;
      p.x += p.vx;
      p.y += p.vy;
      p.life -= p.decay;
      if (p.life <= 0) {
        particles.splice(j, 1);
        continue;
      }
      fxCtx.globalAlpha = Math.max(p.life, 0) * (p.glimmer ? (0.5 + 0.5 * Math.random()) : 1);
      fxCtx.fillStyle = p.color;
      fxCtx.beginPath();
      fxCtx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      fxCtx.fill();
    }
    fxCtx.globalAlpha = 1;
  }

  /* ---------- 背景（星空 + 雪花） ---------- */
  var t0 = performance.now();

  function drawBackground(now) {
    var t = (now - t0) / 1000;
    bgCtx.clearRect(0, 0, W, H);

    // 星星闪烁
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var a = s.base * (0.55 + 0.45 * Math.sin(t * s.speed + s.phase));
      bgCtx.globalAlpha = a;
      bgCtx.fillStyle = "#ffffff";
      bgCtx.beginPath();
      bgCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      bgCtx.fill();
    }

    // 雪花
    for (var k = 0; k < snowflakes.length; k++) {
      var f = snowflakes[k];
      f.y += f.vy;
      f.phase += 0.01;
      f.x += Math.sin(f.phase) * 0.5 + f.drift;
      if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; }
      if (f.x > W + 5) f.x = -5;
      if (f.x < -5) f.x = W + 5;
      bgCtx.globalAlpha = f.alpha;
      bgCtx.fillStyle = "#eaf2ff";
      bgCtx.beginPath();
      bgCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      bgCtx.fill();
    }
    bgCtx.globalAlpha = 1;
  }

  var lastAutoLaunch = 0;

  function loop(now) {
    drawBackground(now);
    updateFireworks();

    if (!reducedMotion) {
      if (now - lastAutoLaunch > rand(1100, 2100)) {
        lastAutoLaunch = now;
        launchRocket();
      }
    }
    requestAnimationFrame(loop);
  }

  /* ---------- 倒计时 ---------- */
  var el = {
    days: document.getElementById("days"),
    hours: document.getElementById("hours"),
    minutes: document.getElementById("minutes"),
    seconds: document.getElementById("seconds")
  };
  var hero = document.querySelector(".hero");
  var wishEl = document.getElementById("wish");
  var wishBtn = document.getElementById("wishBtn");
  var countdownEl = document.getElementById("countdown");

  var celebrated = false;

  function pad(n) { return (n < 10 ? "0" : "") + n; }

  function tickCountdown() {
    var now = new Date();
    var diff = TARGET - now;

    if (diff <= 0) {
      el.days.textContent = "00";
      el.hours.textContent = "00";
      el.minutes.textContent = "00";
      el.seconds.textContent = "00";
      enterCelebrate();
      return;
    }

    var sec = Math.floor(diff / 1000);
    var d = Math.floor(sec / 86400);
    var h = Math.floor((sec % 86400) / 3600);
    var m = Math.floor((sec % 3600) / 60);
    var s = sec % 60;

    el.days.textContent = pad(d);
    el.hours.textContent = pad(h);
    el.minutes.textContent = pad(m);
    el.seconds.textContent = pad(s);
  }

  function enterCelebrate() {
    if (celebrated) return;
    celebrated = true;
    hero.classList.add("celebrate");
    wishBtn.innerHTML = '再放一场<svg class="star" viewBox="0 0 24 24" aria-hidden="true">' +
      '<path d="M12 0c.7 6.2 5.1 10.6 12 12-6.9 1.4-11.3 5.8-12 12-.7-6.2-5.1-10.6-12-12C6.9 10.6 11.3 6.2 12 0z"/></svg>';
    // 齐放烟花
    var bursts = 10;
    for (var i = 0; i < bursts; i++) {
      (function (n) {
        setTimeout(function () { launchRocket(); }, n * 160);
      })(i);
    }
  }

  /* ---------- 祝福语打字机 ---------- */
  var wishIndex = 0;
  var typing = false;

  function typeWish(text, done) {
    typing = true;
    wishEl.innerHTML = '<span class="typed"></span><span class="caret"></span>';
    var span = wishEl.querySelector(".typed");
    var i = 0;
    var timer = setInterval(function () {
      span.textContent = text.slice(0, i + 1);
      i++;
      if (i >= text.length) {
        clearInterval(timer);
        typing = false;
        if (done) done();
      }
    }, 68);
  }

  function nextWish() {
    if (typing) return;
    var text = WISHES[wishIndex % WISHES.length];
    wishIndex++;
    typeWish(text);
  }

  /* ---------- 事件 ---------- */
  function burstAt(clientX, clientY) {
    launchRocket(clientX, clientY);
    launchRocket(clientX + rand(-60, 60), clientY + rand(-40, 40));
  }

  // 点击任意空白发射烟花
  document.addEventListener("click", function (e) {
    if (reducedMotion) return;
    if (e.target === wishBtn) return; // 按钮自行处理
    burstAt(e.clientX, e.clientY);
  });

  wishBtn.addEventListener("click", function () {
    if (celebrated) {
      for (var i = 0; i < 6; i++) {
        (function (n) { setTimeout(function () { launchRocket(); }, n * 140); })(i);
      }
    } else {
      for (var j = 0; j < 4; j++) {
        (function (n) { setTimeout(function () { launchRocket(); }, n * 150); })(j);
      }
    }
    nextWish();
  });

  window.addEventListener("resize", function () {
    clearTimeout(window.__rz);
    window.__rz = setTimeout(resize, 150);
  });

  /* ---------- 启动 ---------- */
  function init() {
    document.getElementById("yearLabel").textContent = TARGET_YEAR;
    document.getElementById("footYear").textContent = TARGET_YEAR;

    resize();
    tickCountdown();
    setInterval(tickCountdown, 1000);

    requestAnimationFrame(loop);

    // 开场：先放几朵 + 启动祝福语
    setTimeout(function () {
      if (!reducedMotion) {
        launchRocket(W * 0.3, H * 0.28);
        launchRocket(W * 0.7, H * 0.22);
      }
      typeWish(WISHES[0]);
      wishIndex = 1;
    }, 600);

    // 每 6.5 秒自动换一句祝福（打字完毕后再等）
    setInterval(function () {
      if (!typing && !celebrated) nextWish();
    }, 6500);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
