// Shared page script: phone menu and call/text/email click events (dataLayer "cta_click").
(() => {
  const toggle = document.querySelector('.menu-toggle');
  const menu = document.getElementById('mobile-menu');
  if (!toggle || !menu) return;
  const setOpen = open => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? 'Close' : 'Menu';
    menu.hidden = !open;
  };
  toggle.addEventListener('click', () => setOpen(menu.hidden));
  menu.addEventListener('click', event => { if (event.target.closest('a')) setOpen(false); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !menu.hidden) { setOpen(false); toggle.focus(); }
  });
})();
(() => {
  const CTA_PATTERN = /^(sms|tel|mailto):/i;
  function normalizeText(v) { return (v || "").replace(/\s+/g, " ").trim(); }
  function getSectionId(node) {
    const s = node.closest("section[id], header[id], footer[id]");
    return s ? s.id : "global";
  }
  function getPlacement(node, sectionId) {
    if (node.dataset.placement) return node.dataset.placement;
    if (node.closest(".mobile-sticky")) return "mobile-sticky";
    if (node.closest(".hero")) return "hero";
    if (node.closest(".footer")) return "footer";
    return sectionId || "global";
  }
  function emit(payload) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: "cta_click", ...payload });
    try { window.dispatchEvent(new CustomEvent("jps:cta_click", { detail: payload })); } catch (_) {}
  }
  document.addEventListener("click", (e) => {
    const link = e.target && e.target.closest ? e.target.closest("a[href]") : null;
    if (!link) return;
    const href = link.getAttribute("href") || "";
    if (!CTA_PATTERN.test(href)) return;
    const section = getSectionId(link);
    emit({
      cta_type: href.split(":")[0].toLowerCase(),
      cta_label: normalizeText(link.dataset.ctaLabel || link.textContent),
      placement: getPlacement(link, section),
      section,
      destination: href.split("?")[0],
      page_path: window.location.pathname || "/"
    });
  });
})();
