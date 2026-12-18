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
