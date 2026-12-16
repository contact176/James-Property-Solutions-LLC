const origin = 'https://jamespropertysolution.com';

export const contentPages = [
  {
    slug: 'furniture-removal',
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
      { heading: 'How do I get a quote?', paragraphs: ['Text photos of everything you want removed, your ZIP code, and any access notes to Patrick. You can also use the online quote form on the homepage. Patrick reviews the details and confirms the price and pickup plan with you.'] },
      { heading: 'Is same-day pickup available?', paragraphs: ['Sometimes, when the route and job scope allow. Tell Patrick when you need the work done; he will confirm an available time.'] },
      { heading: 'Are there items you cannot take?', paragraphs: ['Hazardous chemicals, fuel, wet paint, medical waste, and unsafe materials are excluded. Ask Patrick about any unusual item before scheduling.'] },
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

export function renderContentPage(page) {
  const url = `${origin}/${page.slug}`;
  const sections = page.sections.map(section => `<section class="content-section">
    <h2>${escapeHtml(section.heading)}</h2>
    ${section.paragraphs.map(paragraph => `<p>${escapeHtml(paragraph)}</p>`).join('\n    ')}
    ${section.places ? `<ul class="places">${section.places.map(place => `<li id="${escapeHtml(place.toLowerCase())}">${escapeHtml(place)}</li>`).join('')}</ul>` : ''}
  </section>`).join('\n');
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(page.title)} | James Property Solutions LLC</title>
  <meta name="description" content="${escapeHtml(page.description)}">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${escapeHtml(page.title)} | James Property Solutions LLC">
  <meta property="og:description" content="${escapeHtml(page.description)}">
  <meta property="og:url" content="${url}">
  <style>
    :root{font-family:system-ui,sans-serif;color:#0a1a26;background:#fdfcf9;line-height:1.6}
    *{box-sizing:border-box}body{margin:0}a{color:#15516c}a:focus-visible{outline:3px solid #15516c;outline-offset:4px}
    .skip{position:absolute;left:-100vw;top:0;background:#fff;padding:.5rem}.skip:focus{left:1rem}
    header,footer{background:#0a1a26;color:#fff}header a,footer a{color:#fff}
    .wrap{max-width:68rem;margin:auto;padding:1.25rem}nav{display:flex;flex-wrap:wrap;gap:.5rem 1.25rem;align-items:center}
    nav a{white-space:nowrap}.brand{font-weight:750;font-size:1.1rem;margin-right:auto;text-decoration:none}
    main{max-width:50rem;margin:auto;padding:2rem 1.25rem 4rem}h1{font-size:clamp(2rem,5vw,3.2rem);line-height:1.12;margin:.4rem 0 1rem}
    h2{font-size:1.4rem;line-height:1.25}.eyebrow{text-transform:uppercase;letter-spacing:.09em;color:#1f5f78;font-weight:700;font-size:.8rem}
    .lead{font-size:1.15rem}.content-section{border-top:1px solid #d3e0e6;margin-top:2rem;padding-top:1rem}
    .places{display:grid;grid-template-columns:repeat(auto-fit,minmax(9rem,1fr));gap:.5rem 1rem;padding-left:1.25rem}
    .cta{background:#eaf2f6;border-radius:1rem;padding:1.25rem;margin-top:2.5rem}.cta a{display:inline-block;margin:.4rem 1rem .4rem 0}
  </style>
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>
  <header><div class="wrap"><nav aria-label="Primary"><a class="brand" href="/">James Property Solutions LLC</a><a href="/furniture-removal"${page.slug === 'furniture-removal' ? ' aria-current="page"' : ''}>Furniture</a><a href="/appliance-pickup"${page.slug === 'appliance-pickup' ? ' aria-current="page"' : ''}>Appliances</a><a href="/mattress-removal"${page.slug === 'mattress-removal' ? ' aria-current="page"' : ''}>Mattresses</a><a href="/service-area"${page.slug === 'service-area' ? ' aria-current="page"' : ''}>Service area</a><a href="/pricing-faq"${page.slug === 'pricing-faq' ? ' aria-current="page"' : ''}>Pricing &amp; FAQ</a></nav></div></header>
  <main id="main"><p class="eyebrow">Indianapolis and central Indiana</p><h1>${escapeHtml(page.title)}</h1><p class="lead">${escapeHtml(page.intro)}</p>${sections}
    <aside class="cta"><h2>Ask Patrick for a quote</h2><p>Send photos, your ZIP code, and access details. Patrick confirms the scope, price, and timing before work begins.</p><a href="sms:+14633249549">Text (463) 324-9549</a><a href="tel:+14633249549">Call Patrick</a><a href="/#quote">Online quote</a></aside>
  </main>
  <footer><div class="wrap"><p>James Property Solutions LLC · Indianapolis, Indiana</p><p><a href="/">Home</a> · <a href="/service-area">Service area</a> · <a href="mailto:contact@jamespropertysolution.com">Contact</a></p></div></footer>
</body>
</html>\n`;
}
