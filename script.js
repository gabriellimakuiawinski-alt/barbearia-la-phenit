// Número da barbearia (DDI + DDD + número)
const WHATSAPP = '5511987245602';

document.body.classList.add('loading');

// Links de WhatsApp com mensagem pronta
document.querySelectorAll('.wa-link').forEach(a => {
  const msg = a.dataset.msg || 'Olá! Quero agendar um horário na La Phenit.';
  a.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;
  a.target = '_blank';
  a.rel = 'noopener';
});

// Título do hero letra por letra
document.querySelectorAll('.split').forEach(el => {
  const text = el.textContent;
  el.innerHTML = '';
  [...text].forEach((c, i) => {
    const s = document.createElement('span');
    s.className = 'char';
    s.textContent = c === ' ' ? ' ' : c;
    s.style.transitionDelay = `${0.35 + i * 0.035 + (el.classList.contains('italic') ? 0.3 : 0)}s`;
    el.appendChild(s);
  });
});

// Preloader
window.addEventListener('load', () => {
  setTimeout(() => {
    document.getElementById('loader').classList.add('done');
    document.body.classList.remove('loading');
    document.body.classList.add('ready');
    document.querySelectorAll('.hero .reveal').forEach((el, i) => {
      setTimeout(() => el.classList.add('in'), 700 + i * 140);
    });
  }, 1400);
});

// Reveal ao rolar
const io = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    const siblings = [...e.target.parentElement.children].filter(c => c.classList.contains('reveal'));
    const idx = Math.max(0, siblings.indexOf(e.target));
    e.target.style.transitionDelay = `${Math.min(idx * 0.09, 0.5)}s`;
    e.target.classList.add('in');
    io.unobserve(e.target);
  });
}, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
document.querySelectorAll('.reveal').forEach(el => {
  if (!el.closest('.hero')) io.observe(el);
});

// Contadores
const counterIO = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target, end = +el.dataset.count, t0 = performance.now();
    const step = t => {
      const p = Math.min((t - t0) / 1400, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    counterIO.unobserve(el);
  });
}, { threshold: 0.6 });
document.querySelectorAll('[data-count]').forEach(el => counterIO.observe(el));

// Nav ao rolar, parallax e botão flutuante
const nav = document.getElementById('nav');
const wa = document.querySelector('.wa-float');
const parallax = document.querySelectorAll('.parallax');
let ticking = false;
function onScroll() {
  const y = window.scrollY;
  nav.classList.toggle('scrolled', y > 40);
  wa.classList.toggle('show', y > 300);
  if (y < window.innerHeight * 1.2) {
    parallax.forEach(el => { el.style.transform = `translateY(${y * el.dataset.speed}px)`; });
  }
  ticking = false;
}
window.addEventListener('scroll', () => {
  if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
}, { passive: true });
onScroll();

// Menu mobile
const burger = document.getElementById('burger');
const links = document.getElementById('navLinks');
function menu(abrir) {
  burger.classList.toggle('open', abrir);
  links.classList.toggle('open', abrir);
  nav.classList.toggle('menu-aberto', abrir);
  document.body.classList.toggle('menu-on', abrir);
  document.body.style.overflow = abrir ? 'hidden' : '';
}
burger.addEventListener('click', () => menu(!links.classList.contains('open')));
links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => menu(false)));
document.addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });

// Brilho que segue o mouse nos cards
document.querySelectorAll('.card').forEach(card => {
  card.addEventListener('pointermove', e => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  });
});

// Antes / depois
const ba = document.getElementById('baSlider');
const range = ba.querySelector('input');
const setPos = v => ba.style.setProperty('--pos', `${v}%`);
range.addEventListener('input', e => setPos(e.target.value));
// pequena demonstração quando aparece na tela
new IntersectionObserver((entries, obs) => {
  if (!entries[0].isIntersecting) return;
  obs.disconnect();
  const frames = [50, 25, 75, 50]; let i = 0;
  const id = setInterval(() => {
    if (i >= frames.length) return clearInterval(id);
    ba.style.transition = 'none';
    animateTo(frames[i++]);
  }, 650);
}, { threshold: 0.5 }).observe(ba);
function animateTo(target) {
  const start = +range.value, t0 = performance.now();
  const step = t => {
    const p = Math.min((t - t0) / 550, 1), e = 1 - Math.pow(1 - p, 3);
    const v = start + (target - start) * e;
    range.value = v; setPos(v);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// Lightbox da galeria
const lb = document.getElementById('lightbox');
const lbImg = lb.querySelector('img');
document.querySelectorAll('.g').forEach(g => g.addEventListener('click', () => {
  const img = g.querySelector('img');
  lbImg.src = img.src; lbImg.alt = img.alt;
  lb.classList.add('open');
}));
lb.addEventListener('click', () => lb.classList.remove('open'));
document.addEventListener('keydown', e => { if (e.key === 'Escape') lb.classList.remove('open'); });

document.getElementById('year').textContent = new Date().getFullYear();
