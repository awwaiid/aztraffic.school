// Small rotating review card in the bottom-left corner.
// Reads the reviews already on the page (#reviews .rev), so adding a review there adds it here too.
// Appears once the visitor has scrolled past the top of the page (so it never covers the hero's call
// buttons), hides while the full reviews section is on screen, changes every 8 seconds, pauses on hover,
// and stays closed for the rest of the visit once the X is clicked. Pages without #reviews get no card.
// Shuffle, then take reviews from each instructor in turn (Tammy, April, Duane, others) so the same
// instructor doesn't come up twice in a row while others still have reviews left. Also used by the reviews grid on the page.
function mixInstructors(items, textOf) {
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  var names = ['Tammy', 'April', 'Duane', 'Amanda', 'Rosey', 'Tamanique', 'Joseph'], groups = {};
  shuffle(items.slice()).forEach(function (it) {
    var t = textOf(it), k = 'other';
    for (var i = 0; i < names.length; i++) if (t.indexOf(names[i]) >= 0) { k = names[i]; break; }
    (groups[k] = groups[k] || []).push(it);
  });
  var keys = Object.keys(groups), out = [];
  while (out.length < items.length) {  // one round = one review from each instructor, in a fresh random order
    var round = shuffle(keys.filter(function (k) { return groups[k].length; }));
    if (out.length && round.length > 1 && round[0] === out[out.length - 1]._g) round.push(round.shift());
    round.forEach(function (k) { var it = groups[k].shift(); it._g = k; out.push(it); });
  }
  return out;
}

(function () {
  var DELAY = 4000, EVERY = 8000, KEY = 'revpop-closed';
  try { if (sessionStorage.getItem(KEY)) return; } catch (e) {}
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) EVERY = 12000;

  var revs = Array.prototype.map.call(document.querySelectorAll('#reviews .rev'), function (el) {
    var p = el.querySelector('p'), b = el.querySelector('.who b');
    return p && b ? { text: p.textContent.trim(), who: b.textContent.trim() } : null;
  }).filter(Boolean);
  if (!revs.length) return;
  revs = mixInstructors(revs, function (r) { return r.text; });

  var css = document.createElement('style');
  css.textContent =
    '.revpop{position:fixed;left:18px;bottom:18px;z-index:55;width:min(340px,calc(100vw - 36px));background:var(--white,#fff);' +
    'border:1px solid var(--line,#e3d6c2);border-radius:14px;box-shadow:0 6px 16px rgba(60,40,20,.12),0 18px 48px rgba(120,70,30,.18);' +
    'padding:14px 38px 14px 16px;font-size:.92rem;line-height:1.45;color:var(--ink,#241a14);' +
    'opacity:0;transform:translateY(12px);transition:opacity .35s ease,transform .35s ease;pointer-events:none}' +
    '.revpop.show{opacity:1;transform:none;pointer-events:auto}' +
    '.revpop .rp-stars{color:var(--gold,#d9a441);letter-spacing:2px;font-size:.9rem}' +
    '.revpop .rp-body{transition:opacity .3s ease}.revpop .rp-body.fade{opacity:0}' +
    '.revpop .rp-text{margin:4px 0 6px;font-style:italic;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}' +
    '.revpop .rp-who{font-size:.82rem;color:var(--muted,#6f6256)}.revpop .rp-who b{color:var(--ink,#241a14)}' +
    '.revpop .rp-x{position:absolute;top:6px;right:6px;width:30px;height:30px;border:0;background:none;font-size:1.25rem;line-height:1;' +
    'color:var(--muted,#6f6256);cursor:pointer;border-radius:8px}.revpop .rp-x:hover{background:var(--sand-2,#f3e9da)}' +
    '.revpop a{color:inherit;text-decoration:none}' +
    // On phones the "Call now" button sits bottom-right, so keep the card above it and smaller.
    '@media (max-width:620px){.revpop{left:12px;right:12px;width:auto;bottom:78px;font-size:.84rem;padding:10px 34px 10px 14px}' +
    '.revpop .rp-text{-webkit-line-clamp:2;margin:2px 0 4px}}';
  document.head.appendChild(css);

  var box = document.createElement('aside');
  box.className = 'revpop';
  box.setAttribute('aria-label', document.documentElement.lang === 'es' ? 'Reseñas de estudiantes' : 'Student reviews');
  box.innerHTML = '<button class="rp-x" type="button" aria-label="Close reviews">×</button>' +
    '<a href="#reviews" class="rp-body"><div class="rp-stars">★★★★★</div><p class="rp-text"></p>' +
    '<div class="rp-who"><b></b> · ' + (document.documentElement.lang === 'es' ? 'Reseña de Google' : 'Google review') + '</div></a>';
  document.body.appendChild(box);
  var body = box.querySelector('.rp-body'), text = box.querySelector('.rp-text'), who = box.querySelector('.rp-who b');

  var n = 0, timer = null, paused = false;
  function fill() { text.textContent = revs[n].text; who.textContent = revs[n].who; }
  function next() {
    if (paused) return;
    body.classList.add('fade');
    setTimeout(function () { n = (n + 1) % revs.length; fill(); body.classList.remove('fade'); }, 300);
  }
  fill();
  var ready = false, closed = false, section = document.getElementById('reviews');
  function update() {
    if (closed || !ready) return;
    var r = section.getBoundingClientRect(), inReviews = r.top < innerHeight && r.bottom > 0;
    box.classList.toggle('show', scrollY > innerHeight * 0.8 && !inReviews);
  }
  setTimeout(function () { ready = true; update(); }, DELAY);
  addEventListener('scroll', update, { passive: true });
  if (revs.length > 1) timer = setInterval(next, EVERY);
  box.addEventListener('mouseenter', function () { paused = true; });
  box.addEventListener('mouseleave', function () { paused = false; });
  box.querySelector('.rp-x').addEventListener('click', function () {
    closed = true; box.classList.remove('show'); clearInterval(timer);
    try { sessionStorage.setItem(KEY, '1'); } catch (e) {}
    setTimeout(function () { box.remove(); }, 400);
  });
})();
