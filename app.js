import { SITE_CONTENT } from "./content.js";
import { DGD_GEOMETRY } from "./dgd-geometry.js";
import { mountDgdScene } from "./dgd-scene.js";

const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Build exact crisp SVG monogram from extracted logo vectors */
function createDgdSvg({ darkSurface = false, onlyCobalt = false, strokeOnly = false, monoColor = null } = {}) {
  const [vw, vh] = DGD_GEOMETRY.viewBox;
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", `0 0 ${vw} ${vh}`);
  svg.setAttribute("fill", "none");

  for (const piece of DGD_GEOMETRY.pieces) {
    if (onlyCobalt && piece.material !== "cobalt") continue;
    const poly = document.createElementNS(ns, "polygon");
    poly.setAttribute("points", piece.outerPx.map(([x, y]) => `${x},${y}`).join(" "));

    if (strokeOnly) {
      poly.setAttribute("fill", "none");
      poly.setAttribute("stroke", monoColor || "#4f92f2");
      poly.setAttribute("stroke-width", "3.2");
    } else if (monoColor) {
      poly.setAttribute("fill", monoColor);
    } else if (piece.material === "cobalt") {
      poly.setAttribute("fill", darkSurface ? "#4c8ef0" : "#1557b0");
    } else {
      poly.setAttribute("fill", darkSurface ? "#f4f5f7" : "#24272e");
    }
    svg.appendChild(poly);
  }
  return svg;
}

/* Inject crisp marks */
const headerMark = document.getElementById("header-brand-mark");
const footerMark = document.getElementById("footer-brand-mark");
const portraitGeo = document.getElementById("portrait-geo");

if (headerMark) headerMark.appendChild(createDgdSvg({ darkSurface: false }));
if (footerMark) footerMark.appendChild(createDgdSvg({ darkSurface: true }));
if (portraitGeo) portraitGeo.appendChild(createDgdSvg({ monoColor: "#ffffff", strokeOnly: true }));

/* Hero content hydration */
document.getElementById("hero-lead").textContent = SITE_CONTENT.brand.heroLead;
document.getElementById("footer-copy").textContent = `© ${SITE_CONTENT.brand.year} ${SITE_CONTENT.brand.name}`;

/* Sticky header + scroll progress hairline */
const header = document.getElementById("site-header");
const onScrollHeader = () => header.classList.toggle("is-scrolled", window.scrollY > 12);
onScrollHeader();
window.addEventListener("scroll", onScrollHeader, { passive: true });

/* Smooth Mobile Menu (interruptible CSS transition) */
const menuToggle = document.getElementById("menu-toggle");
const mobileMenu = document.getElementById("mobile-menu");
const setMobileMenu = (open) => {
  if (!open && mobileMenu.contains(document.activeElement)) {
    menuToggle.focus({ preventScroll: true });
  }
  menuToggle.setAttribute("aria-expanded", String(open));
  mobileMenu.dataset.open = String(open);
  mobileMenu.setAttribute("aria-hidden", String(!open));
};
menuToggle.addEventListener("click", () => {
  const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
  setMobileMenu(!isOpen);
});
mobileMenu.querySelectorAll("a").forEach((a) => {
  a.addEventListener("click", () => setMobileMenu(false));
});

const sectionLinks = document.querySelectorAll('a[href^="#"]:not(.skip-link)');
let sectionScrollFrame = null;
let previousScrollBehavior = null;

const cancelSectionScroll = () => {
  if (sectionScrollFrame !== null) {
    cancelAnimationFrame(sectionScrollFrame);
    sectionScrollFrame = null;
  }
  if (previousScrollBehavior !== null) {
    document.documentElement.style.scrollBehavior = previousScrollBehavior;
    previousScrollBehavior = null;
  }
};

const scrollToSection = (target, updateHistory = false) => {
  cancelSectionScroll();
  if (updateHistory && window.location.hash !== `#${target.id}`) {
    window.history.pushState(null, "", `#${target.id}`);
  }

  const scrollPadding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 0);
  const targetY = Math.max(
    0,
    Math.min(maxScroll, target.getBoundingClientRect().top + window.scrollY - scrollPadding)
  );
  const startY = window.scrollY;
  const distance = targetY - startY;

  if (Math.abs(distance) < 1) {
    const scrollBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = "auto";
    window.scrollTo(0, targetY);
    document.documentElement.style.scrollBehavior = scrollBehavior;
    return;
  }

  const duration = prefersReduced
    ? Math.min(720, Math.max(420, Math.abs(distance) * 0.45))
    : Math.min(1150, Math.max(680, Math.abs(distance) * 0.68));
  previousScrollBehavior = document.documentElement.style.scrollBehavior;
  document.documentElement.style.scrollBehavior = "auto";
  let startTime;
  const step = (timestamp) => {
    if (startTime === undefined) startTime = timestamp;
    const progress = Math.min((timestamp - startTime) / duration, 1);
    const eased =
      progress < 0.5
        ? 4 * progress * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 3) / 2;
    window.scrollTo(0, startY + distance * eased);

    if (progress < 1) {
      sectionScrollFrame = requestAnimationFrame(step);
    } else {
      sectionScrollFrame = null;
      document.documentElement.style.scrollBehavior = previousScrollBehavior;
      previousScrollBehavior = null;
    }
  };
  sectionScrollFrame = requestAnimationFrame(step);
};

sectionLinks.forEach((link) => {
  link.addEventListener("click", (event) => {
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    event.preventDefault();
    scrollToSection(target, true);
  });
});

window.addEventListener("wheel", cancelSectionScroll, { passive: true });
window.addEventListener("touchstart", cancelSectionScroll, { passive: true });
window.addEventListener("pointerdown", cancelSectionScroll, { passive: true });
window.addEventListener("popstate", () => {
  const target = document.getElementById(window.location.hash.slice(1)) || document.getElementById("inicio");
  scrollToSection(target);
});

const mainNav = document.querySelector(".main-nav");
const navSignal = mainNav && mainNav.querySelector(".nav-signal");
let navSignalLink = null;

function positionNavSignal(link) {
  if (!mainNav || !navSignal || !link) return;
  const navRect = mainNav.getBoundingClientRect();
  const linkRect = link.getBoundingClientRect();
  const width = Math.min(20, linkRect.width);
  const x = linkRect.left - navRect.left + (linkRect.width - width) / 2;
  navSignal.style.width = `${width}px`;
  navSignal.style.transform = `translate3d(${x}px, 0, 0)`;
  navSignal.style.opacity = "1";
  navSignalLink = link;
}

function hideNavSignal() {
  if (navSignal) navSignal.style.opacity = "0";
  navSignalLink = null;
}

if (mainNav && navSignal) {
  mainNav.addEventListener("pointerover", (event) => {
    const link = event.target instanceof Element ? event.target.closest("a") : null;
    if (link && mainNav.contains(link)) positionNavSignal(link);
  });
  mainNav.addEventListener("pointerleave", () => {
    if (!mainNav.contains(document.activeElement)) hideNavSignal();
  });
  mainNav.addEventListener("focusin", (event) => {
    const link = event.target instanceof Element ? event.target.closest("a") : null;
    if (link && mainNav.contains(link)) positionNavSignal(link);
  });
  mainNav.addEventListener("focusout", (event) => {
    if (!event.relatedTarget || !mainNav.contains(event.relatedTarget)) {
      if (!mainNav.matches(":hover")) hideNavSignal();
    }
  });
  window.addEventListener("resize", () => {
    if (navSignalLink) positionNavSignal(navSignalLink);
  });
}

/* Sliding Active Pill Tabs Engine (GPU transform + width) */
const tabGroups = [];
function positionPill(group) {
  const pill = group.querySelector(".tab-pill");
  const active = group.querySelector(".is-active");
  if (!pill || !active) return;
  const x = active.offsetLeft;
  const y = active.offsetTop;
  pill.style.width = `${active.offsetWidth}px`;
  pill.style.height = `${active.offsetHeight}px`;
  pill.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  pill.style.opacity = "1";
}
document.querySelectorAll("[data-sliding-tabs]").forEach((group) => {
  tabGroups.push(group);
  requestAnimationFrame(() => positionPill(group));
});
window.addEventListener("resize", () => {
  tabGroups.forEach(positionPill);
});
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => tabGroups.forEach(positionPill));
}

/* Blur-masked crossfade swap helper (Emil Kowalski) */
const swapTimers = new WeakMap();
function swapWithBlur(container, updateFn) {
  if (!container) {
    updateFn();
    return;
  }
  const prevTimer = swapTimers.get(container);
  if (prevTimer) clearTimeout(prevTimer);

  if (prefersReduced) {
    container.classList.add("is-swapping");
    updateFn();
    requestAnimationFrame(() => container.classList.remove("is-swapping"));
    return;
  }

  container.classList.add("is-swapping");
  const t = setTimeout(() => {
    updateFn();
    requestAnimationFrame(() => container.classList.remove("is-swapping"));
  }, 115);
  swapTimers.set(container, t);
}

/* Mount Real Three.js 3D Monogram */
const webglMount = document.getElementById("webgl-mount");
const webglFallback = document.getElementById("webgl-fallback");
const heroInteractionArea = document.getElementById("inicio");
const dgd3d = mountDgdScene(webglMount, webglFallback, heroInteractionArea);

const btnExplode = document.getElementById("btn-explode");
const btnXray = document.getElementById("btn-xray");
const btnReset = document.getElementById("btn-reset");
let exploded = false;
let xray = false;

if (dgd3d) {
  btnExplode.addEventListener("click", () => {
    exploded = !exploded;
    btnExplode.setAttribute("aria-pressed", String(exploded));
    btnExplode.textContent = exploded ? "Unir peças" : "Separar peças";
    dgd3d.setExploded(exploded);
  });

  btnXray.addEventListener("click", () => {
    xray = !xray;
    btnXray.setAttribute("aria-pressed", String(xray));
    btnXray.textContent = xray ? "Ver material" : "Ver malha";
    dgd3d.setXray(xray);
  });

  btnReset.addEventListener("click", () => {
    exploded = false;
    xray = false;
    btnExplode.setAttribute("aria-pressed", "false");
    btnExplode.textContent = "Separar peças";
    btnXray.setAttribute("aria-pressed", "false");
    btnXray.textContent = "Ver malha";
    dgd3d.reset();
  });
} else {
  btnExplode.disabled = true;
  btnXray.disabled = true;
  btnReset.disabled = true;
}

function renderProjectMedia(project) {
  if (project.imageUrl) {
    return `<div class="proj-frame"><img src="${project.imageUrl}" alt="${project.title}" /></div>`;
  }
  return `<div class="proj-frame project-media-placeholder"><span>Imagem não disponível</span></div>`;
}

/* Render Projects (Visual + List modes) */
const visualWrap = document.getElementById("projects-visual");
const listWrap = document.getElementById("projects-list");
const projectsStage = document.getElementById("projects-stage");
const visibleProjects = SITE_CONTENT.projects.filter((project) => !project.sample);

visualWrap.innerHTML = visibleProjects.length
  ? visibleProjects
  .map((p) => {
    if (p.layout === "wide") {
      return `
        <article class="project-wide">
          <button class="project-media media-panoramic" type="button" data-open-project="${p.id}" aria-label="Abrir detalhes de ${p.title}">
            ${renderProjectMedia(p)}
          </button>
          <div class="project-meta">
            <div>
              <h3>${p.title}</h3>
              <p>${p.summary}</p>
            </div>
            <div class="project-right">
              <span class="project-type">${p.category}</span>
              <button class="btn btn-link" type="button" data-open-project="${p.id}">Ver detalhes</button>
            </div>
          </div>
        </article>`;
    }
    const isRev = p.layout === "reversed";
    const mediaBtn = `
      <button class="project-media ${isRev ? "media-landscape" : "media-portrait"}" type="button" data-open-project="${p.id}" aria-label="Abrir detalhes de ${p.title}">
        ${renderProjectMedia(p)}
      </button>`;
    const copyBlock = `
      <div class="project-split-copy">
        <h3>${p.title}</h3>
        <p>${p.summary}</p>
        <dl class="project-specs">
          <div><dt>Categoria</dt><dd>${p.category}</dd></div>
          <div><dt>Status</dt><dd>${p.year}</dd></div>
        </dl>
        <button class="btn btn-ghost" type="button" data-open-project="${p.id}">Ver detalhes</button>
      </div>`;
    return `<article class="project-split ${isRev ? "is-reversed" : ""}">${isRev ? copyBlock + mediaBtn : mediaBtn + copyBlock}</article>`;
  })
  .join("")
  : `<p class="empty-state">Os projetos do DGD ainda não foram publicados.</p>`;

listWrap.innerHTML = visibleProjects
  .map(
    (p) => `
      <button class="list-row" type="button" data-open-project="${p.id}">
        <span class="list-title">${p.title}</span>
        <span class="list-cat">${p.category}</span>
        <span class="list-action">Abrir</span>
      </button>`
  )
  .join("");
const projectViewSwitch = document.querySelector(".view-switch");
projectViewSwitch.hidden = visibleProjects.length === 0;
if (!projectViewSwitch.hidden) {
  requestAnimationFrame(() => positionPill(projectViewSwitch));
}

const rootElement = document.documentElement;
const pageSpotlight = {
  x: 0,
  y: 0,
  currentX: 0,
  currentY: 0,
  inside: false,
  lastFrameTime: null,
  frameId: null
};

const hidePageSpotlight = () => {
  rootElement.classList.remove("cursor-spotlight-visible");
  rootElement.style.removeProperty("--cursor-spot-clip");
  pageSpotlight.lastFrameTime = null;
};

const updatePageSpotlight = (timestamp) => {
  pageSpotlight.frameId = null;
  if (!pageSpotlight.inside) {
    hidePageSpotlight();
    return;
  }

  const elementAtPointer = document.elementFromPoint(pageSpotlight.x, pageSpotlight.y);
  const lightSection = elementAtPointer && elementAtPointer.closest(".ground-light");
  if (!lightSection) {
    hidePageSpotlight();
    return;
  }

  const rect = lightSection.getBoundingClientRect();
  const left = Math.max(0, rect.left);
  const top = Math.max(0, rect.top);
  const right = Math.min(window.innerWidth, rect.right);
  const bottom = Math.min(window.innerHeight, rect.bottom);
  if (right <= left || bottom <= top) {
    hidePageSpotlight();
    return;
  }

  const wasVisible = rootElement.classList.contains("cursor-spotlight-visible");
  if (!wasVisible) {
    pageSpotlight.currentX = pageSpotlight.x;
    pageSpotlight.currentY = pageSpotlight.y;
  }

  const elapsed = pageSpotlight.lastFrameTime === null ? 16.67 : Math.min(timestamp - pageSpotlight.lastFrameTime, 50);
  const easing = 1 - Math.exp(-elapsed / 160);
  pageSpotlight.lastFrameTime = timestamp;
  pageSpotlight.currentX += (pageSpotlight.x - pageSpotlight.currentX) * easing;
  pageSpotlight.currentY += (pageSpotlight.y - pageSpotlight.currentY) * easing;
  if (Math.abs(pageSpotlight.x - pageSpotlight.currentX) < 0.5) pageSpotlight.currentX = pageSpotlight.x;
  if (Math.abs(pageSpotlight.y - pageSpotlight.currentY) < 0.5) pageSpotlight.currentY = pageSpotlight.y;

  rootElement.style.setProperty("--cursor-spot-x", `${pageSpotlight.currentX.toFixed(2)}px`);
  rootElement.style.setProperty("--cursor-spot-y", `${pageSpotlight.currentY.toFixed(2)}px`);
  rootElement.style.setProperty(
    "--cursor-spot-clip",
    `inset(${top}px ${window.innerWidth - right}px ${window.innerHeight - bottom}px ${left}px)`
  );
  rootElement.classList.add("cursor-spotlight-visible");

  if (pageSpotlight.currentX !== pageSpotlight.x || pageSpotlight.currentY !== pageSpotlight.y) {
    pageSpotlight.frameId = requestAnimationFrame(updatePageSpotlight);
  } else {
    pageSpotlight.lastFrameTime = null;
  }
};

const queuePageSpotlightUpdate = () => {
  if (prefersReduced || pageSpotlight.frameId !== null) return;
  pageSpotlight.frameId = requestAnimationFrame(updatePageSpotlight);
};

if (!prefersReduced) {
  document.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch") {
        pageSpotlight.inside = false;
        hidePageSpotlight();
        return;
      }
      pageSpotlight.x = event.clientX;
      pageSpotlight.y = event.clientY;
      pageSpotlight.inside =
        pageSpotlight.x >= 0 &&
        pageSpotlight.y >= 0 &&
        pageSpotlight.x <= window.innerWidth &&
        pageSpotlight.y <= window.innerHeight;
      queuePageSpotlightUpdate();
    },
    { passive: true }
  );
  window.addEventListener("scroll", queuePageSpotlightUpdate, { passive: true });
  window.addEventListener("resize", queuePageSpotlightUpdate);
  window.addEventListener("blur", () => {
    pageSpotlight.inside = false;
    hidePageSpotlight();
  });
  window.addEventListener("pointerleave", () => {
    pageSpotlight.inside = false;
    hidePageSpotlight();
  });
}

const flowNodes = document.querySelectorAll(".flow-node");
const diagTabs = document.querySelectorAll(".diag-tab");
const diagGroup = document.querySelector(".diagram-tabs");
const diagSwap = document.getElementById("diag-swap");
const diagTitle = document.getElementById("diag-title");
const diagDesc = document.getElementById("diag-desc");

const setPhase = (key, instant = false) => {
  const info = SITE_CONTENT.phases[key];
  if (!info) return;
  flowNodes.forEach((n) => n.classList.toggle("is-active", n.dataset.phase === key));
  diagTabs.forEach((t) => {
    const active = t.dataset.phase === key;
    t.classList.toggle("is-active", active);
    t.setAttribute("aria-selected", String(active));
  });
  positionPill(diagGroup);
  const apply = () => {
    diagTitle.textContent = info.title;
    diagDesc.textContent = info.desc;
  };
  if (instant) apply();
  else swapWithBlur(diagSwap, apply);
};
setPhase("descoberta", true);
flowNodes.forEach((n) => {
  n.addEventListener("click", () => setPhase(n.dataset.phase));
  n.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setPhase(n.dataset.phase);
    }
  });
});
diagTabs.forEach((t) => t.addEventListener("click", () => setPhase(t.dataset.phase)));

/* Projects View Switch with sliding indicator + blur crossfade */
const switchBtns = document.querySelectorAll(".switch-btn");
const switchGroup = document.querySelector(".view-switch");
switchBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const view = btn.dataset.view;
    switchBtns.forEach((b) => {
      const active = b.dataset.view === view;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", String(active));
    });
    positionPill(switchGroup);
    swapWithBlur(projectsStage, () => {
      visualWrap.hidden = view !== "visual";
      listWrap.hidden = view !== "list";
    });
  });
});

/* Smooth Slide-Over Project Drawer (interruptible CSS transition) */
const backdrop = document.getElementById("drawer-backdrop");
const drawerClose = document.getElementById("drawer-close");
let lastTrigger = null;

const openProject = (id, trigger) => {
  const p = visibleProjects.find((item) => item.id === id);
  if (!p) return;
  lastTrigger = trigger;
  document.getElementById("drawer-cat").textContent = `${p.category} · ${p.year}`;
  document.getElementById("drawer-title").textContent = p.title;
  document.getElementById("drawer-media").innerHTML = renderProjectMedia(p);
  document.getElementById("drawer-desc").textContent = p.summary;
  document.getElementById("drawer-context").textContent = p.context;
  document.getElementById("drawer-deliverables").textContent = p.deliverables;
  document.getElementById("drawer-stack").innerHTML = p.stack
    .map((s) => `<span class="stack-chip">${s}</span>`)
    .join("");
  const actions = [];
  if (p.liveUrl) actions.push(`<a class="btn btn-primary" href="${p.liveUrl}" target="_blank" rel="noreferrer">Abrir projeto</a>`);
  if (p.repoUrl) actions.push(`<a class="btn btn-ghost" href="${p.repoUrl}" target="_blank" rel="noreferrer">Ver repositório</a>`);
  document.getElementById("drawer-actions").innerHTML = actions.join("");

  backdrop.dataset.open = "true";
  backdrop.setAttribute("aria-hidden", "false");
  drawerClose.focus({ preventScroll: true });
};

const closeDrawer = () => {
  backdrop.dataset.open = "false";
  backdrop.setAttribute("aria-hidden", "true");
  if (lastTrigger) lastTrigger.focus({ preventScroll: true });
};

document.addEventListener("click", (e) => {
  const opener = e.target.closest("[data-open-project]");
  if (opener) openProject(opener.dataset.openProject, opener);
});
drawerClose.addEventListener("click", closeDrawer);
backdrop.addEventListener("click", (e) => {
  if (e.target === backdrop) closeDrawer();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && backdrop.dataset.open === "true") closeDrawer();
});

/* Technologies Isometric Stack */
const isoLayers = document.querySelectorAll(".iso-layer");
const layerBtns = document.querySelectorAll(".layer-btn");
const layerGroup = document.querySelector(".layer-buttons");
const layerSwap = document.getElementById("layer-swap");
const layerTitle = document.getElementById("layer-title");
const layerDesc = document.getElementById("layer-desc");
const layerItems = document.getElementById("layer-items");

const setLayer = (key, instant = false) => {
  const info = SITE_CONTENT.techLayers[key];
  if (!info) return;
  isoLayers.forEach((l) => l.classList.toggle("is-active", l.dataset.layer === key));
  layerBtns.forEach((b) => {
    const active = b.dataset.layer === key;
    b.classList.toggle("is-active", active);
    b.setAttribute("aria-selected", String(active));
  });
  positionPill(layerGroup);
  const apply = () => {
    layerTitle.textContent = info.title;
    layerDesc.textContent = info.desc;
    layerItems.innerHTML = info.items.map((item) => `<li>${item}</li>`).join("");
  };
  if (instant) apply();
  else swapWithBlur(layerSwap, apply);
};
setLayer("frontend", true);
isoLayers.forEach((l) => {
  l.addEventListener("click", () => setLayer(l.dataset.layer));
  l.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setLayer(l.dataset.layer);
    }
  });
});
layerBtns.forEach((b) => b.addEventListener("click", () => setLayer(b.dataset.layer)));

const faqItems = document.querySelectorAll(".faq-item");
faqItems.forEach((item) => {
  const button = item.querySelector(".faq-question");

  button.addEventListener("click", () => {
    const opening = button.getAttribute("aria-expanded") !== "true";
    faqItems.forEach((other) => {
      const isOpen = other === item && opening;
      const otherButton = other.querySelector(".faq-question");
      const answer = document.getElementById(otherButton.getAttribute("aria-controls"));
      other.dataset.open = String(isOpen);
      otherButton.setAttribute("aria-expanded", String(isOpen));
      answer.setAttribute("aria-hidden", String(!isOpen));
      answer.inert = !isOpen;
    });
  });
});

/* Members Ledger with blur-masked crossfade preview */
const membersList = document.getElementById("members-list");
const memberSwap = document.getElementById("member-swap");
const mInitials = document.getElementById("member-initials");
const mPhoto = document.getElementById("member-photo");
const mName = document.getElementById("member-preview-name");
const mRole = document.getElementById("member-preview-role");
const mBio = document.getElementById("member-preview-bio");
const mLink = document.getElementById("member-preview-link");

const visibleMembers = SITE_CONTENT.members.filter((member) => !member.sample);

membersList.innerHTML = visibleMembers.length
  ? visibleMembers
  .map(
    (m, i) => `
      <button class="member-row ${i === 0 ? "is-active" : ""}" type="button" role="option" aria-selected="${i === 0}" data-member="${i}">
        <span class="member-name">${m.name}</span>
        <span class="member-role">${m.role}</span>
      </button>`
  )
  .join("")
  : `<p class="empty-state">Os perfis da equipe serão apresentados aqui quando estiverem confirmados.</p>`;

if (visibleMembers.length === 0) {
  membersList.removeAttribute("role");
  membersList.removeAttribute("aria-label");
  membersList.closest(".members-layout").classList.add("is-empty");
  memberSwap.hidden = true;
}

let currentMemberIdx = 0;
const memberRows = document.querySelectorAll(".member-row");
const setMember = (idx, instant = false) => {
  if (!instant && idx === currentMemberIdx) return;
  const m = visibleMembers[idx];
  if (!m) return;
  currentMemberIdx = idx;
  memberRows.forEach((r) => {
    const active = Number(r.dataset.member) === idx;
    r.classList.toggle("is-active", active);
    r.setAttribute("aria-selected", String(active));
  });
  const apply = () => {
    mInitials.textContent = m.initials;
    if (m.photoUrl) {
      mPhoto.src = m.photoUrl;
      mPhoto.alt = `Retrato de ${m.name}`;
      mPhoto.hidden = false;
    } else {
      mPhoto.hidden = true;
    }
    mName.textContent = m.name;
    mRole.textContent = m.role;
    mBio.textContent = m.bio;
    if (m.github) {
      mLink.href = m.github;
      mLink.hidden = false;
    } else {
      mLink.hidden = true;
    }
  };
  if (instant) apply();
  else swapWithBlur(memberSwap, apply);
};
if (visibleMembers.length > 0) {
  setMember(0, true);
  memberRows.forEach((r) => {
    const idx = Number(r.dataset.member);
    r.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse") setMember(idx);
    });
    r.addEventListener("click", () => setMember(idx));
  });
}

/* Channels list */
const channelsList = document.getElementById("channels-list");
channelsList.innerHTML = SITE_CONTENT.channels.length
  ? SITE_CONTENT.channels
  .map((c) => {
    const val = c.href ? `<a href="${c.href}" target="_blank" rel="noreferrer">${c.value}</a>` : c.value;
    return `<div><span class="channel-label">${c.label}</span><span>${val}</span></div>`;
  })
  .join("")
  : `<p class="empty-state">Os canais oficiais do DGD ainda não foram publicados.</p>`;

/* Contact Form */
const form = document.getElementById("contact-form");
form.addEventListener("submit", (e) => {
  e.preventDefault();
  form.reportValidity();
});
