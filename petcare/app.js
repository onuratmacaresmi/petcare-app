/* ============================================================
   PetCare Platform – app.js
   Handles: SPA navigation, form validation, report management,
            search/filter, seed data, and stat counters.
   ============================================================ */

'use strict';

// ─────────────────────────────────────────────
// STATE
// ─────────────────────────────────────────────
let reports = [];

const SEED_REPORTS = [
  {
    id: 1,
    animalType: 'Dog',
    location: 'Kadıköy, İstanbul',
    status: 'Injured',
    description: 'Medium-sized brown dog with a limping front leg. Found near the market. Seems to be in pain but allows approach.',
    reporter: 'Ayşe K.',
    date: '2026-03-28',
  },
  {
    id: 2,
    animalType: 'Cat',
    location: 'Beşiktaş, İstanbul',
    status: 'Hungry',
    description: 'Small orange tabby kitten alone behind the coffee shop on the main street, meowing continuously. No mother visible.',
    reporter: 'Mert T.',
    date: '2026-03-27',
  },
  {
    id: 3,
    animalType: 'Bird',
    location: 'Çankaya, Ankara',
    status: 'Sick',
    description: 'A pigeon that cannot fly found in the park. Wing appears broken. Sitting in the same spot for two days.',
    reporter: 'Anonymous',
    date: '2026-03-26',
  },
  {
    id: 4,
    animalType: 'Dog',
    location: 'Konak, İzmir',
    status: 'Lost',
    description: 'Husky mix with a blue collar, no tag. Appears to be a house pet that got lost. Friendly and responds to commands.',
    reporter: 'Selin A.',
    date: '2026-03-25',
  },
  {
    id: 5,
    animalType: 'Cat',
    location: 'Kızılay, Ankara',
    status: 'Needs Home',
    description: 'Two young cats (siblings) abandoned in a cardboard box near the bus stop. Both healthy but need immediate shelter.',
    reporter: 'Cem Y.',
    date: '2026-03-24',
  },
  {
    id: 6,
    animalType: 'Rabbit',
    location: 'Bornova, İzmir',
    status: 'Abandoned',
    description: 'White rabbit left in an open cage outside apartment building. Has food for now but needs a permanent home urgently.',
    reporter: 'Fatma D.',
    date: '2026-03-23',
  },
];

// ─────────────────────────────────────────────
// DOM REFERENCES
// ─────────────────────────────────────────────
const sections      = document.querySelectorAll('.section');
const navLinks      = document.querySelectorAll('.nav-link');
const hamburgerBtn  = document.getElementById('hamburgerBtn');
const navLinksEl    = document.getElementById('navLinks');
const reportForm    = document.getElementById('reportForm');
const reportsGrid   = document.getElementById('reportsGrid');
const emptyState    = document.getElementById('emptyState');
const searchInput   = document.getElementById('searchInput');
const filterStatus  = document.getElementById('filterStatus');
const successToast  = document.getElementById('successToast');
const statTotal     = document.getElementById('statTotal');
const statHelped    = document.getElementById('statHelped');
const submitBtn     = document.getElementById('submitBtn');
const submitText    = document.getElementById('submitText');
const submitSpinner = document.getElementById('submitSpinner');
const charCount     = document.getElementById('charCount');
const descriptionTA = document.getElementById('description');

// ─────────────────────────────────────────────
// NAVIGATION
// ─────────────────────────────────────────────
function showSection(id) {
  sections.forEach(s => {
    s.classList.toggle('hidden', s.id !== id);
  });

  // Update active nav link
  navLinks.forEach(link => {
    link.classList.toggle('active', link.dataset.section === id);
  });

  // Scroll to top
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // If opening reports, re-render
  if (id === 'reports') renderReports();
  if (id === 'home') updateStats();
}

/** Called by inline onclick attributes */
function navClick(linkEl, sectionId) {
  showSection(sectionId);

  // Close mobile menu
  navLinksEl.classList.remove('open');
  hamburgerBtn.classList.remove('open');
  hamburgerBtn.setAttribute('aria-expanded', 'false');

  // Prevent default anchor scroll
  return false;
}

// Hamburger toggle
hamburgerBtn.addEventListener('click', () => {
  const open = navLinksEl.classList.toggle('open');
  hamburgerBtn.classList.toggle('open', open);
  hamburgerBtn.setAttribute('aria-expanded', String(open));
});

// Navbar scroll shadow
window.addEventListener('scroll', () => {
  document.getElementById('navbar').style.boxShadow =
    window.scrollY > 10 ? '0 2px 24px rgba(28,28,46,.10)' : '';
});

// ─────────────────────────────────────────────
// STATS (home page counters)
// ─────────────────────────────────────────────
function updateStats() {
  animateCount(statTotal, reports.length);
  const helped = reports.filter(r =>
    ['Lost', 'Needs Home'].includes(r.status)
  ).length;
  animateCount(statHelped, helped);
}

function animateCount(el, target) {
  const start = 0;
  const duration = 800;
  const startTime = performance.now();
  function step(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(start + (target - start) * eased);
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// ─────────────────────────────────────────────
// CHAR COUNT
// ─────────────────────────────────────────────
descriptionTA.addEventListener('input', () => {
  const len = descriptionTA.value.length;
  charCount.textContent = `${len} / 300`;
  if (len > 300) {
    descriptionTA.value = descriptionTA.value.slice(0, 300);
    charCount.textContent = '300 / 300';
  }
  charCount.style.color = len > 250 ? 'var(--clr-accent)' : '';
});

// ─────────────────────────────────────────────
// FORM VALIDATION
// ─────────────────────────────────────────────
function getField(id, errId) {
  return {
    el:  document.getElementById(id),
    err: document.getElementById(errId),
  };
}

function setError(field, msg) {
  field.err.textContent = msg;
  field.el.classList.add('error');
}
function clearError(field) {
  field.err.textContent = '';
  field.el.classList.remove('error');
}

function validateForm() {
  const animalType = getField('animalType', 'animalTypeErr');
  const location   = getField('location', 'locationErr');
  const description = getField('description', 'descriptionErr');
  const statusChecked = document.querySelector('input[name="status"]:checked');
  const statusErr = document.getElementById('statusErr');

  let valid = true;

  if (!animalType.el.value) {
    setError(animalType, 'Please select an animal type.');
    valid = false;
  } else clearError(animalType);

  if (!location.el.value.trim()) {
    setError(location, 'Please enter the location.');
    valid = false;
  } else clearError(location);

  if (!statusChecked) {
    statusErr.textContent = 'Please select a status.';
    valid = false;
  } else {
    statusErr.textContent = '';
  }

  if (!description.el.value.trim()) {
    setError(description, 'Please add a description.');
    valid = false;
  } else clearError(description);

  return valid;
}

// ─────────────────────────────────────────────
// FORM SUBMISSION
// ─────────────────────────────────────────────
reportForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!validateForm()) return;

  // Show loading state
  submitBtn.disabled = true;
  submitText.textContent = 'Submitting…';
  submitSpinner.classList.remove('hidden');

  setTimeout(() => {
    const newReport = {
      id: Date.now(),
      animalType: document.getElementById('animalType').value,
      location:   document.getElementById('location').value.trim(),
      status:     document.querySelector('input[name="status"]:checked').value,
      description: document.getElementById('description').value.trim(),
      reporter:   document.getElementById('reporter').value.trim() || 'Anonymous',
      date:       new Date().toISOString().split('T')[0],
    };

    reports.unshift(newReport);

    // Reset form
    reportForm.reset();
    charCount.textContent = '0 / 300';
    submitBtn.disabled = false;
    submitText.textContent = 'Submit Report';
    submitSpinner.classList.add('hidden');

    // Show toast
    showToast();

    // Navigate to reports after a short delay
    setTimeout(() => {
      showSection('reports');
    }, 1600);
  }, 900);
});

// ─────────────────────────────────────────────
// TOAST
// ─────────────────────────────────────────────
let toastTimer;
function showToast() {
  clearTimeout(toastTimer);
  successToast.classList.remove('hidden');
  // Force reflow for animation
  void successToast.offsetHeight;
  successToast.classList.add('show');
  toastTimer = setTimeout(() => {
    successToast.classList.remove('show');
    setTimeout(() => successToast.classList.add('hidden'), 350);
  }, 3500);
}

// ─────────────────────────────────────────────
// STATUS BADGE
// ─────────────────────────────────────────────
const STATUS_EMOJI = {
  Injured:   '🤕',
  Hungry:    '🍽️',
  Sick:      '🤒',
  Lost:      '🔍',
  Abandoned: '😢',
  'Needs Home': '🏠',
};
const ANIMAL_EMOJI = {
  Dog: '🐕', Cat: '🐈', Bird: '🐦', Rabbit: '🐇', Other: '🐾',
};

function getBadgeClass(status) {
  const map = {
    Injured: 'badge-Injured',
    Hungry:  'badge-Hungry',
    Sick:    'badge-Sick',
    Lost:    'badge-Lost',
    Abandoned: 'badge-Abandoned',
  };
  return map[status] || 'badge-default';
}

// ─────────────────────────────────────────────
// RENDER REPORT CARDS
// ─────────────────────────────────────────────
function renderReports(list) {
  const toRender = list ?? getFilteredReports();

  reportsGrid.innerHTML = '';

  if (toRender.length === 0) {
    emptyState.classList.remove('hidden');
    return;
  }
  emptyState.classList.add('hidden');

  toRender.forEach((r, i) => {
    const card = document.createElement('article');
    card.className = 'report-card';
    card.style.animationDelay = `${i * 0.06}s`;

    const emoji      = STATUS_EMOJI[r.status] || '🐾';
    const animalEmoji = ANIMAL_EMOJI[r.animalType] || '🐾';
    const badgeCls   = getBadgeClass(r.status);

    card.innerHTML = `
      <div class="card-top">
        <span class="card-animal">${animalEmoji} ${r.animalType}</span>
        <span class="card-status-badge ${badgeCls}">${emoji} ${r.status}</span>
      </div>
      <div class="card-location">
        <span class="card-location-icon">📍</span>
        <span>${escapeHTML(r.location)}</span>
      </div>
      <p class="card-description">${escapeHTML(r.description)}</p>
      <div class="card-footer">
        <span class="card-reporter">👤 ${escapeHTML(r.reporter)}</span>
        <span>${formatDate(r.date)}</span>
      </div>
    `;

    reportsGrid.appendChild(card);
  });
}

// ─────────────────────────────────────────────
// FILTER & SEARCH
// ─────────────────────────────────────────────
function getFilteredReports() {
  const query  = searchInput.value.toLowerCase().trim();
  const status = filterStatus.value;
  return reports.filter(r => {
    const matchStatus = !status || r.status === status;
    const matchQuery  = !query  ||
      r.location.toLowerCase().includes(query) ||
      r.status.toLowerCase().includes(query)   ||
      r.description.toLowerCase().includes(query) ||
      r.animalType.toLowerCase().includes(query);
    return matchStatus && matchQuery;
  });
}

searchInput.addEventListener('input', () => renderReports());
filterStatus.addEventListener('change', () => renderReports());

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────
function escapeHTML(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

// ─────────────────────────────────────────────
// INIT
// ─────────────────────────────────────────────
function init() {
  // Load seed data
  reports = [...SEED_REPORTS];

  // Show home section
  showSection('home');

  // Update stats
  updateStats();
}

document.addEventListener('DOMContentLoaded', init);
