import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";

/* ============================================================
   BRAINROT TYCOON — клик-тайкун про итальянский нейрослоп
   ============================================================ */

const CAP_MASS = 8_000_000_000; // 8 млрд — всё человечество

const ANIMALS = [
  {
    id: "tralalero",
    tier: 0,
    name: "Tralalero Tralala",
    emoji: "🦈👟",
    baseCost: 50,
    tapBonus: 0.5,
    desc: "+0.5 к силе тапа за штуку",
  },
  {
    id: "bombardiro",
    tier: 0,
    name: "Bombardiro Crocodilo",
    emoji: "💣🐊",
    baseCost: 400,
    tapMoneyBonus: 4,
    desc: "+4 денег за клик за штуку",
  },
  {
    id: "patapim",
    tier: 0,
    name: "Brr Brr Patapim",
    emoji: "🌳🦵",
    baseCost: 2000,
    swipeRightBonus: 1,
    desc: "+1 к силе свайпа вправо (массовость)",
  },
  {
    id: "lirili",
    tier: 1,
    name: "Lirili Larila",
    emoji: "🐘🌵",
    baseCost: 12000,
    swipeLeftBonus: 6,
    unlockAt: 15000,
    desc: "+6 к силе свайпа влево (деньги)",
  },
  {
    id: "chimpanzini",
    tier: 1,
    name: "Chimpanzini Bananini",
    emoji: "🐒🍌",
    baseCost: 60000,
    passiveMass: 6,
    unlockAt: 15000,
    mechanic: "passive",
    desc: "ОСОБЫЙ: пассивно +6 массовости в секунду за штуку, без кликов",
  },
  {
    id: "ballerina",
    tier: 1,
    name: "Ballerina Cappuccina",
    emoji: "💃☕",
    baseCost: 250000,
    critChance: 0.015,
    unlockAt: 15000,
    desc: "+1.5% к шансу критического тапа (x3) за штуку",
  },
  {
    id: "trippi",
    tier: 2,
    name: "Trippi Troppi CEO",
    emoji: "🤵🐟",
    baseCost: 1_500_000,
    passiveMoney: 40,
    unlockAt: 8_000_000,
    mechanic: "passive",
    desc: "ОСОБЫЙ: пассивно +40 денег в секунду за штуку",
  },
  {
    id: "girafa",
    tier: 2,
    name: "Girafa Celestre",
    emoji: "🦒✨",
    baseCost: 7_000_000,
    unlockAt: 8_000_000,
    mechanic: "swipeUp",
    swipeUpBonus: 0.25,
    desc: "ОСОБЫЙ: открывает свайп ВВЕРХ — мощный взрыв массовости (КД 10с)",
  },
  {
    id: "undici",
    tier: 2,
    name: "Undici Undici",
    emoji: "⚽🦵",
    baseCost: 35_000_000,
    holidayBonus: 0.1,
    unlockAt: 8_000_000,
    desc: "+10% к бонусу лета/праздников за штуку",
  },
  {
    id: "matteo",
    tier: 3,
    name: "Matteo Multitouch Alien",
    emoji: "👽✌️",
    baseCost: 180_000_000,
    unlockAt: 600_000_000,
    mechanic: "multitouch",
    desc: "ОСОБЫЙ: открывает тап ДВУМЯ ПАЛЬЦАМИ (Ctrl+клик на ПК) — x3 к тапу",
  },
  {
    id: "galacticus",
    tier: 3,
    name: "Galacticus Crocodilo",
    emoji: "🌌🐊",
    baseCost: 900_000_000,
    globalMassMult: 0.15,
    unlockAt: 600_000_000,
    desc: "+15% к глобальному множителю массовости за штуку",
  },
  {
    id: "infinito",
    tier: 3,
    name: "Infinito Bombardino",
    emoji: "♾️💣",
    baseCost: 5_000_000_000,
    globalMoneyMult: 0.15,
    unlockAt: 600_000_000,
    desc: "+15% к глобальному множителю денег за штуку",
  },
];

const TIERS = [
  { id: 0, name: "Итальянская классика", unlockAt: 0 },
  { id: 1, name: "Мемные мутанты", unlockAt: 15000 },
  { id: 2, name: "Корпоративный брейнрот", unlockAt: 8_000_000 },
  { id: 3, name: "Космический брейнрот", unlockAt: 600_000_000 },
];

const HOLIDAYS = [
  { m: 0, d: 1, name: "Новый год" },
  { m: 1, d: 14, name: "День святого Валентина" },
  { m: 2, d: 8, name: "8 марта" },
  { m: 3, d: 1, name: "День дурака" },
  { m: 9, d: 31, name: "Хэллоуин" },
  { m: 11, d: 25, name: "Рождество" },
  { m: 11, d: 31, name: "Канун Нового года" },
];

const SAVE_KEY = "brainrot_tycoon_save_v1";
// URL вашего задеплоенного Ktor-бэкенда, например "https://api.brainrot.example.com".
// Если пусто — игра просто работает на localStorage без сервера/логина.
const API_BASE = import.meta.env.VITE_API_BASE || "";

function fmt(n) {
  if (n == null || isNaN(n)) return "0";
  const sign = n < 0 ? "-" : "";
  n = Math.abs(n);
  if (n < 1000) return sign + Math.floor(n).toString();
  const units = [
    { v: 1e9, s: "млрд" },
    { v: 1e6, s: "млн" },
    { v: 1e3, s: "тыс" },
  ];
  for (const u of units) {
    if (n >= u.v) return sign + (n / u.v).toFixed(2) + " " + u.s;
  }
  return sign + Math.floor(n).toString();
}

function startOfTodayGameDate() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function isSummerOrHoliday(date) {
  const m = date.getMonth();
  const isSummer = m === 5 || m === 6 || m === 7;
  const isHoliday = HOLIDAYS.some((h) => h.m === m && h.d === date.getDate());
  return { isSummer, isHoliday, active: isSummer || isHoliday };
}

const initialAnimalCounts = () =>
  Object.fromEntries(ANIMALS.map((a) => [a.id, 0]));

export default function BrainrotTycoon() {
  const [loaded, setLoaded] = useState(false);
  const [money, setMoney] = useState(0);
  const [mass, setMass] = useState(0);
  const [maxMass, setMaxMass] = useState(0);
  const [gameDay, setGameDay] = useState(0);
  const [animalCounts, setAnimalCounts] = useState(initialAnimalCounts());
  const [activeTierTab, setActiveTierTab] = useState(0);

  const [cooldowns, setCooldowns] = useState({ right: 0, left: 0, up: 0 });
  const [now, setNow] = useState(Date.now());

  const [tapFx, setTapFx] = useState([]); // floating +numbers
  const [toasts, setToasts] = useState([]);

  const [tiktok, setTiktok] = useState(null); // {x,y,until,expiresAt}
  const [tiktokBoostUntil, setTiktokBoostUntil] = useState(0);

  const startDateRef = useRef(startOfTodayGameDate());
  const pointerStart = useRef({ x: 0, y: 0 });
  const touchCountRef = useRef(0);
  const saveTimerRef = useRef(null);
  const savingRef = useRef(false);

  /* ---------- LOAD SAVE ----------
     В отдельном проекте window.storage недоступен (это API артефактов Claude).
     Здесь читаем из localStorage, а при наличии токена — сначала пробуем
     подтянуть свежее сохранение с бэкенда (см. API_BASE ниже). */
  useEffect(() => {
    (async () => {
      try {
        const token = localStorage.getItem("access_token");
        if (token && API_BASE) {
          try {
            const res = await fetch(`${API_BASE}/api/game/save`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            if (res.ok) {
              const s = await res.json();
              applySave(s);
              setLoaded(true);
              return;
            }
          } catch (e) {
            // бэкенд недоступен — используем локальное сохранение
          }
        }
        const raw = localStorage.getItem(SAVE_KEY);
        if (raw) {
          applySave(JSON.parse(raw));
          pushToast("Прогресс загружен ✅");
        }
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  function applySave(s) {
    setMoney(s.money || 0);
    setMass(s.mass || 0);
    setMaxMass(s.maxMass || s.mass || 0);
    setGameDay(s.gameDay || 0);
    setAnimalCounts({ ...initialAnimalCounts(), ...(s.animalCounts || {}) });
  }

  const pushToast = useCallback((text, kind = "info") => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, text, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  /* ---------- SAVE ---------- */
  const doSave = useCallback(async () => {
    if (savingRef.current) return;
    savingRef.current = true;
    try {
      const save = { money, mass, maxMass, gameDay, animalCounts, ts: Date.now() };
      // 1. Всегда пишем локально — мгновенно и работает офлайн
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));

      // 2. Если пользователь залогинен через OAuth — синкаем с бэкендом
      const token = localStorage.getItem("access_token");
      if (token && API_BASE) {
        await fetch(`${API_BASE}/api/game/save`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
          body: JSON.stringify({ money, mass, maxMass, gameDay, animalCounts }),
        }).catch(() => {}); // бэкенд недоступен — не критично, локальный сейв уже сделан
      }
    } finally {
      savingRef.current = false;
    }
  }, [money, mass, maxMass, gameDay, animalCounts]);

  useEffect(() => {
    if (!loaded) return;
    saveTimerRef.current = setInterval(doSave, 60000);
    const onHide = () => {
      if (document.visibilityState === "hidden") doSave();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("beforeunload", doSave);
    return () => {
      clearInterval(saveTimerRef.current);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("beforeunload", doSave);
    };
  }, [loaded, doSave]);

  /* ---------- DERIVED STATS ---------- */
  const stats = useMemo(() => {
    const c = (id) => animalCounts[id] || 0;
    const gameDate = new Date(startDateRef.current.getTime() + gameDay * 86400000);
    const season = isSummerOrHoliday(gameDate);

    const x = 1 + c("tralalero") * 0.5;
    const flatTapMoney = c("bombardiro") * 4;
    const swipeRightPower = x * 1.5 + c("patapim") * 1;
    const swipeLeftPower = x * 20 + c("lirili") * 6;
    const passiveMassPerSec = c("chimpanzini") * 6;
    const passiveMoneyPerSec = c("trippi") * 40;
    const critChance = Math.min(0.6, c("ballerina") * 0.015);
    const swipeUpUnlocked = c("girafa") >= 1;
    const swipeUpPower = x * 50 * (1 + c("girafa") * 0.25);
    const multitouchUnlocked = c("matteo") >= 1;
    const globalMassMult = 1 + c("galacticus") * 0.15;
    const globalMoneyMult = 1 + c("infinito") * 0.15;
    const holidayExtra = c("undici") * 0.1;

    const seasonMult = season.active ? 2 + holidayExtra : 1;
    const eventMult = Date.now() < tiktokBoostUntil ? 1.5 : 1;

    const massMult = globalMassMult * seasonMult * eventMult;
    const moneyMult = globalMoneyMult * eventMult;

    return {
      x,
      flatTapMoney,
      swipeRightPower,
      swipeLeftPower,
      passiveMassPerSec,
      passiveMoneyPerSec,
      critChance,
      swipeUpUnlocked,
      swipeUpPower,
      multitouchUnlocked,
      massMult,
      moneyMult,
      season,
      gameDate,
    };
  }, [animalCounts, gameDay, tiktokBoostUntil, now]);

  /* ---------- GAME TICK (1s = 1 день) ---------- */
  useEffect(() => {
    if (!loaded) return;
    const t = setInterval(() => {
      setGameDay((d) => d + 1);
      setNow(Date.now());
      if (stats.passiveMassPerSec > 0 || stats.passiveMoneyPerSec > 0) {
        setMass((m) => Math.min(CAP_MASS, m + stats.passiveMassPerSec * stats.massMult));
        setMoney((mo) => mo + stats.passiveMoneyPerSec * stats.moneyMult);
      }
    }, 1000);
    return () => clearInterval(t);
  }, [loaded, stats.passiveMassPerSec, stats.passiveMoneyPerSec, stats.massMult, stats.moneyMult]);

  useEffect(() => {
    setMaxMass((mm) => Math.max(mm, mass));
  }, [mass]);

  /* ---------- TIKTOK TREND EVENT ---------- */
  useEffect(() => {
    if (!loaded) return;
    let spawnTimeout;
    const scheduleSpawn = () => {
      const delay = 60000 + Math.random() * 60000; // 60-120s
      spawnTimeout = setTimeout(() => {
        setTiktok({
          x: 10 + Math.random() * 70,
          y: 15 + Math.random() * 60,
          expiresAt: Date.now() + 12000,
        });
      }, delay);
    };
    scheduleSpawn();
    return () => clearTimeout(spawnTimeout);
  }, [loaded, tiktok === null]);

  useEffect(() => {
    if (!tiktok) return;
    const move = setInterval(() => {
      setTiktok((tt) => {
        if (!tt) return tt;
        if (Date.now() > tt.expiresAt) return null;
        return {
          ...tt,
          x: Math.min(90, Math.max(5, tt.x + (Math.random() - 0.5) * 30)),
          y: Math.min(80, Math.max(10, tt.y + (Math.random() - 0.5) * 25)),
        };
      });
    }, 500);
    return () => clearInterval(move);
  }, [!!tiktok]);

  const grabTiktok = () => {
    setTiktok(null);
    setTiktokBoostUntil(Date.now() + 30000);
    pushToast("🔥 ТикТок тренд поймал! x1.5 к массовости и деньгам на 30 сек", "good");
  };

  /* ---------- ANGRY PARENTS EVENT ---------- */
  useEffect(() => {
    if (!loaded) return;
    let timeout;
    const schedule = () => {
      const delay = 30000 + Math.random() * 30000; // 30-60s
      timeout = setTimeout(() => {
        const pct = 0.1 + Math.random() * 0.05; // 10-15%
        setMass((m) => {
          const lost = m * pct;
          pushToast(`😡 Злые родители заблокировали приложение! -${(pct * 100).toFixed(1)}% массовости (-${fmt(lost)})`, "bad");
          return Math.max(0, m - lost);
        });
        schedule();
      }, delay);
    };
    schedule();
    return () => clearTimeout(timeout);
  }, [loaded, pushToast]);

  /* ---------- GESTURE HANDLING ---------- */
  const addFx = (text, x, y, color) => {
    const id = Math.random().toString(36).slice(2);
    setTapFx((f) => [...f, { id, text, x, y, color }]);
    setTimeout(() => setTapFx((f) => f.filter((z) => z.id !== id)), 900);
  };

  const doTap = useCallback(
    (px, py, multitouch = false) => {
      const crit = !multitouch && Math.random() < stats.critChance;
      const mult = multitouch ? 3 : crit ? 3 : 1;
      const massGain = stats.x * mult * stats.massMult;
      const moneyGain = (stats.x * mult * 10 + (multitouch ? 0 : stats.flatTapMoney)) * stats.moneyMult;
      setMass((m) => Math.min(CAP_MASS, m + massGain));
      setMoney((mo) => mo + moneyGain);
      addFx(
        `${multitouch ? "🖐 " : crit ? "💥 крит! " : ""}+${fmt(massGain)} / +${fmt(moneyGain)}`,
        px,
        py,
        multitouch ? "#ffd23f" : crit ? "#ff2ec4" : "#c6ff3d"
      );
    },
    [stats]
  );

  const doSwipeRight = useCallback(
    (px, py) => {
      if (now < cooldowns.right) return;
      const gain = stats.swipeRightPower * stats.massMult;
      setMass((m) => Math.min(CAP_MASS, m + gain));
      setCooldowns((c) => ({ ...c, right: Date.now() + 2000 }));
      addFx(`➡️ +${fmt(gain)} массовости`, px, py, "#35e7ff");
    },
    [cooldowns, now, stats]
  );

  const doSwipeLeft = useCallback(
    (px, py) => {
      if (now < cooldowns.left) return;
      const gain = stats.swipeLeftPower * stats.moneyMult;
      setMoney((mo) => mo + gain);
      setCooldowns((c) => ({ ...c, left: Date.now() + 2000 }));
      addFx(`⬅️ +${fmt(gain)} денег`, px, py, "#ff2ec4");
    },
    [cooldowns, now, stats]
  );

  const doSwipeUp = useCallback(
    (px, py) => {
      if (!stats.swipeUpUnlocked || now < cooldowns.up) return;
      const gain = stats.swipeUpPower * stats.massMult;
      setMass((m) => Math.min(CAP_MASS, m + gain));
      setCooldowns((c) => ({ ...c, up: Date.now() + 10000 }));
      addFx(`⬆️ ВЗРЫВ +${fmt(gain)} массовости!`, px, py, "#ffd23f");
    },
    [cooldowns, now, stats]
  );

  const processGesture = (dx, dy, px, py) => {
    const ax = Math.abs(dx),
      ay = Math.abs(dy);
    if (ax < 25 && ay < 25) {
      doTap(px, py, false);
      return;
    }
    if (ax > ay) {
      if (dx > 0) doSwipeRight(px, py);
      else doSwipeLeft(px, py);
    } else if (dy < 0) {
      doSwipeUp(px, py);
    }
  };

  const onMouseDown = (e) => {
    pointerStart.current = { x: e.clientX, y: e.clientY };
  };
  const onMouseUp = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left,
      py = e.clientY - rect.top;
    if (e.ctrlKey || e.metaKey) {
      if (stats.multitouchUnlocked) doTap(px, py, true);
      else pushToast("Мультитач ещё не открыт — купите Matteo Multitouch Alien", "bad");
      return;
    }
    const dx = e.clientX - pointerStart.current.x;
    const dy = e.clientY - pointerStart.current.y;
    processGesture(dx, dy, px, py);
  };

  const onTouchStart = (e) => {
    touchCountRef.current = e.touches.length;
    const t = e.touches[0];
    pointerStart.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const t = e.changedTouches[0];
    const px = t.clientX - rect.left,
      py = t.clientY - rect.top;
    if (touchCountRef.current >= 2) {
      if (stats.multitouchUnlocked) doTap(px, py, true);
      else pushToast("Мультитач ещё не открыт — купите Matteo Multitouch Alien", "bad");
      touchCountRef.current = 0;
      return;
    }
    const dx = t.clientX - pointerStart.current.x;
    const dy = t.clientY - pointerStart.current.y;
    processGesture(dx, dy, px, py);
  };

  /* ---------- SHOP ---------- */
  const costOf = (a) => Math.round(a.baseCost * Math.pow(1.15, animalCounts[a.id] || 0));

  const buy = (a) => {
    const cost = costOf(a);
    if (money < cost) {
      pushToast("Недостаточно денег 💸", "bad");
      return;
    }
    setMoney((m) => m - cost);
    setAnimalCounts((c) => ({ ...c, [a.id]: (c[a.id] || 0) + 1 }));
  };

  const tierUnlocked = (t) => maxMass >= t.unlockAt;

  const watchAd = () => {
    setMoney((m) => m + Math.max(500, money * 0.1));
    pushToast("📺 «Реклама» просмотрена — бонус к деньгам начислен (демо монетизации)", "good");
  };

  const progressPct = Math.min(100, (mass / CAP_MASS) * 100);

  const cd = (key) => Math.max(0, Math.ceil((cooldowns[key] - now) / 1000));

  return (
    <div style={styles.app}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@500;700&family=JetBrains+Mono:wght@500;700&display=swap');
        * { box-sizing: border-box; }
        .brm-root { font-family: 'Fredoka', system-ui, sans-serif; }
        .brm-mono { font-family: 'JetBrains Mono', monospace; }
        @keyframes floatUp { 0% { opacity:1; transform: translateY(0) scale(1);} 100% { opacity:0; transform: translateY(-60px) scale(1.15);} }
        @keyframes pulse { 0%,100% { transform: scale(1);} 50% { transform: scale(1.04);} }
        @keyframes wiggle { 0%,100% { transform: rotate(-3deg);} 50% { transform: rotate(3deg);} }
        .brm-tapzone:active { transform: scale(0.97); }
        .brm-shop-item:hover { border-color: #c6ff3d !important; }
        ::-webkit-scrollbar { width: 8px; }
        ::-webkit-scrollbar-thumb { background: #3a2a55; border-radius: 8px; }
        @media (max-width: 760px) {
          .brm-layout { grid-template-columns: 1fr !important; }
        }
      `}</style>

      <div className="brm-root" style={styles.layout} data-layout>
        <div className="brm-layout" style={styles.grid}>
          {/* LEFT: stats + tap zone */}
          <div style={styles.left}>
            <header style={styles.header}>
              <div>
                <div style={styles.title}>🧠 BRAINROT TYCOON</div>
                <div style={styles.subtitle}>
                  {stats.gameDate.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" })}
                  {" · "}день {gameDay}
                  {stats.season.active && (
                    <span style={{ color: "#ffd23f" }}>
                      {" "}
                      · {stats.season.isHoliday ? "🎉 праздник" : "☀️ лето"} (x2 массовости)
                    </span>
                  )}
                </div>
              </div>
            </header>

            <div style={styles.statsRow}>
              <div style={{ ...styles.statCard, borderColor: "#c6ff3d" }}>
                <div style={styles.statLabel}>МАССОВОСТЬ</div>
                <div className="brm-mono" style={{ ...styles.statValue, color: "#c6ff3d" }}>
                  {fmt(mass)} / 8 млрд
                </div>
                <div style={styles.progressOuter}>
                  <div style={{ ...styles.progressInner, width: `${progressPct}%` }} />
                </div>
                <div style={styles.statSub}>{progressPct.toFixed(4)}% населения Земли захвачено</div>
              </div>
              <div style={{ ...styles.statCard, borderColor: "#ff2ec4" }}>
                <div style={styles.statLabel}>ДЕНЬГИ</div>
                <div className="brm-mono" style={{ ...styles.statValue, color: "#ff2ec4" }}>
                  {fmt(money)} ₽
                </div>
                <div style={styles.statSub}>
                  {stats.passiveMoneyPerSec > 0 ? `+${fmt(stats.passiveMoneyPerSec * stats.moneyMult)}/сек пассивно` : "нет пассивного дохода"}
                </div>
              </div>
            </div>

            <div
              className="brm-tapzone"
              style={{
                ...styles.tapzone,
                animation: Date.now() < tiktokBoostUntil ? "pulse 0.6s infinite" : "none",
              }}
              onMouseDown={onMouseDown}
              onMouseUp={onMouseUp}
              onTouchStart={onTouchStart}
              onTouchEnd={onTouchEnd}
            >
              <div style={styles.tapEmoji}>🦈💣🐊</div>
              <div style={styles.tapHint}>ТАП — клик · ⬅️➡️ свайп · {stats.swipeUpUnlocked ? "⬆️ свайп · " : ""}{stats.multitouchUnlocked ? "✌️ 2 пальца/Ctrl+клик" : ""}</div>

              {tapFx.map((f) => (
                <div
                  key={f.id}
                  className="brm-mono"
                  style={{
                    position: "absolute",
                    left: f.x,
                    top: f.y,
                    color: f.color,
                    fontWeight: 700,
                    fontSize: 14,
                    pointerEvents: "none",
                    animation: "floatUp 0.9s ease-out forwards",
                    textShadow: "0 0 6px rgba(0,0,0,0.6)",
                  }}
                >
                  {f.text}
                </div>
              ))}

              {tiktok && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    grabTiktok();
                  }}
                  style={{
                    ...styles.tiktokBtn,
                    left: `${tiktok.x}%`,
                    top: `${tiktok.y}%`,
                  }}
                >
                  🎵 ТикТок тренд!!!
                </button>
              )}
            </div>

            <div style={styles.cooldownRow}>
              <CooldownBadge label="⬅️ Деньги x20" seconds={cd("left")} color="#ff2ec4" />
              <CooldownBadge label="➡️ Масса x1.5" seconds={cd("right")} color="#35e7ff" />
              {stats.swipeUpUnlocked && <CooldownBadge label="⬆️ Взрыв x50" seconds={cd("up")} color="#ffd23f" />}
            </div>

            <button style={styles.adBtn} onClick={watchAd}>
              📺 «Посмотреть рекламу» за бонус +10% денег (демо монетизации)
            </button>
          </div>

          {/* RIGHT: shop */}
          <div style={styles.right}>
            <div style={styles.tierTabs}>
              {TIERS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => tierUnlocked(t) && setActiveTierTab(t.id)}
                  style={{
                    ...styles.tierTab,
                    opacity: tierUnlocked(t) ? 1 : 0.4,
                    borderColor: activeTierTab === t.id ? "#c6ff3d" : "#3a2a55",
                    cursor: tierUnlocked(t) ? "pointer" : "not-allowed",
                  }}
                >
                  {tierUnlocked(t) ? t.name : `🔒 ${t.name}`}
                </button>
              ))}
            </div>

            <div style={styles.shopList}>
              {ANIMALS.filter((a) => a.tier === activeTierTab).map((a) => {
                const owned = animalCounts[a.id] || 0;
                const cost = costOf(a);
                const affordable = money >= cost;
                return (
                  <div key={a.id} className="brm-shop-item" style={styles.shopItem}>
                    <div style={styles.shopEmoji}>{a.emoji}</div>
                    <div style={{ flex: 1 }}>
                      <div style={styles.shopName}>
                        {a.name} {owned > 0 && <span style={{ color: "#c6ff3d" }}>x{owned}</span>}
                      </div>
                      <div style={styles.shopDesc}>{a.desc}</div>
                    </div>
                    <button
                      onClick={() => buy(a)}
                      disabled={!affordable}
                      style={{
                        ...styles.buyBtn,
                        opacity: affordable ? 1 : 0.4,
                        cursor: affordable ? "pointer" : "not-allowed",
                      }}
                      className="brm-mono"
                    >
                      {fmt(cost)} ₽
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div style={styles.toastWrap}>
        {toasts.map((t) => (
          <div key={t.id} style={{ ...styles.toast, borderColor: t.kind === "bad" ? "#ff2ec4" : t.kind === "good" ? "#c6ff3d" : "#35e7ff" }}>
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}

function CooldownBadge({ label, seconds, color }) {
  const ready = seconds <= 0;
  return (
    <div
      style={{
        ...styles.cdBadge,
        borderColor: ready ? color : "#3a2a55",
        color: ready ? color : "#8a7fa3",
      }}
    >
      {label} {ready ? "✓" : `${seconds}с`}
    </div>
  );
}

const styles = {
  app: {
    minHeight: "100vh",
    background: "radial-gradient(circle at 20% 0%, #1b0f2e 0%, #0d0716 60%)",
    color: "#f2eefb",
    padding: 12,
  },
  layout: { maxWidth: 1100, margin: "0 auto" },
  grid: {
    display: "grid",
    gridTemplateColumns: "1.1fr 0.9fr",
    gap: 16,
  },
  left: { display: "flex", flexDirection: "column", gap: 12 },
  right: { display: "flex", flexDirection: "column", gap: 10, minHeight: 0 },
  header: { display: "flex", justifyContent: "space-between", alignItems: "flex-end" },
  title: { fontSize: 24, fontWeight: 700, letterSpacing: 0.5 },
  subtitle: { fontSize: 12, color: "#a897c9", marginTop: 4 },
  statsRow: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 },
  statCard: {
    background: "#160c26",
    border: "2px solid",
    borderRadius: 14,
    padding: "10px 12px",
  },
  statLabel: { fontSize: 11, color: "#8a7fa3", fontWeight: 700, letterSpacing: 1 },
  statValue: { fontSize: 20, fontWeight: 700, marginTop: 2 },
  statSub: { fontSize: 11, color: "#8a7fa3", marginTop: 4 },
  progressOuter: {
    height: 8,
    background: "#241536",
    borderRadius: 6,
    marginTop: 6,
    overflow: "hidden",
  },
  progressInner: {
    height: "100%",
    background: "linear-gradient(90deg,#c6ff3d,#35e7ff)",
    borderRadius: 6,
    transition: "width 0.3s",
  },
  tapzone: {
    position: "relative",
    background: "linear-gradient(160deg,#201233,#150a24)",
    border: "2px dashed #3a2a55",
    borderRadius: 20,
    height: 260,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    userSelect: "none",
    touchAction: "none",
    cursor: "pointer",
    overflow: "hidden",
  },
  tapEmoji: { fontSize: 64, animation: "wiggle 2.4s ease-in-out infinite" },
  tapHint: { fontSize: 11, color: "#8a7fa3", marginTop: 10, textAlign: "center", padding: "0 20px" },
  tiktokBtn: {
    position: "absolute",
    transform: "translate(-50%,-50%)",
    background: "#ff2ec4",
    color: "#fff",
    border: "none",
    borderRadius: 999,
    padding: "8px 14px",
    fontWeight: 700,
    fontSize: 12,
    boxShadow: "0 0 20px #ff2ec4aa",
    cursor: "pointer",
    animation: "pulse 0.5s infinite",
  },
  cooldownRow: { display: "flex", gap: 8, flexWrap: "wrap" },
  cdBadge: {
    fontSize: 11,
    fontWeight: 700,
    border: "1.5px solid",
    borderRadius: 999,
    padding: "5px 10px",
  },
  adBtn: {
    background: "#241536",
    border: "1.5px solid #3a2a55",
    color: "#a897c9",
    borderRadius: 12,
    padding: "10px 12px",
    fontSize: 12,
    cursor: "pointer",
  },
  tierTabs: { display: "flex", flexWrap: "wrap", gap: 6 },
  tierTab: {
    background: "#160c26",
    border: "1.5px solid",
    borderRadius: 999,
    padding: "6px 10px",
    fontSize: 11,
    color: "#f2eefb",
    fontWeight: 700,
  },
  shopList: {
    display: "flex",
    flexDirection: "column",
    gap: 8,
    overflowY: "auto",
    maxHeight: 480,
    paddingRight: 4,
  },
  shopItem: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    background: "#160c26",
    border: "1.5px solid #3a2a55",
    borderRadius: 14,
    padding: 10,
  },
  shopEmoji: { fontSize: 26, width: 40, textAlign: "center" },
  shopName: { fontSize: 13, fontWeight: 700 },
  shopDesc: { fontSize: 11, color: "#8a7fa3", marginTop: 2 },
  buyBtn: {
    background: "#c6ff3d",
    color: "#0d0716",
    border: "none",
    borderRadius: 10,
    padding: "8px 10px",
    fontWeight: 700,
    fontSize: 12,
    whiteSpace: "nowrap",
  },
  toastWrap: {
    position: "fixed",
    bottom: 12,
    left: "50%",
    transform: "translateX(-50%)",
    display: "flex",
    flexDirection: "column",
    gap: 6,
    zIndex: 50,
    width: "min(92vw, 420px)",
  },
  toast: {
    background: "#160c26",
    border: "1.5px solid",
    borderRadius: 12,
    padding: "8px 12px",
    fontSize: 12,
    textAlign: "center",
  },
};
