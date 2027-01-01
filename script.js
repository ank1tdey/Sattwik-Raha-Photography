/* Sattwik Raha Photography
   Pages, photo viewer, full gallery, enquiry form, camera opening and Enter screen */
{
  const $ = (id) => document.getElementById(id),
    body = document.body;
  const calm = matchMedia('(prefers-reduced-motion:reduce)');

  /* ---------- Pages: each .view is a page, chosen by the #name in the address ---------- */
  const views = [...document.querySelectorAll('.view')],
    links = [...document.querySelectorAll('#nav a')],
    spot = {};
  const shoots = ['wedding', 'pre-wedding', 'portraits', 'fashion'];
  let now = 'home',
    clicked = false,
    first = true;
  const menu = (open) => {
    body.classList.toggle('open', open);
    $('menu').setAttribute('aria-expanded', open);
    $('menu').setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    $('main').inert = open;
  };
  const has = document.querySelector('.has');
  has.addEventListener('mouseenter', () => has.classList.remove('done')); // the list closes after a choice, and opens again on the next hover
  const drop = (open) => {
    has.classList.toggle('show', open);
    $('more').setAttribute('aria-expanded', open);
  };
  const show = () => {
    let name = location.hash.slice(1);
    if (!views.some((v) => v.dataset.view === name)) name = 'home';
    if (!first) spot[now] = scrollY;
    if ($('box').open) $('box').close();
    if (name === 'full-gallery') fill();
    for (const v of views) v.hidden = v.dataset.view !== name;
    const parent = shoots.includes(name) || name === 'full-gallery' ? '#gallery' : '';
    for (const a of links)
      a.hash === '#' + name
        ? a.setAttribute('aria-current', 'page')
        : a.hash === parent
          ? a.setAttribute('aria-current', 'true')
          : a.removeAttribute('aria-current');
    const v = views.find((v) => !v.hidden);
    body.dataset.view = now = name;
    document.title = (v.dataset.title ? v.dataset.title + ', ' : '') + 'Sattwik Raha Photography';
    menu(false);
    drop(false);
    has.classList.add('done');
    if (!first) {
      scrollTo(0, clicked ? 0 : spot[name] || 0);
      if (clicked) v.querySelector('h1').focus({ preventScroll: true });
    }
    first = clicked = false;
  };
  /* the full gallery takes its rows from the four category pages, in turn */
  const fill = () => {
    if ($('everything').children.length) return;
    const sets = shoots.map((s) => [...document.querySelectorAll('[data-view="' + s + '"] .row')]);
    for (let i = 0; i < Math.max(...sets.map((s) => s.length)); i++)
      for (const s of sets) if (s[i]) $('everything').append(s[i].cloneNode(true));
  };
  addEventListener('hashchange', show);
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.has')) drop(false);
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
      drop(false);
      scrollTo(0, 0);
    } else clicked = true;
  });
  $('menu').addEventListener('click', () => menu(!body.classList.contains('open')));
  $('more').addEventListener('click', () => drop($('more').getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (body.classList.contains('open')) {
      menu(false);
      $('menu').focus();
    }
    drop(false);
  });
  show();

  /* ---------- Photo viewer: swipe, arrow keys, or the two arrows ---------- */
  const box = $('box'),
    reel = $('reel');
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
  $('main').addEventListener('click', (e) => {
    const b = e.target.closest('.mosaic button');
    if (!b) return;
    set = [...b.closest('.mosaic').querySelectorAll('button')];
    reel.replaceChildren(
      ...set.map((s) => {
        const f = document.createElement('figure'),
          from = s.firstElementChild,
          im = new Image(+from.getAttribute('width'), +from.getAttribute('height'));
        im.loading = 'lazy';
        im.alt = from.alt;
        im.style.setProperty('--w', from.getAttribute('width') + 'px');
        im.src = from.getAttribute('src');
        f.append(im);
        return f;
      }),
    );
    box.showModal();
    mark(set.indexOf(b));
    go(at, true);
    $('shut').focus();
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

  /* ---------- Enquiry form: checks the boxes, then opens WhatsApp with the message written ---------- */
  const PHONE = '917003896360'; // WhatsApp number, with country code
  const form = $('ask'),
    fields = [...form.querySelectorAll('[required]')],
    val = (id) => $(id).value.trim();
  const today = new Date();
  today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  $('f-date').min = today.toISOString().slice(0, 10);
  const good = (f) => f.value.trim() !== '' && f.validity.valid;
  const tell = (f) => {
    const l = f.closest('.f');
    l.querySelector('em')?.remove();
    const bad = !good(f);
    l.classList.toggle('bad', bad);
    f.setAttribute('aria-invalid', bad);
    if (bad) {
      const m = document.createElement('em');
      m.textContent = f.dataset.miss;
      l.append(m);
    }
  };
  const write = () => {
    $('f-date').classList.toggle('set', !!val('f-date'));
    let when = '';
    if (val('f-date')) {
      const [y, m, d] = val('f-date').split('-').map(Number);
      when = new Date(y, m - 1, d).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    }
    const text =
      'Hello Sattwik, this is ' +
      val('f-name') +
      '. I would like to enquire about a shoot.\n\nEvent date: ' +
      when +
      '\nLocation: ' +
      val('f-place') +
      '\nEmail: ' +
      val('f-email') +
      '\n\n' +
      val('f-note');
    $('wa').href = 'https://wa.me/' + PHONE + (fields.every(good) ? '?text=' + encodeURIComponent(text) : '');
  };
  for (const ev of ['input', 'change'])
    form.addEventListener(ev, (e) => {
      if (e.target.closest('.bad')) tell(e.target);
      write();
    });
  $('wa').addEventListener('click', (e) => {
    write();
    if (!fields.every(good)) {
      e.preventDefault();
      fields.forEach(tell);
      fields.find((f) => !good(f)).focus();
      $('said').textContent = 'A few details are missing above.';
      return;
    }
    $('said').textContent =
      'WhatsApp is opening with your enquiry. Press send there so it reaches Sattwik. You can also call +91 70038 96360.';
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    $('wa').click();
  });
  write();

  /* ---------- Opening: the camera clicks and flashes, then the wall of photos with Enter, then the site ----------
   A link straight to another page, such as #wedding, skips the Enter screen */
  const WALL = 5000; // time on each wall, in milliseconds
  const intro = $('intro'),
    door = $('door'),
    enter = $('enter'),
    root = document.documentElement,
    later = (ms) => new Promise((done) => setTimeout(done, ms));
  const behind = ['.skip', '.top', '#main', '.foot'].map((s) => document.querySelector(s)),
    greet = now === 'home';
  const large = [...door.querySelectorAll('.b i')],
    loaded = (list) =>
      Promise.all(
        list.map((src) => {
          const i = new Image();
          i.src = src;
          return i.decode().catch(() => {});
        }),
      );
  let fired = false,
    entered = false,
    turn;
  const hold = (on) => {
    root.classList.toggle('wait', on);
    for (const e of behind) e.inert = on;
  };
  const welcome = async () => {
    // the first wall is showing: bring in the second, then let them take turns
    for (const i of large) i.style.backgroundImage = 'url(' + i.dataset.src + ')';
    if (calm.matches) return;
    await loaded(large.filter((i) => i.offsetWidth).map((i) => i.dataset.src));
    if (!entered) turn = setInterval(() => door.classList.toggle('turn'), WALL);
  };
  const comeIn = async () => {
    if (entered) return;
    entered = true;
    clearInterval(turn);
    hold(false);
    scrollTo(0, 0);
    door.classList.add('gone');
    await later(calm.matches ? 0 : 1000);
    door.remove();
  };
  enter.addEventListener('click', comeIn);
  addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && greet && fired) comeIn();
  });
  const fire = async () => {
    if (fired) return;
    fired = true;
    intro.classList.add('fire');
    await later(600); // click and flash, until the screen is white
    intro.classList.add('open');
    if (greet) welcome();
    else hold(false);
    await later(1200);
    intro.remove();
    for (const n of ['wedding-mukut', 'hero-about', 'pre-wedding-field'])
      new Image().src = 'images/' + n + '.jpg'; // page-top photos, ready before they are asked for
  };
  if (!greet) door.remove();
  if (calm.matches) {
    intro.remove();
    fired = true;
    if (greet) {
      hold(true);
      welcome();
    }
  } else {
    hold(true);
    intro.addEventListener('click', fire);
    const photos = [greet ? 'images/wall.jpg' : document.querySelector('.view:not([hidden]) img').src];
    Promise.race([Promise.all([later(1500), loaded(photos), document.fonts.ready]), later(5000)]).then(fire);
  }
}
