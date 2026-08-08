"use strict";

/* ---------------------------------------------------------
   Time helpers
--------------------------------------------------------- */

function toMinutes(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function nowMinutes(d) {
  return d.getHours() * 60 + d.getMinutes();
}

function fmtClock(d) {
  return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

function fmtCountdown(mins) {
  if (mins <= 0) return "now";
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

function localDateStr(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// 'before' | 'today' | 'after'
function eventDay(d) {
  const today = localDateStr(d);
  if (today < EVENT_DATE) return "before";
  if (today > EVENT_DATE) return "after";
  return "today";
}

const DOORS_OPEN = Math.min(...STAGES.flatMap((s) => s.sets.map((x) => toMinutes(x.start))));
const DAY_END = Math.max(...STAGES.flatMap((s) => s.sets.map((x) => toMinutes(x.end))));

/* ---------------------------------------------------------
   Data helpers
--------------------------------------------------------- */

function setKey(stageId, artist, start) {
  return `${stageId}|${artist}|${start}`;
}

function stageStatus(stage, nowMin) {
  const sets = stage.sets;
  const current = sets.find((s) => nowMin >= toMinutes(s.start) && nowMin < toMinutes(s.end));
  const next = sets.find((s) => toMinutes(s.start) > nowMin);
  return { current, next };
}

function allTimedEntries() {
  const out = [];
  STAGES.forEach((stage) => {
    stage.sets.forEach((set) => {
      const plan = PERSONAL_PLAN.find((item) => item.stageId === stage.id && item.artist === set.artist);
      out.push({
        artist: set.artist,
        tag: set.tag,
        predicted: !!set.predicted,
        start: set.start,
        end: set.end,
        stageId: stage.id,
        stageLabel: stage.label,
        stageName: stage.name,
        color: stage.color,
        text: stage.text,
        key: setKey(stage.id, set.artist, set.start),
        timed: true,
        plan: plan || null,
      });
    });
  });
  return out;
}

function tagsHtml(entry) {
  let html = "";
  if (entry.tag) html += `<span class="artist-tag">${entry.tag}</span>`;
  if (entry.predicted) html += `<span class="artist-tag predicted-tag">Predicted</span>`;
  return html;
}

function riseAttrs(animate, index, stepMs) {
  if (!animate) return { cls: "", style: "" };
  return { cls: " rise-in", style: ` style="animation-delay:${Math.min(index, 14) * stepMs}ms"` };
}

/* ---------------------------------------------------------
   Favorites + priority (localStorage)
--------------------------------------------------------- */

const FAV_KEY = "mv2026-favorites";
const PRIORITY_DEFAULT = "want";
const PRIORITY_META = {
  must: { label: "Must see" },
  want: { label: "Want to see" },
  "if-time": { label: "If there's time" },
};

function loadFavs() {
  try {
    const saved = localStorage.getItem(FAV_KEY);
    if (saved !== null) return new Map(Object.entries(JSON.parse(saved)));

    return new Map(PERSONAL_PLAN.flatMap((item) => {
      const stage = STAGES.find((candidate) => candidate.id === item.stageId);
      const set = stage?.sets.find((candidate) => candidate.artist === item.artist);
      return set ? [[setKey(stage.id, set.artist, set.start), item.priority]] : [];
    }));
  } catch {
    return new Map();
  }
}

let favs = loadFavs();

function saveFavs() {
  localStorage.setItem(FAV_KEY, JSON.stringify(Object.fromEntries(favs)));
}

function isFav(key) {
  return favs.has(key);
}

function toggleFav(key) {
  if (favs.has(key)) favs.delete(key);
  else favs.set(key, PRIORITY_DEFAULT);
  saveFavs();
  renderVisible();
}

function setPriority(key, level) {
  if (!favs.has(key)) return;
  favs.set(key, level);
  saveFavs();
  renderVisible();
}

/* ---------------------------------------------------------
   Now view
--------------------------------------------------------- */

function renderNow(animate) {
  const now = new Date();
  const phase = eventDay(now);
  const banner = document.getElementById("nowStatusBanner");
  const cardsEl = document.getElementById("nowCards");

  if (phase === "before") {
    const doors = new Date(`${EVENT_DATE}T${String(DOORS_OPEN / 60 | 0).padStart(2, "0")}:${String(DOORS_OPEN % 60).padStart(2, "0")}:00`);
    const diffMin = Math.max(0, Math.round((doors - now) / 60000));
    const days = Math.floor(diffMin / 1440);
    const hours = Math.floor((diffMin % 1440) / 60);
    banner.innerHTML = `<div class="day-banner">
      <div class="big">${days}d ${hours}h to go</div>
      <div class="sub">Doors open 12:00, Sat 08 Aug at Burgess Park.</div>
    </div>`;
    cardsEl.innerHTML = "";
    return;
  }

  if (phase === "after") {
    banner.innerHTML = `<div class="day-banner">
      <div class="big">That's a wrap</div>
      <div class="sub">Maiden Voyage 2026 has been and gone. Thanks for being there — the full schedule's still here if you want to relive it.</div>
    </div>`;
    cardsEl.innerHTML = "";
    return;
  }

  const nm = nowMinutes(now);

  if (nm < DOORS_OPEN) {
    const diff = DOORS_OPEN - nm;
    banner.innerHTML = `<div class="day-banner">
      <div class="big">Doors open in ${fmtCountdown(diff)}</div>
      <div class="sub">First sets kick off at 12:00 across all four stages.</div>
    </div>`;
  } else if (nm > DAY_END) {
    banner.innerHTML = `<div class="day-banner">
      <div class="big">That's a wrap for today</div>
      <div class="sub">Thanks for coming. Safe home.</div>
    </div>`;
  } else {
    banner.innerHTML = "";
  }

  cardsEl.innerHTML = STAGES.map((stage, i) => renderStageCard(stage, nm, animate, i)).join("");

  cardsEl.querySelectorAll("[data-star]").forEach((btn) => {
    btn.addEventListener("click", () => toggleFav(btn.dataset.star));
  });
}

function renderStageCard(stage, nm, animate, index) {
  const { current, next } = stageStatus(stage, nm);
  const accent = stage.accent || stage.color;

  if (current) {
    const start = toMinutes(current.start);
    const end = toMinutes(current.end);
    const pct = Math.min(100, Math.max(0, ((nm - start) / (end - start)) * 100));
    const key = setKey(stage.id, current.artist, current.start);
    const starred = isFav(key) ? "is-starred" : "";

    const nextLine = next
      ? `<div class="next-line"><span class="next-label">Next</span> ${next.artist}${next.predicted ? " ?" : ""} <span class="next-time">${next.start} · in ${fmtCountdown(toMinutes(next.start) - nm)}</span></div>`
      : `<div class="next-line next-label">Last set today</div>`;

    const body = `
      <div class="status-row is-live"><span class="live-dot"></span>Live</div>
      <div class="now-artist">
        <span class="now-artist-name">${current.artist}</span>
        ${tagsHtml(current)}
      </div>
      <div class="now-time">${current.start} – ${current.end}</div>
      <div class="progress-track"><div class="progress-fill" style="width:${pct}%;background:${accent}"></div></div>
      ${nextLine}
    `;
    return stageCardWrap(stage, body, key, starred, animate, index);
  }

  if (next) {
    const key = setKey(stage.id, next.artist, next.start);
    const starred = isFav(key) ? "is-starred" : "";
    const body = `
      <div class="status-row"><span class="live-dot"></span>Next</div>
      <div class="now-artist">
        <span class="now-artist-name">${next.artist}</span>
        ${tagsHtml(next)}
      </div>
      <div class="now-time">Starts ${next.start}</div>
      <div class="progress-track"><div class="progress-fill" style="width:0%;background:${accent}"></div></div>
      <div class="next-line next-label">Starts in ${fmtCountdown(toMinutes(next.start) - nm)}</div>
    `;
    return stageCardWrap(stage, body, key, starred, animate, index);
  }

  const body = `<p class="wrap-msg">Wrapped for today.</p>`;
  return stageCardWrap(stage, body, null, "", animate, index);
}

function stageCardWrap(stage, bodyHtml, favKey, starredClass, animate, index) {
  const cls = animate ? "stage-card rise-in" : "stage-card";
  const style = animate ? ` style="animation-delay:${index * 45}ms"` : "";
  return `<div class="${cls}"${style}>
    <div class="stage-card-head" style="background:${stage.color};color:${stage.text}">
      <span>${stage.label}${stage.label !== stage.name ? ` · ${stage.name}` : ""}</span>
      ${favKey ? `<button class="star-btn ${starredClass}" data-star="${favKey}" style="color:${starredClass ? "#ffce54" : stage.text}" aria-label="Favorite">${starredClass ? "★" : "☆"}</button>` : ""}
    </div>
    <div class="stage-card-body">${bodyHtml}</div>
  </div>`;
}

/* ---------------------------------------------------------
   Schedule view
--------------------------------------------------------- */

let scheduleFilter = "all";

const SHORT_LABEL = { main: "Main", plant: "Plant", howl: "HOWL", unfold: "UNFOLD" };

function renderStageFilter() {
  const el = document.getElementById("stageFilter");
  const chips = [{ id: "all", label: "All", color: "#f5f5f7", text: "#0b0b0d" }].concat(
    STAGES.map((s) => ({ id: s.id, label: SHORT_LABEL[s.id] || s.label, color: s.color, text: s.text }))
  );
  el.innerHTML = chips
    .map((c) => {
      const active = c.id === scheduleFilter;
      const style = active ? `background:${c.color};color:${c.text};border-color:transparent` : "";
      return `<button class="filter-chip ${active ? "is-active" : ""}" data-filter="${c.id}" style="${style}">${c.label}</button>`;
    })
    .join("");
  el.querySelectorAll("[data-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      scheduleFilter = btn.dataset.filter;
      renderSchedule(false, true);
    });
  });
}

function renderSchedule(scrollToNow, animate) {
  renderStageFilter();
  const nm = nowMinutes(new Date());
  const today = eventDay(new Date()) === "today";
  const viewEl = document.getElementById("view-schedule");
  const prevScroll = viewEl.scrollTop;

  let entries = allTimedEntries();
  if (scheduleFilter !== "all") entries = entries.filter((e) => e.stageId === scheduleFilter);
  entries.sort((a, b) => toMinutes(a.start) - toMinutes(b.start) || a.stageLabel.localeCompare(b.stageLabel));

  const listEl = document.getElementById("scheduleList");
  let html = "";
  let lastTime = null;
  let currentRowKey = null;

  if (scheduleFilter === "unfold") {
    const stage = STAGES.find((s) => s.id === "unfold");
    html += `<p class="empty-state">${stage.note}</p>`;
  }

  entries.forEach((e, i) => {
    if (scheduleFilter === "all" && e.start !== lastTime) {
      html += `<div class="time-divider">${e.start}</div>`;
      lastTime = e.start;
    }
    const startM = toMinutes(e.start);
    const endM = toMinutes(e.end);
    const isPast = today && nm >= endM;
    const isCurrent = today && nm >= startM && nm < endM;
    if (isCurrent && !currentRowKey) currentRowKey = e.key;
    const starred = isFav(e.key);
    const rise = riseAttrs(animate, i, 25);

    html += `<div class="set-row ${isPast ? "is-past" : ""} ${isCurrent ? "is-current" : ""}${rise.cls}" data-key="${e.key}" id="row-${e.key.replace(/[^a-z0-9]/gi, "")}"${rise.style}>
      <div class="set-stage-bar" style="background:${e.color}"></div>
      <div class="set-time">${e.start}<br>${e.end}</div>
      <div class="set-main">
        <div class="set-artist">${e.artist}${tagsHtml(e)}${isCurrent ? `<span class="now-chip">LIVE</span>` : ""}</div>
        <div class="set-stage-label">${e.stageLabel} · ${e.stageName}</div>
      </div>
      <button class="star-btn ${starred ? "is-starred" : ""}" data-star="${e.key}" aria-label="Favorite">${starred ? "★" : "☆"}</button>
    </div>`;
  });

  listEl.innerHTML = html || `<p class="empty-state">Nothing here.</p>`;
  listEl.querySelectorAll("[data-star]").forEach((btn) => {
    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      toggleFav(btn.dataset.star);
    });
  });

  if (scrollToNow) {
    const anchorKey = currentRowKey || (entries.find((e) => toMinutes(e.start) > nm) || {}).key;
    if (anchorKey) {
      requestAnimationFrame(() => {
        const row = document.getElementById(`row-${anchorKey.replace(/[^a-z0-9]/gi, "")}`);
        if (row) row.scrollIntoView({ block: "center" });
      });
    }
  } else {
    viewEl.scrollTop = prevScroll;
  }
}

/* ---------------------------------------------------------
   Lineup / search / my lineup
--------------------------------------------------------- */

let lineupMode = "starred";
let searchTerm = "";

function renderLineup(animate) {
  const listEl = document.getElementById("lineupList");
  const clashEl = document.getElementById("clashWarning");
  const skippedEl = document.getElementById("skippedClashes");
  const viewEl = document.getElementById("view-lineup");
  const prevScroll = viewEl.scrollTop;
  let entries = allTimedEntries();

  if (lineupMode === "starred") {
    entries = entries.filter((e) => isFav(e.key));
    entries.sort((a, b) => toMinutes(a.start) - toMinutes(b.start));

    const clashes = [];
    for (let i = 0; i < entries.length; i++) {
      for (let j = i + 1; j < entries.length; j++) {
        const a = entries[i], b = entries[j];
        if (a.stageId === b.stageId) continue;
        const aS = toMinutes(a.plan?.start || a.start), aE = toMinutes(a.plan?.end || a.end);
        const bS = toMinutes(b.plan?.start || b.start), bE = toMinutes(b.plan?.end || b.end);
        if (aS < bE && bS < aE) clashes.push(`${a.artist} clashes with ${b.artist}`);
      }
    }
    if (clashes.length) {
      clashEl.hidden = false;
      clashEl.innerHTML = clashes.map((c) => `<div>${c}</div>`).join("");
    } else {
      clashEl.hidden = true;
    }
    skippedEl.innerHTML = `<details><summary>Skipped because of clashes</summary><div class="skipped-list">${SKIPPED_CLASHES.map((item) => `<div><strong>${item.artist}</strong><span>${item.reason}</span></div>`).join("")}</div></details>`;
  } else {
    clashEl.hidden = true;
    skippedEl.innerHTML = "";
    entries.sort((a, b) => a.artist.localeCompare(b.artist));
  }

  if (searchTerm) {
    entries = entries.filter((e) => e.artist.toLowerCase().includes(searchTerm));
  }

  if (!entries.length) {
    listEl.innerHTML =
      lineupMode === "starred"
        ? `<p class="empty-state">Star sets you don't want to miss — they'll show up here.</p>`
        : `<p class="empty-state">No artist matches "${searchTerm}".</p>`;
    viewEl.scrollTop = prevScroll;
    return;
  }

  listEl.innerHTML = entries
    .map((e, i) => {
      const starred = isFav(e.key);
      const level = favs.get(e.key) || PRIORITY_DEFAULT;
      const priorityClass = lineupMode === "starred" ? ` priority-${level}` : "";
      const rise = riseAttrs(animate, i, 25);
      const displayStart = e.plan?.start || e.start;
      const displayEnd = e.plan?.end || e.end;
      const planNote = e.plan ? `<div class="plan-note">${e.plan.note}</div>` : "";

      const priorityRow =
        lineupMode === "starred"
          ? `<div class="priority-row">
              ${Object.keys(PRIORITY_META)
                .map(
                  (lvl) =>
                    `<button class="priority-btn ${lvl === level ? "is-active" : ""}" data-priority="${lvl}" data-key="${e.key}">${PRIORITY_META[lvl].label}</button>`
                )
                .join("")}
            </div>`
          : "";

      return `<div class="set-row${priorityClass}${rise.cls}"${rise.style}>
        <div class="set-stage-bar" style="background:${e.color}"></div>
        <div class="set-main">
          <div class="set-artist">${e.artist}${tagsHtml(e)}</div>
          <div class="set-stage-label">${e.stageLabel} · ${displayStart} – ${displayEnd}</div>
          ${planNote}
          ${priorityRow}
        </div>
        <button class="star-btn ${starred ? "is-starred" : ""}" data-star="${e.key}" aria-label="Favorite">${starred ? "★" : "☆"}</button>
      </div>`;
    })
    .join("");

  listEl.querySelectorAll("[data-star]").forEach((btn) => {
    btn.addEventListener("click", () => toggleFav(btn.dataset.star));
  });
  listEl.querySelectorAll("[data-priority]").forEach((btn) => {
    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      setPriority(btn.dataset.key, btn.dataset.priority);
    });
  });

  viewEl.scrollTop = prevScroll;
}

/* ---------------------------------------------------------
   Tabs
--------------------------------------------------------- */

function switchTab(tab) {
  document.querySelectorAll(".view").forEach((v) => (v.hidden = v.dataset.view !== tab));
  document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("is-active", b.dataset.tab === tab));
  if (tab === "now") renderNow(true);
  if (tab === "schedule") renderSchedule(true, true);
  if (tab === "lineup") renderLineup(true);
}

document.getElementById("tabbar").addEventListener("click", (e) => {
  const btn = e.target.closest(".tab");
  if (btn) switchTab(btn.dataset.tab);
});

document.querySelectorAll("[data-lineup-mode]").forEach((btn) => {
  btn.addEventListener("click", () => {
    lineupMode = btn.dataset.lineupMode;
    document.querySelectorAll("[data-lineup-mode]").forEach((b) => b.classList.toggle("is-active", b === btn));
    renderLineup(true);
  });
});

document.getElementById("searchInput").addEventListener("input", (e) => {
  searchTerm = e.target.value.trim().toLowerCase();
  renderLineup(false);
});

/* ---------------------------------------------------------
   Map pinch-zoom / pan
--------------------------------------------------------- */

function initMapZoom() {
  const wrap = document.getElementById("mapWrap");
  const img = document.getElementById("mapImg");
  let scale = 1, tx = 0, ty = 0;
  let startDist = 0, startScale = 1;
  let startTx = 0, startTy = 0, startX = 0, startY = 0;
  let lastTap = 0;

  function apply() {
    img.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
  }

  function clamp() {
    const rect = wrap.getBoundingClientRect();
    const w = rect.width * scale;
    const h = img.offsetHeight * (rect.width / img.naturalWidth || 1) * scale;
    const minTx = Math.min(0, rect.width - w);
    const minTy = Math.min(0, rect.height - h);
    tx = Math.max(minTx, Math.min(0, tx));
    ty = Math.max(minTy, Math.min(0, ty));
  }

  function dist(t) {
    const dx = t[0].clientX - t[1].clientX;
    const dy = t[0].clientY - t[1].clientY;
    return Math.hypot(dx, dy);
  }

  function zoomStep(factor) {
    const rect = wrap.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const imgX = (cx - tx) / scale;
    const imgY = (cy - ty) / scale;
    scale = Math.min(4, Math.max(1, scale * factor));
    tx = cx - imgX * scale;
    ty = cy - imgY * scale;
    clamp();
    apply();
  }

  wrap.addEventListener("touchstart", (e) => {
    if (e.touches.length === 2) {
      startDist = dist(e.touches);
      startScale = scale;
    } else if (e.touches.length === 1) {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      startTx = tx;
      startTy = ty;

      const now = Date.now();
      if (now - lastTap < 280) {
        scale = scale > 1 ? 1 : 2.5;
        if (scale === 1) { tx = 0; ty = 0; }
        clamp();
        apply();
      }
      lastTap = now;
    }
  }, { passive: true });

  wrap.addEventListener("touchmove", (e) => {
    if (e.touches.length === 2) {
      e.preventDefault();
      const d = dist(e.touches);
      scale = Math.min(4, Math.max(1, startScale * (d / startDist)));
      clamp();
      apply();
    } else if (e.touches.length === 1 && scale > 1) {
      e.preventDefault();
      tx = startTx + (e.touches[0].clientX - startX);
      ty = startTy + (e.touches[0].clientY - startY);
      clamp();
      apply();
    }
  }, { passive: false });

  document.getElementById("mapZoomIn").addEventListener("click", () => zoomStep(1.4));
  document.getElementById("mapZoomOut").addEventListener("click", () => zoomStep(1 / 1.4));
  document.getElementById("mapReset").addEventListener("click", () => {
    scale = 1; tx = 0; ty = 0;
    apply();
  });
}

/* ---------------------------------------------------------
   Agent tools
--------------------------------------------------------- */

function publicSet(entry) {
  return {
    artist: entry.artist,
    stage: entry.stageLabel,
    stageHost: entry.stageName,
    start: entry.start,
    end: entry.end,
    predicted: entry.predicted,
  };
}

const agentTools = [
  {
    name: "search_festival_schedule",
    title: "Search the Maiden Voyage schedule",
    description: "Find artists and sets in the public Maiden Voyage Festival 2026 schedule.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Artist or stage name to search for." },
      },
      required: ["query"],
      additionalProperties: false,
    },
    execute: async (input) => {
      const query = typeof input.query === "string" ? input.query.trim().toLowerCase() : "";
      if (!query) return { sets: [], message: "Add an artist or stage name." };
      const sets = allTimedEntries()
        .filter((entry) => `${entry.artist} ${entry.stageLabel} ${entry.stageName}`.toLowerCase().includes(query))
        .map(publicSet);
      return {
        festival: "Maiden Voyage Festival 2026",
        date: EVENT_DATE,
        location: "Burgess Park, London",
        sets,
        warning: sets.some((set) => set.predicted) ? "Treat UNFOLD times as our best guess until they appear on the official festival poster." : null,
      };
    },
    annotations: { readOnlyHint: true, untrustedContentHint: false },
  },
  {
    name: "get_personal_festival_plan",
    title: "Get the personal Maiden Voyage plan",
    description: "Return the built-in personal itinerary, priorities, timings, and clash decisions for Maiden Voyage Festival 2026.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: async () => ({
      festival: "Maiden Voyage Festival 2026",
      date: EVENT_DATE,
      location: "Burgess Park, London",
      schedule: PERSONAL_PLAN.map((item) => ({
        time: `${item.start}-${item.end}`,
        stage: STAGES.find((stage) => stage.id === item.stageId)?.label,
        artist: item.artist,
        priority: item.priority,
        note: item.note,
      })),
      skippedBecauseOfClashes: SKIPPED_CLASHES,
      warning: "Treat UNFOLD times as our best guess until they appear on the official festival poster.",
    }),
    annotations: { readOnlyHint: true, untrustedContentHint: false },
  },
];

function registerAgentTools() {
  const contexts = [document.modelContext, navigator.modelContext].filter(Boolean);
  contexts.forEach((context) => {
    if (typeof context.registerTool === "function") {
      agentTools.forEach((tool) => void context.registerTool(tool).catch(() => {}));
    } else if (typeof context.provideContext === "function") {
      context.provideContext({ tools: agentTools });
    }
  });
}

/* ---------------------------------------------------------
   Clock + render loop
--------------------------------------------------------- */

function tickClock() {
  document.getElementById("clock").textContent = fmtClock(new Date());
}

function renderVisible() {
  renderNow(false);
  if (!document.getElementById("view-schedule").hidden) renderSchedule(false, false);
  if (!document.getElementById("view-lineup").hidden) renderLineup(false);
}

function init() {
  tickClock();
  renderNow(true);
  renderSchedule(false, false);
  renderLineup(false);
  initMapZoom();
  registerAgentTools();

  setInterval(() => {
    tickClock();
    renderVisible();
  }, 20000);

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    });
  }
}

init();
