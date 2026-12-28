/* Sattwik Raha Photography
   Pages, photo viewer, slideshow, opening animation and contact form */
{
  const $ = (id) => document.getElementById(id),
    body = document.body;

  /* ---------- Pages: each .view is a page, chosen by the #name in the address ---------- */
  const views = [...document.querySelectorAll('.view')],
    links = [...document.querySelectorAll('#nav a')],
    spot = {};
  let now = 'home',
    clicked = false,
    first = true;
  const menu = (open) => {
    body.classList.toggle('open', open);
    $('menu').setAttribute('aria-expanded', open);
    $('menu').setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    $('main').inert = open;
  };
  const show = () => {
    let name = location.hash.slice(1);
    if (!views.some((v) => v.dataset.view === name)) name = 'home';
    if (!first) spot[now] = scrollY;
    if ($('box').open) $('box').close();
    for (const v of views) v.hidden = v.dataset.view !== name;
    for (const a of links)
      a.hash === '#' + name ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
    const v = views.find((v) => !v.hidden);
    body.dataset.view = now = name;
    document.title = (v.dataset.title ? v.dataset.title + ', ' : '') + 'Sattwik Raha Photography';
    menu(false);
    if (!first) {
      scrollTo(0, clicked ? 0 : spot[name] || 0);
      if (clicked) v.querySelector('h1').focus({ preventScroll: true });
    }
    first = clicked = false;
  };
  addEventListener('hashchange', show);
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    if (a.hash === '#main') {
      e.preventDefault();
      $('main').focus();
      return;
    }
    if (a.hash === (location.hash || '#home')) {
      e.preventDefault();
      menu(false);
      scrollTo(0, 0);
    } else clicked = true;
  });
  $('menu').addEventListener('click', () => menu(!body.classList.contains('open')));
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && body.classList.contains('open')) {
      menu(false);
      $('menu').focus();
    }
  });
  show();

  /* ---------- Photo viewer: swipe, arrow keys, or Previous and Next ---------- */
  const box = $('box'),
    reel = $('reel'),
    calm = matchMedia('(prefers-reduced-motion:reduce)');
  let set = [],
    at = 0,
    aim = 0,
    rest;
  const mark = (i) => {
    at = i;
    $('cap').textContent = set[i].dataset.cap;
    $('num').textContent = i + 1 + ' of ' + set.length;
    $('prev').disabled = i === 0;
    $('next').disabled = i === set.length - 1;
  };
  const go = (i, jump) => {
    aim = Math.max(0, Math.min(set.length - 1, i));
    reel.scrollTo({ left: aim * reel.clientWidth, behavior: jump || calm.matches ? 'instant' : 'smooth' });
  };
  const openAt = (b, list) => {
    set = list;
    reel.replaceChildren(
      ...set.map((s) => {
        const f = document.createElement('figure'),
          from = s.firstElementChild,
          im = new Image(+from.getAttribute('width'), +from.getAttribute('height'));
        im.loading = 'lazy';
        im.alt = from.alt;
        im.style.setProperty('--w', (s.dataset.w || from.getAttribute('width')) + 'px');
        im.src = from.getAttribute('src');
        f.append(im);
        return f;
      }),
    );
    box.showModal();
    mark(set.indexOf(b));
    go(at, true);
    $('shut').focus();
  };
  for (const grid of document.querySelectorAll('.grid'))
    grid.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (b) openAt(b, [...grid.querySelectorAll('button')]);
    });
  reel.addEventListener(
    'scroll',
    () => {
      const i = Math.round(reel.scrollLeft / reel.clientWidth);
      if (set[i] && i !== at) mark(i);
      clearTimeout(rest);
      rest = setTimeout(() => (aim = at), 150);
    },
    { passive: true },
  );
  reel.addEventListener('click', (e) => {
    if (e.target.tagName !== 'IMG') box.close();
  });
  $('shut').addEventListener('click', () => box.close());
  $('prev').addEventListener('click', () => go(aim - 1));
  $('next').addEventListener('click', () => go(aim + 1));
  box.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d) {
      e.preventDefault();
      go(aim + d);
    }
  });
  addEventListener('resize', () => {
    if (box.open) go(at, true);
  });

  /* ---------- Opening slideshow: moves by itself every few seconds; arrows, swipe and arrow keys work too ---------- */
  const PAUSE = 4500; // time on each slide, in milliseconds
  const run = $('slides'),
    phone = matchMedia('(max-width:599px)');
  const laptopSet = [...run.children].map((s) => [...s.children]); // laptop: as written in index.html
  const phoneSet = Object.values(
    laptopSet
      .flat()
      .sort((a, b) => a.dataset.phone - b.dataset.phone)
      .reduce((g, b) => {
        (g[Math.floor(b.dataset.phone)] ??= []).push(b);
        return g;
      }, {}),
  ); // phone: one upright photo, or two landscape ones stacked
  const copy = (s) => {
    const c = s.cloneNode(true);
    c.inert = true;
    c.setAttribute('aria-hidden', 'true');
    return c;
  };
  const wide = () => run.getBoundingClientRect().width;
  let real,
    all,
    n,
    pos = 1,
    goal = 1,
    playing = !calm.matches,
    seen = true,
    timer,
    settle;
  const deal = () => {
    real = (phone.matches ? phoneSet : laptopSet).map((photos) => {
      const s = document.createElement('div');
      s.className = 'slide';
      s.append(...photos);
      return s;
    });
    n = real.length;
    all = [copy(real[n - 1]), ...real, copy(real[0])]; // copies at both ends make the loop seamless
    run.replaceChildren(...all);
    pos = goal = 1;
    hop(1);
    land();
  };
  const hop = (i) => run.scrollTo({ left: i * wide(), behavior: 'instant' });
  const ready = (i) => {
    for (const s of all.slice(Math.max(0, i - 1), i + 3))
      for (const im of s.querySelectorAll('img')) im.loading = 'eager';
  };
  const again = () => {
    clearTimeout(timer);
    if (playing)
      timer = setTimeout(() => {
        if (seen && !document.hidden && !box.open && now === 'home') step(1);
        else again();
      }, PAUSE);
  };
  const land = () => {
    if (!wide()) return;
    let i = Math.round(run.scrollLeft / wide());
    if (i < 1) {
      i = n;
      hop(i);
    } else if (i > n) {
      i = 1;
      hop(i);
    }
    pos = goal = i;
    $('which').textContent = i + ' of ' + n;
    ready(i);
    again();
  };
  const step = (d) => {
    if (goal + d < 0 || goal + d > n + 1) land();
    goal += d;
    ready(goal);
    run.scrollTo({ left: goal * wide(), behavior: calm.matches ? 'instant' : 'smooth' });
    again();
  };
  run.addEventListener(
    'scroll',
    () => {
      clearTimeout(settle);
      settle = setTimeout(land, 140);
    },
    { passive: true },
  );
  run.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b)
      openAt(
        b,
        real.flatMap((s) => [...s.children]),
      );
  });
  $('back').addEventListener('click', () => step(-1));
  $('fwd').addEventListener('click', () => step(1));
  document.querySelector('.show').addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d) {
      e.preventDefault();
      step(d);
    }
  });
  const label = () => ($('play').textContent = playing ? 'Pause' : 'Play');
  $('play').addEventListener('click', () => {
    playing = !playing;
    label();
    if (playing) step(1);
    else clearTimeout(timer);
  });
  new IntersectionObserver(([e]) => (seen = e.isIntersecting)).observe(run);
  new ResizeObserver(() => {
    if (wide()) {
      hop(pos);
      land();
    }
  }).observe(run); // keeps its place on resize and when coming back to this page
  label();
  deal();
  phone.addEventListener('change', deal);

  /* ---------- Opening: waits for the first photo, then click, flash, and the site opens. A tap fires it early ---------- */
  const intro = $('intro'),
    later = (ms) => new Promise((done) => setTimeout(done, ms));
  let fired = false;
  const fire = async () => {
    if (fired) return;
    fired = true;
    intro.classList.add('fire');
    await later(600); // click and flash, until the screen is white
    intro.classList.add('open');
    document.documentElement.classList.remove('wait');
    again();
    await later(1200);
    intro.remove();
  };
  if (calm.matches) intro.remove();
  else {
    document.documentElement.classList.add('wait');
    intro.addEventListener('click', fire);
    const photo = real[0]
      .querySelector('img')
      .decode()
      .catch(() => {});
    Promise.race([Promise.all([later(1500), photo, document.fonts.ready]), later(4500)]).then(fire);
  }

  /* ---------- Contact form: writes the WhatsApp message as people type ---------- */
  const form = $('ask'),
    val = (id) => $(id).value.trim();
  const write = () => {
    const kind =
      {
        Wedding: 'a wedding',
        'Couple shoot': 'a couple shoot',
        'Bridal portrait': 'a bridal portrait',
        'Fashion shoot': 'a fashion shoot',
      }[val('f-kind')] || 'a shoot';
    let when = '';
    if (val('f-date')) {
      const [y, m, d] = val('f-date').split('-').map(Number);
      when =
        ' on ' +
        new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
    }
    const text =
      'Hello Sattwik, ' +
      (val('f-name') ? 'this is ' + val('f-name') + '. ' : '') +
      'I would like to ask about ' +
      kind +
      when +
      (val('f-place') ? ' in ' + val('f-place') : '') +
      '.' +
      (val('f-note') ? ' ' + val('f-note') : '');
    $('wa').href = 'https://wa.me/917003896360?text=' + encodeURIComponent(text);
  };
  for (const ev of ['input', 'change']) form.addEventListener(ev, write);
  form.addEventListener('submit', (e) => e.preventDefault());
  write();
}
