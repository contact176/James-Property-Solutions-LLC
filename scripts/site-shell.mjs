// Shared page shell: one source for the header, phone menu, footer and sticky phone bar.
// The homepage (index.html) is hand-written; tests/site-shell.test.mjs fails if its copy of
// these blocks drifts from what these functions produce for { home: true }.

export const origin = 'https://jamespropertysolution.com';
export const phoneDisplay = '(463) 465-6704';
export const tel = 'tel:+14634656704';
export const smsQuote = 'sms:+14634656704?body=Hi%20Patrick%2C%20I%20need%20a%20quote.%20Here%20are%20my%20photos%20and%20details%3A';
export const email = 'contact@jamespropertysolution.com';

// Tags shared by every page's <head>, after the page-specific title, description and canonical.
export const headAssets = `<meta name="theme-color" content="#0A1A26">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<meta property="og:site_name" content="James Property Solutions LLC">
<meta property="og:image" content="${origin}/assets/og-image.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="James Property Solutions LLC: Junk removal in Indianapolis, priced from a photo. Text (463) 465-6704.">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="/assets/site.css">
<script src="/assets/site.js" defer></script>`;

const current = (href, page) => (page && href === `/${page}` ? ' aria-current="page"' : '');

export function siteHeader({ home = false, page = '' } = {}) {
  const at = home ? '' : '/';
  const area = home ? '#area' : '/service-area';
  const questions = home ? '#faq' : '/pricing-faq';
  return `  <a class="skip-link" href="#main">Skip to content</a>
  <div class="topbar">
    Text a photo to <a href="${smsQuote}" data-placement="topbar-text">${phoneDisplay}</a> &mdash; Patrick usually replies within 30 to 60 minutes.
  </div>
<header class="header" id="top">
  <div class="wrap nav">
    <a href="/" class="brand" aria-label="James Property Solutions LLC home">
      <span class="brand-mark">JPS</span>
      <span>
        <strong>James Property Solutions LLC</strong>
        <small>Junk Hauling + Property Cleanouts</small>
      </span>
    </a>
    <nav class="nav-links" aria-label="Main navigation">
      <a href="${at}#services">Services</a>
      <a href="/pricing-faq"${current('/pricing-faq', page)}>Pricing</a>
      <a href="${area}"${current('/service-area', page)}>Service Area</a>
      <a href="${at}#quote">Get a Price</a>
    </nav>
    <div class="nav-actions">
      <a class="nav-phone" href="${tel}" data-placement="header-phone">${phoneDisplay}</a>
      <a class="btn btn-primary nav-cta" href="${tel}" data-placement="header-nav">Call Patrick</a>
    </div>
    <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="mobile-menu">Menu</button>
  </div>
  <nav id="mobile-menu" class="wrap mobile-menu" aria-label="Mobile navigation" hidden>
    <a href="${at}#services">Services</a>
    <a href="/pricing-faq">Pricing &amp; terms</a>
    <a href="${area}">Service area</a>
    <a href="${at}#quote">Get a price</a>
    <a href="${questions}">Questions</a>
    <a href="${tel}" data-placement="mobile-menu-call">Call ${phoneDisplay}</a>
  </nav>
</header>
`;
}

export function siteFooter() {
  return `<footer class="footer">
  <div class="wrap footer-grid">
    <div>
      <strong>James Property Solutions LLC</strong>
      <p>Owner-operated junk removal and cleanouts in Indianapolis and central Indiana.</p>
      <p class="footer-meta">Veteran-owned &middot; Serving Indianapolis and central Indiana</p>
    </div>

    <div>
      <strong>Services</strong>
      <a href="/furniture-removal">Furniture removal</a>
      <a href="/appliance-pickup">Appliance pickup</a>
      <a href="/mattress-removal">Mattress removal</a>
      <a href="/service-area">Service area</a>
    </div>

    <div>
      <strong>Reach Patrick directly</strong>
      <a href="${tel}" data-placement="footer-contact-phone">${phoneDisplay}</a>
      <a href="sms:+14634656704?body=Hi%20Patrick%2C%20I%20need%20a%20quote." data-placement="footer-contact-text">Text for a Quote</a>
      <a href="mailto:${email}" data-placement="footer-contact-email">${email}</a>
      <a href="/pricing-faq#terms">Pricing &amp; terms</a>
      <a href="/privacy">Privacy policy</a>
    </div>
  </div>
  <div class="wrap footer-bottom">
    <span>&copy; 2026 James Property Solutions LLC</span>
    <span>Indianapolis, IN</span>
  </div>
</footer>

<div class="mobile-sticky">
  <a href="${smsQuote}" data-placement="mobile-sticky-primary">Text Photos</a>
  <a href="${tel}" data-placement="mobile-sticky-secondary">Call Now</a>
</div>
`;
}
