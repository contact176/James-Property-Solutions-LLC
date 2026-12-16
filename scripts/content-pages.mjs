import { origin, headAssets, siteHeader, siteFooter, smsQuote, tel, email } from './site-shell.mjs';

const servicePrice = 'Single items start at $75 and full loads at $400. Patrick confirms your exact price from your photos before anything is scheduled.';

export const contentPages = [
  {
    slug: 'furniture-removal',
    service: 'Furniture removal',
    price: servicePrice,
    title: 'Furniture Removal in Indianapolis',
    description: 'Furniture pickup and hauling in Indianapolis and surrounding central Indiana. Send Patrick photos, your ZIP code, and access details for a quote.',
    intro: 'Need a couch, table, dresser, or other bulky furniture removed? Send Patrick photos and a few details so he can confirm the scope and price before scheduling.',
    sections: [
      { heading: 'What to include with your request', paragraphs: ['Show each item in a photo and mention its approximate size. Let Patrick know about stairs, a basement or upper floor, a long carry, or anything that needs disassembly. He will confirm whether the items can be handled and loaded safely.'] },
      { heading: 'Pickup and disposal', paragraphs: ['Patrick handles the loading and hauling. Usable items may be routed for donation when a receiving organization accepts them; other items go to an appropriate disposal or recycling facility. Donation cannot be guaranteed.'] },
    ],
  },
  {
    slug: 'appliance-pickup',
    service: 'Appliance pickup',
    price: servicePrice,
    title: 'Appliance Pickup in Indianapolis',
    description: 'Pickup of disconnected, ready-to-haul appliances in Indianapolis and surrounding central Indiana. Request a quote with photos and access details.',
    intro: 'Patrick can quote pickup for appliances that are disconnected and ready to haul. Send photos and describe the appliance, its location, and the path to the truck.',
    sections: [
      { heading: 'Before requesting pickup', paragraphs: ['Tell Patrick whether the item is a refrigerator, freezer, washer, dryer, stove, or another appliance. Appliances must be disconnected before pickup. Mention stairs, narrow doorways, and any other access concerns. Patrick will confirm what he can safely take.'] },
      { heading: 'How pricing works', paragraphs: ['The total depends on the item, handling, travel, and any applicable disposal requirements. Patrick confirms the price before work begins. Do not leave an appliance at the curb until pickup has been arranged.'] },
    ],
  },
  {
    slug: 'mattress-removal',
    service: 'Mattress removal',
    price: servicePrice,
    title: 'Mattress Removal in Indianapolis',
    description: 'Mattress and box spring pickup in Indianapolis and surrounding central Indiana. Send photos and access details for a confirmed quote.',
    intro: 'To arrange mattress or box spring removal, send Patrick photos, your ZIP code, and where the items are located. He will confirm availability and the price before pickup.',
    sections: [
      { heading: 'Details that help with your quote', paragraphs: ['Include the number and sizes of mattresses or box springs. Mention stairs, an upper floor, a long walk to the truck, and the condition of the items. Patrick will confirm whether special handling or disposal rules apply.'] },
      { heading: 'Pickup', paragraphs: ['Patrick confirms the pickup plan with you before arriving. Please do not place items outside unless that plan calls for it.'] },
    ],
  },
  {
    slug: 'pricing-faq',
    title: 'Junk Removal Pricing and FAQ',
    description: 'How James Property Solutions quotes junk removal in Indianapolis and central Indiana, with answers about photos, service areas, and scheduling.',
    intro: 'Every job is quoted from its actual items, access, travel, and disposal needs. Patrick confirms the scope and total before work begins.',
    sections: [
      { heading: 'What affects the price?', paragraphs: ['Item volume and weight, stairs, carry distance, travel, and disposal requirements can change the total. The homepage shows starting prices for some common jobs; they are not a guaranteed price for every request.'] },
      { heading: 'How do I get a quote?', paragraphs: ['Text or email photos of everything you want removed, your ZIP code, and any access notes to Patrick. He reviews every request himself, usually replies within 30 to 60 minutes, and confirms the price and pickup plan with you before anything is scheduled.'] },
      { heading: 'Is same-day pickup available?', paragraphs: ['Sometimes, when the route and job scope allow. Tell Patrick when you need the work done; he will confirm an available time.'] },
      { heading: 'Are there items you cannot take?', paragraphs: ['Hazardous chemicals, fuel, wet paint, medical waste, and unsafe materials are excluded. Ask Patrick about any unusual item before scheduling.'] },
      { id: 'terms', heading: 'Cancelling or rescheduling', paragraphs: ['Cancelling or rescheduling is free up to 24 hours before your scheduled time window.', 'A flat $50 fee applies only if you cancel within 24 hours of your time window, or if Patrick arrives and cannot get access to the items. There are no other cancellation charges.'] },
      { id: 'payment', heading: 'How do I pay?', paragraphs: ['Patrick accepts cash, check, card, Venmo, Zelle, and Cash App. Payment is due when the job is done, unless you and Patrick agree on something different ahead of time.'] },
    ],
  },
  {
    slug: 'privacy',
    eyebrow: 'James Property Solutions LLC',
    title: 'Privacy Policy',
    description: 'How James Property Solutions LLC uses the name, contact details, address, and photos you send when you request a junk removal quote.',
    intro: 'This page explains what information James Property Solutions LLC collects when you ask for a quote or book a job, how it is used, and how to ask for it to be deleted.',
    sections: [
      { heading: 'What we collect', paragraphs: ['When you text, call, or email Patrick, we receive what you send: your name, phone number, email address, service address or ZIP code, a description of the job, and any photos.', 'Like most websites, this site is delivered through Cloudflare, which processes technical information such as IP addresses to deliver the site and protect it from abuse.'] },
      { heading: 'How we use it', paragraphs: ['We use your information to prepare your quote, schedule and complete your job, contact you about that job, and keep records of the work. We do not sell your information, and we do not send you marketing messages unless you ask for them.'] },
      { heading: 'Where it is kept and who can see it', paragraphs: ['Your messages and photos are received on Patrick\'s business phone and email. Customer records, including photos, names, addresses, phone numbers, and job descriptions, are kept together in a separate private storage location used only for job records. Only Patrick has access to these records. Phone carriers, email providers, and the storage provider handle the data only to deliver and store it.'] },
      { heading: 'Asking for deletion', paragraphs: ['You can ask Patrick to delete your photos and details at any time by texting or calling (463) 324-9549 or emailing contact@jamespropertysolution.com.', 'If you never booked a job, everything you sent is deleted. If Patrick completed a job for you, your photos and job description are deleted, and only the basic record needed for business and tax purposes is kept: your name, the service address, the job date, and the amount paid.'] },
      { heading: 'Changes to this policy', paragraphs: ['If this policy changes, the updated version will be posted on this page with a new date. Last updated: December 2026.'] },
    ],
  },
  {
    slug: 'service-area',
    title: 'Junk Removal Service Area Around Indianapolis',
    description: 'Junk removal across Indianapolis and surrounding central Indiana, including Carmel, Fishers, Brownsburg, Speedway, Plainfield, Greenfield, and Lebanon.',
    intro: 'James Property Solutions serves Indianapolis and communities across central Indiana. Pickup timing depends on your ZIP code, the route, and the job. Send Patrick your location and photos to confirm availability.',
    sections: [
      { heading: 'Communities served', paragraphs: ['Indianapolis and nearby communities include the places below. This list is not a boundary; ask about other central Indiana locations around Indianapolis.'], places: ['Speedway', 'Carmel', 'Fishers', 'Brownsburg', 'Plainfield', 'Greenfield', 'Lebanon', 'Avon', 'Greenwood'] },
      { heading: 'Check your address', paragraphs: ['Text your ZIP code and photos of the items to Patrick. He will confirm whether your location fits the route and provide a quote before scheduling.'] },
    ],
  },
];

const escapeHtml = value => String(value).replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);

const jsonLd = data => `<script type="application/ld+json">\n${JSON.stringify(data, null, 2).replace(/</g, '\\u003c')}\n</script>`;

function pageShell({ title, description, canonical, robots, schema = [], body, page = '' }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(title)} | James Property Solutions LLC</title>
<meta name="description" content="${escapeHtml(description)}">
${robots ? `<meta name="robots" content="${robots}">\n` : ''}${canonical ? `<link rel="canonical" href="${canonical}">\n` : ''}<meta property="og:type" content="website">
<meta property="og:title" content="${escapeHtml(title)} | James Property Solutions LLC">
<meta property="og:description" content="${escapeHtml(description)}">
${canonical ? `<meta property="og:url" content="${canonical}">\n` : ''}${headAssets}
${schema.map(jsonLd).join('\n')}
</head>
<body>
${siteHeader({ page })}<main id="main" class="page-main">
${body}
</main>

${siteFooter()}</body>
</html>
`;
}

const quoteAside = `<aside class="page-cta" aria-labelledby="ask-patrick">
  <h2 id="ask-patrick">Ask Patrick for a price</h2>
  <p>Send photos, your ZIP code, and access details. Patrick usually replies within 30 to 60 minutes and confirms the scope, price, and timing before work begins.</p>
  <div class="quote-options">
    <a class="btn btn-primary" href="sms:+14633249549" data-placement="page-cta-text">Text (463) 324-9549</a>
    <a class="btn btn-outline" href="${tel}" data-placement="page-cta-call">Call Patrick</a>
    <a class="btn btn-outline" href="mailto:${email}?subject=Junk%20removal%20quote%20request" data-placement="page-cta-email">Email photos</a>
  </div>
</aside>`;

export function renderContentPage(page) {
  const url = `${origin}/${page.slug}`;
  const sections = page.sections.map(section => `<section class="content-section"${section.id ? ` id="${escapeHtml(section.id)}"` : ''}>
  <h2>${escapeHtml(section.heading)}</h2>
  ${section.paragraphs.map(paragraph => `<p>${escapeHtml(paragraph)}</p>`).join('\n  ')}
  ${section.places ? `<ul class="places">${section.places.map(place => `<li id="${escapeHtml(place.toLowerCase())}">${escapeHtml(place)}</li>`).join('')}</ul>` : ''}
</section>`).join('\n');
  const schema = [{
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
      { '@type': 'ListItem', position: 2, name: page.title, item: url },
    ],
  }];
  if (page.service) schema.push({
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: page.service,
    serviceType: page.service,
    description: page.description,
    url,
    provider: { '@id': `${origin}/#business` },
    areaServed: 'Indianapolis and central Indiana',
  });
  return pageShell({
    title: page.title, description: page.description, canonical: url, schema, page: page.slug,
    body: `<nav class="breadcrumb" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li aria-current="page">${escapeHtml(page.title)}</li></ol></nav>
<p class="section-label">${escapeHtml(page.eyebrow || 'Indianapolis and central Indiana')}</p>
<h1>${escapeHtml(page.title)}</h1>
<p class="lead">${escapeHtml(page.intro)}</p>
${page.price ? `<p class="page-price">${escapeHtml(page.price)}</p>\n` : ''}${sections}
${quoteAside}`,
  });
}

// Served by Cloudflare for any unknown URL (wrangler.jsonc: not_found_handling "404-page"), with status 404.
export function renderNotFoundPage() {
  return pageShell({
    title: 'Page not found',
    description: 'This page does not exist. Text Patrick a photo for a junk removal price, or go back to the James Property Solutions homepage.',
    robots: 'noindex',
    body: `<p class="section-label">Page not found</p>
<h1>That page isn&rsquo;t here.</h1>
<p class="lead">The link may be old or mistyped. You can still get a price: text Patrick a photo of what needs to go.</p>
<div class="quote-options">
  <a class="btn btn-primary" href="${smsQuote}" data-placement="404-text">Text a Photo for a Price</a>
  <a class="btn btn-outline" href="${tel}" data-placement="404-call">Call (463) 324-9549</a>
</div>
<section class="content-section">
  <h2>Popular pages</h2>
  <ul class="places">
    <li><a href="/">Home</a></li>
    <li><a href="/pricing-faq">Pricing &amp; FAQ</a></li>
    <li><a href="/service-area">Service area</a></li>
    <li><a href="/furniture-removal">Furniture removal</a></li>
    <li><a href="/appliance-pickup">Appliance pickup</a></li>
    <li><a href="/mattress-removal">Mattress removal</a></li>
  </ul>
</section>`,
  });
}
