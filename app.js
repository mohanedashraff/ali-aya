(() => {
  const C = window.INVITE;
  const A = "assets/";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 1) تعبئة البيانات ---------- */
  const fill = (attr, val) => $$(`[${attr}]`).forEach(el => (el.textContent = val));
  fill("data-groom", C.groom);
  fill("data-bride", C.bride);
  fill("data-mono", C.initials);
  fill("data-initials", C.initials);
  fill("data-day", C.dayName);
  fill("data-date-long", C.dateLong);
  fill("data-date-short", C.dateShort);
  fill("data-time", C.time);
  fill("data-time-note", C.timeNote);
  fill("data-venue", C.venue);
  fill("data-city", C.city);
  fill("data-hashtag", C.hashtag);
  fill("data-story-intro", C.storyIntro);
  document.title = `Ali & Aya — دعوة فرح`;
  $("#mapBtn").href = C.mapsUrl;

  // دعوة باسم الضيف: ?to=أحمد
  const guest = new URLSearchParams(location.search).get("to");
  if (guest) {
    const t = $("#envTo");
    t.innerHTML = "دعوة خاصة إلى<b></b>";
    t.querySelector("b").textContent = guest;
    t.classList.add("show");
  }

  /* ---------- 2) تحميل المحتوى (لو الملف موجود يتحط، لو مش موجود يفضل الشكل البديل) ---------- */
  const loadImg = name => new Promise(res => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => res(null);
    i.src = A + name;
  });
  loadImg("paper.jpg").then(i => i && document.documentElement.style.setProperty("--paper-img", `url(${i.src})`));
  loadImg("seal.png").then(i => {
    if (!i) return;
    $(".seal-img").src = i.src;
    $("#envelope").classList.add("has-seal-img");
  });
  $$("[data-bg]").forEach(el => loadImg(el.dataset.bg).then(i => i && (el.style.backgroundImage = `url(${i.src})`)));

  // طبقات الزينة (ورد/فواصل/زخارف) — كل ملف بيتحمّل مرة واحدة ويتشارك
  const decoCache = {};
  $$("img.deco").forEach(el => {
    const f = el.dataset.src;
    (decoCache[f] ||= loadImg(f)).then(i => {
      if (!i) { el.hidden = true; return; }
      el.src = i.src; el.classList.add("ok");
      if (f === "ornament.png") document.documentElement.classList.add("has-orn");
    });
  });

  // قسم القاعة يظهر بس لما يبقى فيه صورة حقيقية للقاعة
  loadImg("venue.jpg").then(i => { if (!i) $("#venue").style.display = "none"; });

  // الظرف الحقيقي (صورة AI + فيديو فتح)
  const envVid = $(".env-video");
  let envVideoOk = false;
  // الظرف بيبدأ على الصورة من أول لحظة (مفيش ظرف مرسوم يبان الأول).
  // ?css=1 بيعرض الظرف القديم المرسوم بالكود لوحده.
  const cssEnvelope = new URLSearchParams(location.search).has("css");
  (cssEnvelope ? Promise.resolve(null) : loadImg("envelope-closed.jpg")).then(i => {
    if (!i) { $("#envelope").classList.remove("photo-mode"); return; }
    $(".env-photo").src = i.src;
    $("#envelope").classList.add("photo-mode");
    envVid.poster = i.src;
    envVid.src = A + "envelope-open.mp4";
    envVid.addEventListener("loadeddata", () => { envVideoOk = true; $("#envelope").classList.add("vid-ready"); }, { once: true });
    envVid.load();
  });

  // فيديو الهيرو
  const vid = $("#heroVideo");
  const hero = $("#hero");
  const srcs = [["hero.mp4", "video/mp4"]];
  if (innerWidth > innerHeight) srcs.unshift(["hero-wide.mp4", "video/mp4"]);  // نسخة عرضية للكمبيوتر لو موجودة

  // فيديوهات خلفية اختيارية (لو الملف موجود بيشتغل بدل الصورة)
  $$("[data-vid]").forEach(el => {
    const v = document.createElement("video");
    Object.assign(v, { muted: true, loop: true, playsInline: true, autoplay: true, preload: "auto" });
    v.className = "bg-vid";
    v.src = A + el.dataset.vid;
    v.addEventListener("loadeddata", () => { el.appendChild(v); v.play().catch(() => {}); }, { once: true });
  });
  srcs.forEach(([f, t]) => { const s = document.createElement("source"); s.src = A + f; s.type = t; vid.appendChild(s); });
  let videoOk = false;
  vid.addEventListener("loadeddata", () => (videoOk = true));
  vid.querySelector("source:last-child").addEventListener("error", () => hero.classList.add("no-video"));
  vid.load();

  // الموسيقى
  const music = $("#music");
  const mBtn = $("#musicBtn");
  music.src = A + "music.mp3";
  let musicOk = false;
  music.addEventListener("canplay", () => { musicOk = true; }, { once: true });
  music.addEventListener("error", () => { musicOk = false; });
  const fadeTo = (target, ms = 1500) => {
    const from = music.volume, t0 = performance.now();
    const step = now => {
      const k = Math.min(1, (now - t0) / ms);
      music.volume = from + (target - from) * k;
      if (k < 1) requestAnimationFrame(step); else if (target === 0) music.pause();
    };
    requestAnimationFrame(step);
  };
  mBtn.addEventListener("click", () => {
    if (music.paused) { music.play(); fadeTo(0.8); mBtn.classList.remove("off"); }
    else { fadeTo(0, 600); mBtn.classList.add("off"); }
  });

  /* ---------- 3) فتح الظرف ---------- */
  const env = $("#envelope");
  const heroSteps = $$("#hero .h-step, #hero .h-ink");
  // ترتيب ظهور عناصر الهيرو (زي الفيديو: البسملة ← الجملة ← الأسامي بتتكتب ← الباقي)
  const order = [".bism", ".h-kicker", ".nm:first-of-type", ".amp", ".nm:last-of-type", ".h-sub", ".h-date", ".scroll-cue"];
  const delays = [0, 0.5, 0.9, 1.8, 1.9, 3.0, 3.4, 4.2];
  order.forEach((s, i) => { const el = $("#hero " + s); if (el) el.style.setProperty("--d", delays[i] + "s"); });

  let opened = false;
  function openInvite() {
    if (opened) return;
    opened = true;
    try { navigator.vibrate && navigator.vibrate(18); } catch (e) {}
    music.volume = 0;
    music.play().then(() => { fadeTo(0.8, 2500); mBtn.hidden = false; }).catch(() => {});
    let revealed = false;
    const reveal = () => {
      if (revealed) return;
      revealed = true;
      vid.currentTime = 0; vid.play().catch(() => {});
      env.classList.add("reveal");
      document.body.classList.remove("locked");
      document.body.classList.add("play");
      petals.start();
      playBloom();
      onScroll();
      setTimeout(onScroll, 700);
      setTimeout(() => env.classList.add("gone"), 1400);
    };
    // لو فيه فيديو فتح الظرف: يشتغل للآخر وبعدين ندخل على الهيرو
    if (env.classList.contains("photo-mode") && envVideoOk && !reduce) {
      env.classList.add("open", "playing");
      envVid.currentTime = 0;
      envVid.play().catch(reveal);
      envVid.onended = reveal;
      // ندخل قبل آخر الفيديو بشوية عشان الانتقال يبقى ناعم
      envVid.ontimeupdate = () => { if (envVid.duration && envVid.currentTime > envVid.duration - 0.6) reveal(); };
      return;
    }
    env.classList.add("open");
    vid.play().catch(() => {});
    setTimeout(reveal, reduce ? 50 : 2300);
  }
  $("#seal").addEventListener("click", openInvite);

  $("#replay").addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
    document.body.classList.remove("play");
    document.body.classList.add("locked");
    env.classList.remove("gone", "reveal", "open", "playing");
    resetBloom();
    opened = false;
    void env.offsetWidth;
  });

  /* ---------- 4) مشهد التحوّل مع السكرول ---------- */
  const bloom = $("#bloom");
  const bSticky = $(".bloom-sticky");
  const bLines = $$(".bl-line", bloom);
  const venueMedia = $(".venue-media");
  const venue = $("#venue");
  const usStage = $("#usStage");
  // كلام أول مشهد بيظهر لوحده بالترتيب بعد الدخلة (من غير سكرول)
  const bTimes = [0.3, 2.2, 3.5, 4.8, 6.1];
  let bTimers = [];
  function resetBloom() {
    bTimers.forEach(clearTimeout); bTimers = [];
    bLines.forEach(l => l.classList.remove("on"));
    bloom.classList.remove("cue-on");
  }
  // الضغط على السهم ينزل للقسم اللي بعده
  $(".bl-cue").addEventListener("click", () => {
    scrollTo({ top: bloom.offsetTop + bloom.offsetHeight - 10, behavior: "smooth" });
  });
  function playBloom() {
    resetBloom();
    const t = reduce ? bTimes.map(() => 0) : bTimes;
    bLines.forEach((l, i) => bTimers.push(setTimeout(() => l.classList.add("on"), t[i] * 1000)));
    bTimers.push(setTimeout(() => bloom.classList.add("cue-on"), (t[t.length - 1] + 1.3) * 1000));
  }
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  function onScroll() {
    const vh = innerHeight;
    // bloom
    const r = bloom.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - vh)));
    bSticky.style.setProperty("--p", p.toFixed(4));
    bSticky.style.setProperty("--c", smooth(0.3, 0.62, p).toFixed(4));
    // parallax القاعة
    const vr = venue.getBoundingClientRect();
    if (vr.bottom > 0 && vr.top < vh) {
      const k = (vr.top + vr.height / 2 - vh / 2) / vh;
      venueMedia.style.transform = `translate3d(0,${(k * -14).toFixed(2)}%,0)`;
    }
    // صورتنا: الصورة أبطأ من القوس شوية (عمق)
    const ur = usStage.getBoundingClientRect();
    if (ur.bottom > 0 && ur.top < vh) {
      usStage.style.setProperty("--k", ((ur.top + ur.height / 2 - vh / 2) / vh).toFixed(3));
    }
    // الهيرو بيبهت وهو طالع
    const hr = hero.getBoundingClientRect();
    if (hr.bottom > 0) {
      const k = Math.min(1, -hr.top / hr.height);
      $(".hero-content").style.transform = `translate3d(0,${k * 60}px,0)`;
      $(".hero-content").style.opacity = 1 - k * 1.3;
    }
  }
  let ticking = false;
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { onScroll(); ticking = false; }); } }, { passive: true });
  addEventListener("resize", onScroll);
  onScroll();

  /* ---------- 5) ظهور العناصر مع السكرول ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { threshold: 0.18, rootMargin: "0px 0px -6% 0px" });
  // عناصر الحبر (ink) مقصوصة تقريبًا بالكامل، فمراقبتها بعتبة صفر
  const inkIo = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("in"); inkIo.unobserve(e.target); }
  }), { threshold: 0, rootMargin: "0px 0px -10% 0px" });
  function watch(list) {
    list.forEach(el => {
      if (el.dataset.rv === "ink") { inkIo.observe(el); return; }
      if (!el.style.getPropertyValue("--d")) {
        const sibs = [...el.parentElement.children].filter(x => x.classList.contains("rv") || x.classList.contains("ph"));
        el.style.setProperty("--d", (sibs.indexOf(el) * 0.12).toFixed(2) + "s");
      }
      io.observe(el);
    });
  }

  /* ---------- 6) صورتنا: دخول متدرّج لما توصل نص الشاشة ---------- */
  const usIo = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { usStage.classList.add("in"); setTimeout(() => usStage.classList.add("idle"), 2600); usIo.disconnect(); }
  }), { threshold: 0.35 });
  usIo.observe(usStage);
  watch($$(".rv"));
  $$(".corner").forEach(c => io.observe(c));

  /* ---------- 7) العد التنازلي ---------- */
  const target = new Date(C.dateISO).getTime();
  const cd = { D: $("#cdD"), H: $("#cdH"), M: $("#cdM"), S: $("#cdS") };
  const pad = n => String(n).padStart(2, "0");
  const toAr = s => s.replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
  function tick() {
    let d = Math.max(0, target - Date.now());
    if (d === 0) { $(".cd").hidden = true; $("#cdDone").hidden = false; return; }
    const v = { D: Math.floor(d / 864e5), H: Math.floor(d / 36e5) % 24, M: Math.floor(d / 6e4) % 60, S: Math.floor(d / 1e3) % 60 };
    for (const k in v) {
      const txt = pad(v[k]);
      if (cd[k].textContent !== txt) {
        cd[k].textContent = txt;
        cd[k].classList.remove("tick"); void cd[k].offsetWidth; cd[k].classList.add("tick");
      }
    }
  }
  tick(); setInterval(tick, 1000);

  /* ---------- 8) إضافة للتقويم ---------- */
  $("#calBtn").addEventListener("click", e => {
    e.preventDefault();
    const s = new Date(C.dateISO), en = new Date(s.getTime() + 4 * 36e5);
    const f = d => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//invite//AR", "BEGIN:VEVENT",
      "UID:" + s.getTime() + "@invite", "DTSTAMP:" + f(new Date()), "DTSTART:" + f(s), "DTEND:" + f(en),
      `SUMMARY:فرح ${C.groom} و ${C.bride}`, `LOCATION:${(C.venue + " - " + C.city).replace(/[,;]/g, m => "\\" + m)}`, `DESCRIPTION:${C.mapsUrl}`,
      "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", "DESCRIPTION:بكرة فرح علي وآية 🤍", "END:VALARM",
      "END:VEVENT", "END:VCALENDAR"
    ].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    a.download = "ali-aya.ics";
    a.click();
  });

  /* ---------- 10) بتلات ورد بتقع ---------- */
  const petals = (() => {
    const cv = $("#petals"), ctx = cv.getContext("2d");
    let W, H, dpr, list = [], run = false;
    const cols = [["#f4cfc4", "#d99a8b"], ["#f7ddd3", "#e2ab9c"], ["#eec2b5", "#c98676"], ["#fbe7df", "#e8b9aa"]];
    const size = () => { dpr = Math.min(2, devicePixelRatio || 1); W = cv.width = innerWidth * dpr; H = cv.height = innerHeight * dpr; };
    const mk = (top) => ({
      x: Math.random() * W, y: top ? -20 * dpr : Math.random() * H,
      s: (7 + Math.random() * 9) * dpr, vy: (0.35 + Math.random() * 0.6) * dpr,
      sw: Math.random() * Math.PI * 2, sws: 0.008 + Math.random() * 0.014, amp: (0.4 + Math.random() * 0.9) * dpr,
      r: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 0.03, flip: Math.random() * Math.PI * 2, vf: 0.02 + Math.random() * 0.03,
      c: cols[(Math.random() * cols.length) | 0], k: (Math.random() * 9) | 0
    });
    const pImgs = [];
    ["petal-1.png", "petal-2.png", "petal-3.png"].forEach(f => loadImg(f).then(i => i && pImgs.push(i)));
    function draw(p) {
      if (pImgs.length) {
        const im = pImgs[p.k % pImgs.length], w = p.s * 2.4, h = w * im.naturalHeight / im.naturalWidth;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
        ctx.scale(1, Math.abs(Math.cos(p.flip)) * 0.7 + 0.3);
        ctx.globalAlpha = 0.95; ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore();
        return;
      }
      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.scale(1, Math.abs(Math.cos(p.flip)) * 0.75 + 0.25);
      const g = ctx.createLinearGradient(0, -p.s, 0, p.s);
      g.addColorStop(0, p.c[0]); g.addColorStop(1, p.c[1]);
      ctx.fillStyle = g; ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(0, -p.s);
      ctx.bezierCurveTo(p.s * 0.9, -p.s * 0.6, p.s * 0.7, p.s * 0.7, 0, p.s);
      ctx.bezierCurveTo(-p.s * 0.7, p.s * 0.7, -p.s * 0.9, -p.s * 0.6, 0, -p.s);
      ctx.fill();
      ctx.restore();
    }
    function loop() {
      if (!run) return;
      ctx.clearRect(0, 0, W, H);
      for (const p of list) {
        p.sw += p.sws; p.y += p.vy; p.x += Math.sin(p.sw) * p.amp; p.r += p.vr; p.flip += p.vf;
        if (p.y > H + 30 * dpr) Object.assign(p, mk(true));
        draw(p);
      }
      requestAnimationFrame(loop);
    }
    addEventListener("resize", size);
    return {
      start() {
        if (run || reduce) return;
        size();
        const n = innerWidth < 600 ? 16 : 28;
        list = Array.from({ length: n }, () => mk(false));
        list.forEach(p => (p.y -= H));  // تبدأ من فوق
        run = true; loop();
      }
    };
  })();
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && !music.paused) music.pause();
    else if (!document.hidden && opened && !mBtn.classList.contains("off") && musicOk) music.play().catch(() => {});
  });
})();
