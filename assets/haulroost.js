const navigation = document.getElementById('navigation');
const toggle = document.querySelector('[aria-controls="navigation"]');

function setMenu(open) {
  navigation.classList.toggle('expanded', open);
  toggle.setAttribute('aria-expanded', String(open));
}

toggle.addEventListener('click', () => setMenu(!navigation.classList.contains('expanded')));
navigation.addEventListener('click', event => {
  if (event.target.closest('a')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.classList.contains('expanded')) {
    setMenu(false);
    toggle.focus();
  }
});

let selectedService = '';
document.querySelectorAll('.service-card').forEach(card => {
  card.addEventListener('click', () => {
    const description = document.getElementById('q-description');
    if (description.value.trim() && description.value !== selectedService) return;
    selectedService = card.querySelector('h3').textContent + ': ';
    description.value = selectedService;
  });
});

// "Get my price from photos": open the camera / photo picker right away and bring the form into view.
// Without a working form (no spam-check key, or a quote already shown) it stays a plain link to #quote.
document.querySelectorAll('[data-photos]').forEach(link => {
  link.addEventListener('click', event => {
    const form = document.getElementById('quote-form');
    const input = document.getElementById('q-photos');
    if (!form || !input || form.hidden) return;
    event.preventDefault();
    form.scrollIntoView({ block: 'start' });
    input.click();
  });
});
