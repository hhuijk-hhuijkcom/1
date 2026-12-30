/* ===== 元旦新年 · 交互与动画 =====
 * 纯原生 JS，无依赖。
 * - 星空 + 雪花背景 / 烟花粒子（自动 + 点击发射）
 * - 倒计时（元旦结束后自动切换为春节倒计时）+ 祝福语打字机
 * - 音效 & 背景音乐（Web Audio 合成）
 * - 许愿孔明灯 + 心愿墙（localStorage 持久化）
 * - 一键分享 + PWA（Service Worker 离线）
 */
(function () {
  "use strict";

  /* ---------- 配置 ---------- */
  var TARGET_YEAR = 2027;
  // 倒计时里程碑：第一个未到的时间点即为当前倒计时目标
  var MILESTONES = [
    { year: 2027, month: 1, day: 1, label: "元旦", eyebrow: "HAPPY NEW YEAR · " },
    { year: 2027, month: 2, day: 6, label: "春节", eyebrow: "SPRING FESTIVAL · " }
  ].map(function (m) {
    m.date = new Date(m.year, m.month - 1, m.day, 0, 0, 0);
    return m;
  });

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

  /* ---------- 音效 / 背景音乐（Web Audio 合成，零依赖） ---------- */
  var Sound = (function () {
    var ctx = null, master = null, enabled = false, timer = null, idx = 0;
    var MELODY = [392.00, 392.00, 392.00, 523.25, 440.00, 392.00, 440.00, 523.25,
                  392.00, 523.25, 587.33, 523.25, 440.00, 392.00, 329.63, 392.00];

    function ensure() {
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0;
        master.connect(ctx.destination);
      }
      if (ctx.state === "suspended") { ctx.resume(); }
      return true;
    }
    function step() {
      if (!enabled || !ctx) return;
      var f = MELODY[idx % MELODY.length]; idx++;
      var t = ctx.currentTime;
      var o = ctx.createOscillator(); o.type = "triangle"; o.frequency.value = f;
      var g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.2, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.3);
    }
    function startMusic() {
      if (timer) return;
      step();
      timer = setInterval(step, 300);
    }
    function stopMusic() {
      if (timer) { clearInterval(timer); timer = null; }
    }
    function boom(mul) {
      if (!enabled || !ctx) return;
      var k = (typeof mul === "number" && mul > 0) ? mul : 1;
      var t = ctx.currentTime, dur = 0.4, sr = ctx.sampleRate;
      var buf = ctx.createBuffer(1, Math.floor(sr * dur), sr);
      var d = buf.getChannelData(0);
      var len = d.length;
      for (var i = 0; i < len; i++) { d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2); }
      var src = ctx.createBufferSource(); src.buffer = buf;
      var lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1100;
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0, t);
      g.gain.linearRampToValueAtTime(0.4 * k, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(lp); lp.connect(g); g.connect(master); src.start(t); src.stop(t + dur);
      var o = ctx.createOscillator(); o.type = "sine";
      o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.3);
      var g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.45 * k, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      o.connect(g2); g2.connect(master); o.start(t); o.stop(t + 0.32);
    }
    function sparkle() {
      if (!enabled || !ctx) return;
      var t = ctx.currentTime;
      var o = ctx.createOscillator(); o.type = "sine";
      o.frequency.setValueAtTime(880, t); o.frequency.exponentialRampToValueAtTime(1760, t + 0.15);
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0, t);
      g.gain.linearRampToValueAtTime(0.22, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.2);
    }
    return {
      toggle: function () {
        if (!ensure()) { return false; }
        enabled = !enabled;
        if (enabled) { master.gain.setTargetAtTime(0.28, ctx.currentTime, 0.05); startMusic(); sparkle(); }
        else { master.gain.setTargetAtTime(0, ctx.currentTime, 0.05); stopMusic(); }
        return enabled;
      },
      isOn: function () { return enabled; },
      boom: boom,
      sparkle: sparkle
    };
  })();

  /* ---------- 烟花（大炸 + 连环小炸/鞭炮 + 拖尾 + 烟雾 + 闪光） ---------- */
  var rockets = [];
  var particles = [];
  var flashes = [];
  var smoke = [];
  var trails = [];
  var intensity = 1.6; // 愉悦强度：越临近新年越大，烟花越多

  function pickColor() { return PALETTE[(Math.random() * PALETTE.length) | 0]; }

  function launchRocket(targetX, targetY, opt) {
    opt = opt || {};
    var x = targetX != null ? targetX : rand(W * 0.12, W * 0.88);
    var ty = targetY != null ? targetY : rand(H * 0.10, H * 0.5);
    rockets.push({
      x: x, y: H + 10, tx: x + rand(-40, 40), ty: ty,
      vy: opt.vy != null ? opt.vy : rand(-9.2, -6.2), // 升空更慢
      color: opt.color || pickColor(),
      big: !!opt.big
    });
  }

  // 单个爆点（big=true 更大更亮，带拖尾/闪光/烟雾）
  function burst(x, y, color, big) {
    var count = big ? (150 + ((Math.random() * 90) | 0)) : (40 + ((Math.random() * 40) | 0));
    var ring = Math.random() < (big ? 0.6 : 0.4);
    var speed = big ? rand(3.2, 6.4) : rand(1.8, 3.6);
    var pal = [color, pickColor(), pickColor()];
    for (var i = 0; i < count; i++) {
      var ang = (Math.PI * 2 * i) / count + rand(-0.06, 0.06);
      var sp = ring ? speed : rand(0.8, speed + 1.8);
      var c = (i % 7 === 0) ? "#ffffff" : pal[i % pal.length];
      particles.push({
        x: x, y: y, px: x, py: y,
        vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
        life: 1, decay: rand(0.007, 0.016), color: c, size: rand(1, big ? 3 : 2.4),
        glimmer: Math.random() < 0.4, trail: big && Math.random() < 0.5
      });
    }
    for (var k = 0; k < (big ? 26 : 10); k++) {
      particles.push({
        x: x, y: y, px: x, py: y,
        vx: rand(-2, 2), vy: rand(-2, 2),
        life: 1, decay: rand(0.02, 0.045), color: "#ffffff", size: rand(1, 2), glimmer: false, trail: false
      });
    }
    // 爆炸闪光
    flashes.push({ x: x, y: y, life: 1, decay: big ? 0.05 : 0.07, maxR: big ? 190 : 110 });
    // 烟雾
    var puffs = big ? 8 : 4;
    for (var s = 0; s < puffs; s++) {
      smoke.push({
        x: x + rand(-10, 10), y: y + rand(-10, 10),
        vx: rand(-0.5, 0.5), vy: rand(-0.9, -0.25),
        life: 1, decay: rand(0.006, 0.012), size: rand(6, big ? 16 : 11), grow: rand(0.15, 0.45)
      });
    }
    if (smoke.length > 180) smoke.splice(0, smoke.length - 180);
    if (flashes.length > 40) flashes.splice(0, flashes.length - 40);
    Sound.boom(big ? 1 : 0.5);
  }

  // 鞭炮：先一个「大炸」，随后周围连续多个「小炸」
  function firecracker(x, y) {
    x = x != null ? x : rand(W * 0.2, W * 0.8);
    y = y != null ? y : rand(H * 0.18, H * 0.5);
    burst(x, y, pickColor(), true);
    var n = 6 + ((Math.random() * 5) | 0); // 6~10 个小炸
    var spread = Math.min(W, H) * 0.3;
    for (var i = 0; i < n; i++) {
      (function (idx) {
        setTimeout(function () {
          var ang = Math.random() * Math.PI * 2;
          var r = 40 + Math.random() * spread;
          var mx = Math.max(20, Math.min(W - 20, x + Math.cos(ang) * r));
          var my = Math.max(30, Math.min(H * 0.72, y + Math.sin(ang) * r * 0.7));
          burst(mx, my, pickColor(), false);
        }, 150 + idx * (90 + Math.random() * 130));
      })(i);
    }
  }

  function updateFireworks() {
    fxCtx.globalCompositeOperation = "destination-out";
    fxCtx.fillStyle = "rgba(0,0,0,0.16)";
    fxCtx.fillRect(0, 0, W, H);

    // 发射烟雾轨迹
    fxCtx.globalCompositeOperation = "source-over";
    for (var tr = trails.length - 1; tr >= 0; tr--) {
      var tt = trails[tr];
      tt.x += tt.vx; tt.y += tt.vy; tt.size += tt.grow; tt.life -= tt.decay;
      if (tt.life <= 0) { trails.splice(tr, 1); continue; }
      fxCtx.globalAlpha = tt.life * 0.16;
      fxCtx.fillStyle = "#c9cede";
      fxCtx.beginPath();
      fxCtx.arc(tt.x, tt.y, tt.size, 0, Math.PI * 2);
      fxCtx.fill();
    }

    // 烟雾（火花之下、柔和灰白扩散，轻量绘制）
    fxCtx.globalCompositeOperation = "source-over";
    for (var s = smoke.length - 1; s >= 0; s--) {
      var sm = smoke[s];
      sm.x += sm.vx; sm.y += sm.vy; sm.size += sm.grow; sm.life -= sm.decay;
      if (sm.life <= 0) { smoke.splice(s, 1); continue; }
      if (sm.size > 70) sm.size = 70;
      fxCtx.globalAlpha = sm.life * 0.09;
      fxCtx.fillStyle = "#aab0c0";
      fxCtx.beginPath();
      fxCtx.arc(sm.x, sm.y, sm.size, 0, Math.PI * 2);
      fxCtx.fill();
    }

    fxCtx.globalCompositeOperation = "lighter";

    // 爆炸闪光
    for (var f = flashes.length - 1; f >= 0; f--) {
      var fl = flashes[f];
      fl.life -= fl.decay;
      if (fl.life <= 0) { flashes.splice(f, 1); continue; }
      var rad = Math.max(1, fl.maxR * (1 - fl.life));
      var fa = fl.life * fl.life;
      var fg = fxCtx.createRadialGradient(fl.x, fl.y, 0, fl.x, fl.y, rad);
      fg.addColorStop(0, "rgba(255,255,255," + (0.55 * fa).toFixed(3) + ")");
      fg.addColorStop(0.4, "rgba(180,205,255," + (0.18 * fa).toFixed(3) + ")");
      fg.addColorStop(1, "rgba(0,0,0,0)");
      fxCtx.globalAlpha = 1;
      fxCtx.fillStyle = fg;
      fxCtx.beginPath();
      fxCtx.arc(fl.x, fl.y, rad, 0, Math.PI * 2);
      fxCtx.fill();
    }

    // 火箭
    for (var i = rockets.length - 1; i >= 0; i--) {
      var r = rockets[i];
      r.y += r.vy;
      r.x += (r.tx - r.x) * 0.012;
      fxCtx.beginPath();
      fxCtx.fillStyle = r.color;
      fxCtx.globalAlpha = 0.9;
      fxCtx.arc(r.x, r.y, r.big ? 2.4 : 1.8, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.globalAlpha = 0.4;
      fxCtx.beginPath();
      fxCtx.arc(r.x, r.y + 8, 2.8, 0, Math.PI * 2);
      fxCtx.fill();
      fxCtx.globalAlpha = 1;
      // 发射烟雾轨迹
      if (Math.random() < 0.85) {
        trails.push({
          x: r.x + rand(-2, 2), y: r.y + rand(0, 5),
          vx: rand(-0.25, 0.25), vy: rand(0.2, 0.7),
          life: 1, decay: rand(0.03, 0.055), size: rand(2.5, 5.5), grow: rand(0.25, 0.5)
        });
        if (trails.length > 320) trails.splice(0, trails.length - 320);
      }
      if (r.y <= r.ty || r.vy > -1) {
        if (r.big) { firecracker(r.x, r.y); }
        else { burst(r.x, r.y, r.color, Math.random() < 0.25); }
        rockets.splice(i, 1);
      }
    }

    // 火花
    for (var j = particles.length - 1; j >= 0; j--) {
      var p = particles[j];
      p.px = p.x; p.py = p.y;
      p.vy += 0.045;
      p.vx *= 0.985;
      p.vy *= 0.985;
      p.x += p.vx;
      p.y += p.vy;
      p.life -= p.decay;
      if (p.life <= 0) { particles.splice(j, 1); continue; }
      var a = Math.max(p.life, 0);
      var pr = Math.max(0.4, p.size * p.life);
      var pa = a * (p.glimmer ? (0.5 + 0.5 * Math.random()) : 1);
      if (p.trail) {
        fxCtx.globalAlpha = pa;
        fxCtx.strokeStyle = p.color;
        fxCtx.lineWidth = Math.max(0.6, pr * 0.8);
        fxCtx.beginPath();
        fxCtx.moveTo(p.px, p.py);
        fxCtx.lineTo(p.x, p.y);
        fxCtx.stroke();
        // 高光：拖尾上的白色亮芯
        fxCtx.globalAlpha = Math.min(1, a * 0.9);
        fxCtx.strokeStyle = "#ffffff";
        fxCtx.lineWidth = Math.max(0.35, pr * 0.3);
        fxCtx.beginPath();
        fxCtx.moveTo(p.px, p.py);
        fxCtx.lineTo(p.x, p.y);
        fxCtx.stroke();
      } else {
        // 光晕
        fxCtx.globalAlpha = a * 0.22;
        fxCtx.fillStyle = p.color;
        fxCtx.beginPath();
        fxCtx.arc(p.x, p.y, pr * 2.6, 0, Math.PI * 2);
        fxCtx.fill();
        // 粒子本体
        fxCtx.globalAlpha = pa;
        fxCtx.fillStyle = p.color;
        fxCtx.beginPath();
        fxCtx.arc(p.x, p.y, pr, 0, Math.PI * 2);
        fxCtx.fill();
        // 高光：白色亮芯（略微偏左上，形成镜面反光感）
        fxCtx.globalAlpha = Math.min(1, a * 1.15);
        fxCtx.fillStyle = "#ffffff";
        fxCtx.beginPath();
        fxCtx.arc(p.x - pr * 0.28, p.y - pr * 0.28, Math.max(0.35, pr * 0.42), 0, Math.PI * 2);
        fxCtx.fill();
      }
    }
    fxCtx.globalAlpha = 1;
  }

  /* ---------- 背景 ---------- */
  var t0 = performance.now();

  function drawBackground(now) {
    var t = (now - t0) / 1000;
    bgCtx.clearRect(0, 0, W, H);
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      bgCtx.globalAlpha = s.base * (0.55 + 0.45 * Math.sin(t * s.speed + s.phase));
      bgCtx.fillStyle = "#ffffff";
      bgCtx.beginPath();
      bgCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      bgCtx.fill();
    }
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
      var gap = rand(1300, 2400) / intensity;
      if (now - lastAutoLaunch > gap) {
        lastAutoLaunch = now;
        var roll = Math.random();
        if (roll < 0.32) { firecracker(); }
        else if (roll < 0.55) { launchRocket(null, null, { big: true }); }
        else { launchRocket(); }
        // 越临近新年，偶尔一次多放几发
        if (Math.random() < (intensity - 1) * 0.4) {
          launchRocket(null, null, { big: Math.random() < 0.5 });
          if (Math.random() < (intensity - 1) * 0.25) { firecracker(); }
        }
      }
    }
    requestAnimationFrame(loop);
  }

  /* ---------- 倒计时（多里程碑：元旦 → 春节） ---------- */
  var el = {
    days: document.getElementById("days"),
    hours: document.getElementById("hours"),
    minutes: document.getElementById("minutes"),
    seconds: document.getElementById("seconds")
  };
  var hero = document.querySelector(".hero");
  var wishEl = document.getElementById("wish");
  var wishBtn = document.getElementById("wishBtn");
  var titleEl = document.querySelector(".title");
  var eyebrowEl = document.querySelector(".eyebrow");
  var captionEl = document.getElementById("countdownCaption");
  var celebrated = false;
  var activeIndex = -1;

  function pad(n) { return (n < 10 ? "0" : "") + n; }

  function getActiveMilestone() {
    var now = Date.now();
    for (var i = 0; i < MILESTONES.length; i++) {
      if (MILESTONES[i].date.getTime() > now) return i;
    }
    return -1;
  }

  function applyMilestone(m) {
    if (captionEl) captionEl.textContent = "距离 " + m.year + " " + m.label + " 还有";
    if (titleEl) titleEl.textContent = (m.label === "春节" ? "新春快乐" : "元旦快乐");
    if (eyebrowEl && eyebrowEl.firstChild && eyebrowEl.firstChild.nodeType === 3) {
      eyebrowEl.firstChild.nodeValue = m.eyebrow;
    }
    var yl = document.getElementById("yearLabel");
    if (yl) yl.textContent = m.year;
    document.title = (m.label === "春节" ? "🧧 新春快乐 · 2027 春节" : "🎉 元旦快乐 · 2027 新年快乐");
  }

  function tickCountdown() {
    var idx = getActiveMilestone();
    if (idx < 0) {
      el.days.textContent = "00";
      el.hours.textContent = "00";
      el.minutes.textContent = "00";
      el.seconds.textContent = "00";
      enterCelebrate();
      return;
    }
    var m = MILESTONES[idx];
    if (idx !== activeIndex) {
      var prev = activeIndex;
      activeIndex = idx;
      applyMilestone(m);
      // 跨过上一个节点（如元旦 0 点后切换到春节）：庆祝 + 提示
      if (prev !== -1 && idx > prev) {
        showToast("新年快乐！已切换为 " + m.year + " " + m.label + "倒计时");
        for (var k = 0; k < 8; k++) {
          (function (n) { setTimeout(function () { launchRocket(); }, n * 150); })(k);
        }
        Sound.sparkle();
      }
    }
    var sec = Math.max(0, Math.floor((m.date - new Date()) / 1000));
    // 越临近新年，强度越大（烟花越多）
    var remDays = sec / 86400;
    intensity = Math.max(1, Math.min(3.2, 1 + (1 - Math.min(remDays / 30, 1)) * 2.8));
    el.days.textContent = pad(Math.floor(sec / 86400));
    el.hours.textContent = pad(Math.floor((sec % 86400) / 3600));
    el.minutes.textContent = pad(Math.floor((sec % 3600) / 60));
    el.seconds.textContent = pad(sec % 60);
  }

  function enterCelebrate() {
    if (celebrated) return;
    celebrated = true;
    hero.classList.add("celebrate");
    wishBtn.innerHTML = '再放一场<svg class="star" viewBox="0 0 24 24" aria-hidden="true">' +
      '<path d="M12 0c.7 6.2 5.1 10.6 12 12-6.9 1.4-11.3 5.8-12 12-.7-6.2-5.1-10.6-12-12C6.9 10.6 11.3 6.2 12 0z"/></svg>';
    for (var i = 0; i < 10; i++) {
      (function (n) {
        setTimeout(function () {
          if (n % 3 === 0) { firecracker(); } else { launchRocket(); }
        }, n * 160);
      })(i);
    }
  }

  /* ---------- 祝福打字机 ---------- */
  var wishIndex = 0;
  var typing = false;

  function typeWish(text) {
    typing = true;
    wishEl.innerHTML = '<span class="typed"></span><span class="caret"></span>';
    var span = wishEl.querySelector(".typed");
    var i = 0;
    var timer = setInterval(function () {
      span.textContent = text.slice(0, i + 1);
      i++;
      if (i >= text.length) { clearInterval(timer); typing = false; }
    }, 68);
  }

  function nextWish() {
    if (typing) return;
    typeWish(WISHES[wishIndex % WISHES.length]);
    wishIndex++;
  }

  /* ---------- 通用 UI ---------- */
  var toastWrap, lanternLayer, wishModal, galleryModal, wishInput, wishCount, wishListEl, soundBtn;

  function $(id) { return document.getElementById(id); }

  function showToast(msg) {
    if (!toastWrap) return;
    var t = document.createElement("div");
    t.className = "toast";
    t.textContent = msg;
    toastWrap.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 3200);
  }

  function openModal(m) { if (!m) return; m.hidden = false; document.body.classList.add("modal-open"); }
  function closeModal(m) {
    if (!m) return;
    m.hidden = true;
    if (!document.querySelector(".modal:not([hidden])")) document.body.classList.remove("modal-open");
  }

  /* ---------- 许愿 / 孔明灯 ---------- */
  var WISH_KEY = "ny2027_wishes";
  var wishStore = [];

  function loadWishes() {
    try {
      var a = JSON.parse(localStorage.getItem(WISH_KEY));
      wishStore = Array.isArray(a) ? a : [];
    } catch (e) { wishStore = []; }
  }
  function persistWishes() {
    try { localStorage.setItem(WISH_KEY, JSON.stringify(wishStore)); } catch (e) { /* ignore */ }
  }
  function updateBadge() {
    var b = $("wishBadge");
    if (!b) return;
    var n = wishStore.length;
    b.textContent = n > 99 ? "99+" : String(n);
    b.hidden = n === 0;
  }
  function fmtTime(ts) {
    try {
      var d = new Date(ts);
      var p = function (n) { return (n < 10 ? "0" : "") + n; };
      return (d.getMonth() + 1) + "/" + d.getDate() + " " + p(d.getHours()) + ":" + p(d.getMinutes());
    } catch (e) { return ""; }
  }
  function spawnLantern(text) {
    if (!lanternLayer || reducedMotion) return;
    var lan = document.createElement("div");
    lan.className = "lantern";
    lan.style.left = (8 + Math.random() * 84) + "%";
    var body = document.createElement("div");
    body.className = "lantern-body";
    var w = document.createElement("div");
    w.className = "lantern-wish";
    w.textContent = text;
    lan.appendChild(body);
    lan.appendChild(w);
    lanternLayer.appendChild(lan);
    setTimeout(function () { if (lan.parentNode) lan.parentNode.removeChild(lan); }, 11500);
  }
  function addWish(text) {
    text = String(text).trim().slice(0, 40);
    if (!text) return;
    wishStore.push({ t: text, ts: Date.now() });
    if (wishStore.length > 200) wishStore = wishStore.slice(-200);
    persistWishes();
    updateBadge();
    spawnLantern(text);
    for (var i = 0; i < 3; i++) {
      (function (n) { setTimeout(function () { launchRocket(); }, n * 140); })(i);
    }
    Sound.sparkle();
    showToast("心愿已随孔明灯升空");
  }
  function renderGallery() {
    if (!wishListEl) return;
    wishListEl.innerHTML = "";
    if (wishStore.length === 0) {
      var e = document.createElement("li");
      e.className = "wish-empty";
      e.textContent = "还没有心愿，快去放飞第一个吧～";
      wishListEl.appendChild(e);
      return;
    }
    wishStore.slice().reverse().forEach(function (it) {
      var li = document.createElement("li");
      var s = document.createElement("span");
      s.textContent = it.t;
      var time = document.createElement("span");
      time.className = "time";
      time.textContent = fmtTime(it.ts);
      li.appendChild(s);
      li.appendChild(time);
      wishListEl.appendChild(li);
    });
  }
  function clearWishes() {
    if (wishStore.length === 0) { showToast("心愿墙还是空的～"); return; }
    if (window.confirm("确定要清空所有心愿吗？此操作不可恢复。")) {
      wishStore = [];
      persistWishes();
      renderGallery();
      updateBadge();
      showToast("心愿墙已清空");
    }
  }

  /* ---------- 分享 ---------- */
  function fallbackCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      showToast("已复制，快分享给好友吧～");
    } catch (e) { showToast("复制失败，请手动复制地址栏链接"); }
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast("已复制，快分享给好友吧～");
      }).catch(function () { fallbackCopy(text); });
    } else {
      fallbackCopy(text);
    }
  }
  function shareSite() {
    var url = location.href;
    var text = "元旦快乐！愿新的一年所求皆如愿，所行化坦途。";
    if (navigator.share) {
      navigator.share({ title: "元旦快乐 2027", text: text, url: url }).catch(function () { /* 用户取消 */ });
    } else {
      copyText(text + " " + url);
    }
  }

  /* ---------- 新年留言（浏览器直接读写 GitHub Issue 评论） ---------- */
  var chatTimer = null;
  var CHAT_OWNER = "hhuijk-hhuijkcom";
  var CHAT_REPO = "1";
  var CHAT_ISSUE = 1;
  var GH_TOKEN_KEY = "ny2027_gh_token";
  var CHAT_COMMENTS_URL = "https://api.github.com/repos/" + CHAT_OWNER + "/" + CHAT_REPO + "/issues/" + CHAT_ISSUE + "/comments";
  function ghToken() { try { return localStorage.getItem(GH_TOKEN_KEY) || ""; } catch (e) { return ""; } }
  function fmtChatTime(ts) {
    try {
      var d = new Date(ts);
      var p = function (n) { return (n < 10 ? "0" : "") + n; };
      return p(d.getMonth() + 1) + "/" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
    } catch (e) { return ""; }
  }
  function initChat() {
    var chatBtn = $("chatBtn");
    var chatModal = $("chatModal");
    var chatList = $("chatList");
    var chatName = $("chatName");
    var chatText = $("chatText");
    var chatToken = $("chatToken");
    if (chatToken) {
      try { chatToken.value = ghToken(); } catch (e) {}
      chatToken.addEventListener("change", function () {
        try { localStorage.setItem(GH_TOKEN_KEY, chatToken.value.trim()); } catch (e) {}
      });
    }
    var chatSend = $("chatSend");
    if (!chatBtn || !chatModal || !chatList) return;
    var chatSeq = 0;

    function renderChat(msgs) {
      chatList.innerHTML = "";
      if (!msgs || msgs.length === 0) {
        var empty = document.createElement("div");
        empty.className = "chat-empty";
        empty.textContent = "还没有留言，快来抢个沙发～";
        chatList.appendChild(empty);
        return;
      }
      msgs.slice(-100).forEach(function (m) {
        var raw = (m.text || "").toString();
        var idx = raw.indexOf("：");
        var who = m.user || "匿名";
        var body = raw;
        if (idx > 0 && idx < 25) { who = raw.slice(0, idx); body = raw.slice(idx + 1); }
        var item = document.createElement("div");
        item.className = "chat-item";
        var head = document.createElement("div");
        head.className = "chat-head";
        var whoEl = document.createElement("span");
        whoEl.className = "chat-who";
        whoEl.textContent = who;
        var timeEl = document.createElement("span");
        timeEl.className = "chat-time";
        timeEl.textContent = fmtChatTime(m.ts);
        head.appendChild(whoEl);
        head.appendChild(timeEl);
        var bodyEl = document.createElement("div");
        bodyEl.className = "chat-body";
        bodyEl.textContent = body;
        item.appendChild(head);
        item.appendChild(bodyEl);
        chatList.appendChild(item);
      });
      chatList.scrollTop = chatList.scrollHeight;
    }

    function loadChat() {
      var seq = ++chatSeq;
      var headers = { "Accept": "application/vnd.github+json" };
      var tk = ghToken();
      if (tk) headers["Authorization"] = "token " + tk;
      var ctrl = ("AbortController" in window) ? new AbortController() : null;
      var opts = { cache: "no-store", headers: headers };
      if (ctrl) opts.signal = ctrl.signal;
      var to = setTimeout(function () { if (ctrl) ctrl.abort(); }, 12000);
      fetch(CHAT_COMMENTS_URL + "?per_page=100", opts).then(function (r) {
        clearTimeout(to);
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      }).then(function (arr) {
        if (seq !== chatSeq) return; // 忽略过期响应
        var msgs = (Array.isArray(arr) ? arr : []).map(function (c) {
          return { text: c.body || "", user: (c.user && c.user.login) || "", ts: c.created_at };
        });
        renderChat(msgs);
      }).catch(function () {
        if (seq !== chatSeq) return;
        if (!chatList.dataset.loaded) {
          chatList.innerHTML = "";
          var e = document.createElement("div");
          e.className = "chat-empty";
          e.textContent = "留言加载失败（无法访问 api.github.com 或稍后重试）";
          chatList.appendChild(e);
        }
      });
    }
    function startPolling() {
      stopPolling();
      chatList.dataset.loaded = "1";
      loadChat();
      chatTimer = setInterval(loadChat, 10000);
    }
    function stopPolling() {
      if (chatTimer) { clearInterval(chatTimer); chatTimer = null; }
    }

    chatBtn.addEventListener("click", function () {
      openModal(chatModal);
      startPolling();
    });
    if (window.MutationObserver) {
      new MutationObserver(function () {
        if (chatModal.hidden) stopPolling();
      }).observe(chatModal, { attributes: true, attributeFilter: ["hidden"] });
    }

    if (chatSend) {
      chatSend.addEventListener("click", function () {
        var text = (chatText && chatText.value || "").trim();
        if (!text) { showToast("说点什么再发送吧～"); return; }
        var tk = (chatToken && chatToken.value || "").trim() || ghToken();
        if (!tk) { showToast("请先填入你的 GitHub Token（仅存本机，用于发送）"); if (chatToken) chatToken.focus(); return; }
        try { localStorage.setItem(GH_TOKEN_KEY, tk); } catch (e) {}
        var name = (chatName && chatName.value || "").trim() || "匿名";
        var headers = { "Accept": "application/vnd.github+json", "Content-Type": "application/json", "Authorization": "token " + tk };
        chatSend.disabled = true;
        fetch(CHAT_COMMENTS_URL, { method: "POST", headers: headers, body: JSON.stringify({ body: name + "：" + text }) })
          .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, status: r.status, d: d }; }); })
          .then(function (res) {
            chatSend.disabled = false;
            if (!res.ok) { showToast("发送失败(" + res.status + ")：" + ((res.d && res.d.message) || "Token 无效或无权限")); return; }
            if (chatText) chatText.value = "";
            showToast("留言已发送");
            loadChat();
          })
          .catch(function () { chatSend.disabled = false; showToast("发送失败，请检查网络或 Token"); });
      });
    }
  }

  /* ---------- 点击涟漪 ---------- */
  function ripple(x, y) {
    if (reducedMotion) return;
    var r = document.createElement("span");
    r.className = "ripple";
    r.style.left = x + "px";
    r.style.top = y + "px";
    document.body.appendChild(r);
    setTimeout(function () { if (r.parentNode) r.parentNode.removeChild(r); }, 650);
  }

  /* ---------- 工具栏 / 弹窗 / PWA 初始化 ---------- */
  /* ---------- 新年留言（Giscus / Utterances / Waline） ---------- */
  var WALINE_SERVER = window.WALINE_SERVER || "https://YOUR-WALINE.vercel.app"; // 部署 Waline 后改成你的服务端地址
  var GISCUS_CONFIG = {
    repo: "hhuijk-hhuijkcom/1",
    repoId: "R_kgDOWmAJsQ",
    category: "General",
    categoryId: "DIC_kwDOWmAJsc4DOwy9"
  };
  var UTTERANCES_CONFIG = {
    repo: "hhuijk-hhuijkcom/1",
    issueTerm: "pathname"
  };
  var walineMounted = false, giscusMounted = false, utterancesMounted = false;

  function mountGiscus() {
    if (giscusMounted) return;
    giscusMounted = true;
    var host = $("giscusHost");
    if (!host) return;
    var s = document.createElement("script");
    s.src = "https://giscus.app/client.js";
    s.async = true;
    s.crossOrigin = "anonymous";
    s.setAttribute("data-repo", GISCUS_CONFIG.repo);
    s.setAttribute("data-repo-id", GISCUS_CONFIG.repoId);
    s.setAttribute("data-category", GISCUS_CONFIG.category);
    s.setAttribute("data-category-id", GISCUS_CONFIG.categoryId);
    s.setAttribute("data-mapping", "pathname");
    s.setAttribute("data-strict", "0");
    s.setAttribute("data-reactions-enabled", "1");
    s.setAttribute("data-emit-metadata", "0");
    s.setAttribute("data-input-position", "bottom");
    s.setAttribute("data-theme", "transparent_dark");
    s.setAttribute("data-lang", "zh-CN");
    s.setAttribute("data-loading", "lazy");
    host.appendChild(s);
  }

  function mountUtterances() {
    if (utterancesMounted) return;
    utterancesMounted = true;
    var host = $("utterancesHost");
    if (!host) return;
    var s = document.createElement("script");
    s.src = "https://utteranc.es/client.js";
    s.async = true;
    s.crossOrigin = "anonymous";
    s.setAttribute("repo", UTTERANCES_CONFIG.repo);
    s.setAttribute("issue-term", UTTERANCES_CONFIG.issueTerm);
    s.setAttribute("theme", "github-dark");
    host.appendChild(s);
  }

  function mountWaline() {
    if (walineMounted) return;
    walineMounted = true;
    var host = $("waline");
    if (!host) return;
    var configured = WALINE_SERVER && WALINE_SERVER.indexOf("YOUR-WALINE") === -1;
    if (!configured || typeof window.Waline === "undefined") {
      host.innerHTML = '<div class="chat-empty">评论服务尚未配置：部署 Waline 后，把 serverURL 填入 assets/js/main.js 顶部的 WALINE_SERVER 即可。</div>';
      return;
    }
    try {
      window.Waline.init({
        el: "#waline",
        serverURL: WALINE_SERVER,
        lang: "zh-CN",
        dark: true,
        login: "disable",
        requiredMeta: ["nick"],
        placeholder: "写下你的新年祝福（填个昵称即可，无需登录）…"
      });
    } catch (e) {
      host.innerHTML = '<div class="chat-empty">评论加载失败：' + ((e && e.message) || e) + '</div>';
    }
  }

  function initWaline() {
    var chatBtn = $("chatBtn");
    var chatModal = $("chatModal");
    if (!chatBtn || !chatModal) return;
    var tabs = document.querySelectorAll(".chat-tab");
    var panels = { giscus: $("giscusPanel"), utterances: $("utterancesPanel"), waline: $("walinePanel") };
    var mounters = { giscus: mountGiscus, utterances: mountUtterances, waline: mountWaline };
    function selectTab(name) {
      Array.prototype.forEach.call(tabs, function (t) {
        var on = t.getAttribute("data-tab") === name;
        t.classList.toggle("on", on);
        t.setAttribute("aria-selected", on ? "true" : "false");
      });
      Object.keys(panels).forEach(function (k) {
        if (panels[k]) panels[k].hidden = (k !== name);
      });
      if (mounters[name]) setTimeout(mounters[name], 20);
    }
    Array.prototype.forEach.call(tabs, function (t) {
      t.addEventListener("click", function () { selectTab(t.getAttribute("data-tab")); });
    });
    chatBtn.addEventListener("click", function () {
      openModal(chatModal);
      var active = document.querySelector(".chat-tab.on") || tabs[0];
      selectTab(active ? active.getAttribute("data-tab") : "giscus");
    });
  }

  function initUI() {
    toastWrap = $("toastWrap");
    lanternLayer = $("lanterns");
    wishModal = $("wishModal");
    galleryModal = $("galleryModal");
    wishInput = $("wishInput");
    wishCount = $("wishCount");
    wishListEl = $("wishList");
    soundBtn = $("soundBtn");

    loadWishes();
    updateBadge();

    var autoStartSound = true;
    function updateSoundUI() {
      if (!soundBtn) return;
      var on = Sound.isOn();
      soundBtn.classList.toggle("on", on);
      soundBtn.setAttribute("aria-label", on ? "关闭声音" : "开启声音");
      soundBtn.title = on ? "关闭声音" : "开启声音";
    }
    if (soundBtn) {
      // 默认显示「开」：首次用户交互时自动开始发声（浏览器策略要求手势后才能播放音频）
      soundBtn.classList.add("on");
      soundBtn.setAttribute("aria-label", "关闭声音");
      soundBtn.title = "关闭声音";
      soundBtn.addEventListener("click", function () {
        autoStartSound = false;
        Sound.toggle();
        updateSoundUI();
      });
    }
    function startSoundOnGesture() {
      if (!autoStartSound) return;
      autoStartSound = false;
      if (!Sound.isOn()) { Sound.toggle(); }
      updateSoundUI();
      document.removeEventListener("pointerdown", startSoundOnGesture, true);
      document.removeEventListener("keydown", startSoundOnGesture, true);
      document.removeEventListener("touchstart", startSoundOnGesture, true);
    }
    document.addEventListener("pointerdown", startSoundOnGesture, true);
    document.addEventListener("keydown", startSoundOnGesture, true);
    document.addEventListener("touchstart", startSoundOnGesture, true);

    var lanternBtn = $("lanternBtn");
    if (lanternBtn) {
      lanternBtn.addEventListener("click", function () {
        openModal(wishModal);
        setTimeout(function () { if (wishInput) wishInput.focus(); }, 60);
      });
    }
    if (wishInput) {
      wishInput.addEventListener("input", function () {
        if (wishCount) wishCount.textContent = String(wishInput.value.length);
      });
    }
    var wishSubmit = $("wishSubmit");
    if (wishSubmit) {
      wishSubmit.addEventListener("click", function () {
        var t = wishInput ? wishInput.value : "";
        if (!t.trim()) { showToast("先写下你的心愿吧～"); if (wishInput) wishInput.focus(); return; }
        addWish(t);
        if (wishInput) wishInput.value = "";
        if (wishCount) wishCount.textContent = "0";
        closeModal(wishModal);
      });
    }

    var galleryBtn = $("galleryBtn");
    if (galleryBtn) {
      galleryBtn.addEventListener("click", function () {
        renderGallery();
        openModal(galleryModal);
      });
    }
    var clearBtn = $("clearWishes");
    if (clearBtn) clearBtn.addEventListener("click", clearWishes);

    var shareBtn = $("shareBtn");
    if (shareBtn) shareBtn.addEventListener("click", shareSite);

    Array.prototype.forEach.call(document.querySelectorAll("[data-close]"), function (b) {
      b.addEventListener("click", function () { closeModal(b.closest(".modal")); });
    });
    Array.prototype.forEach.call(document.querySelectorAll(".modal"), function (m) {
      m.addEventListener("click", function (e) { if (e.target === m) closeModal(m); });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        var open = document.querySelector(".modal:not([hidden])");
        if (open) closeModal(open);
      }
    });

    if ("serviceWorker" in navigator) {
      window.addEventListener("load", function () {
        navigator.serviceWorker.register("service-worker.js").catch(function () { /* ignore */ });
      });
    }

    initWaline();
  }

  /* ---------- 事件：点击放烟花 ---------- */
  function burstAt(clientX, clientY) {
    if (Math.random() < 0.5) {
      firecracker(clientX, clientY);
    } else {
      launchRocket(clientX, clientY);
      launchRocket(clientX + rand(-60, 60), clientY + rand(-40, 40), { big: Math.random() < 0.4 });
    }
  }

  document.addEventListener("click", function (e) {
    if (reducedMotion) return;
    if (e.target.closest && e.target.closest("button, a, .modal, .toolbar")) return;
    ripple(e.clientX, e.clientY);
    burstAt(e.clientX, e.clientY);
  });

  wishBtn.addEventListener("click", function () {
    var times = celebrated ? 4 : 3;
    for (var i = 0; i < times; i++) {
      (function (n) {
        setTimeout(function () {
          if (n === 1) { firecracker(); } else { launchRocket(null, null, { big: n === 0 }); }
        }, n * 150);
      })(i);
    }
    nextWish();
  });

  window.addEventListener("resize", function () {
    clearTimeout(window.__rz);
    window.__rz = setTimeout(resize, 150);
  });

  /* ---------- 启动 ---------- */
  function init() {
    document.getElementById("footYear").textContent = TARGET_YEAR;

    resize();
    initUI();
    tickCountdown();
    setInterval(tickCountdown, 1000);

    requestAnimationFrame(loop);

    setTimeout(function () {
      if (!reducedMotion) {
        launchRocket(W * 0.3, H * 0.28);
        launchRocket(W * 0.7, H * 0.22);
      }
      typeWish(WISHES[0]);
      wishIndex = 1;
    }, 600);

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
