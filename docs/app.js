const $ = selector => document.querySelector(selector);
const menu = $('#menu');
function toggleMenu(open) {
  $('#links').classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
}
menu.onclick = () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') toggleMenu(false);
});
function setLight(light) {
  document.body.classList.toggle('light', light);
  $('#theme').setAttribute('aria-pressed', light);
}
try { setLight(localStorage.lurusTheme === 'light'); } catch {}
$('#theme').onclick = () => {
  setLight(!document.body.classList.contains('light'));
  try { localStorage.lurusTheme = document.body.classList.contains('light') ? 'light' : 'dark'; } catch {}
};
for (const tab of document.querySelectorAll('[data-screen]')) {
  tab.onclick = () => {
    if (tab.getAttribute('aria-pressed') === 'true') return;
    $('.tabs [aria-pressed=true]').setAttribute('aria-pressed', false);
    tab.setAttribute('aria-pressed', true);
    $('#screen').onload = () => reveal($('#screen'), 0, 10);
    $('#screen').src = 'assets/screens/lurus-' + tab.dataset.screen + '.png';
    $('#screen').alt = 'Lurus Launcher — ' + tab.textContent;
  };
}

// A fixed seed keeps the silhouette and pixel texture stable on reload.
let seed = 391;
function random() {
  seed = seed * 16807 % 2147483647;
  return seed / 2147483647;
}
const snow = document.createDocumentFragment();
for (let i=0; i<108; i++) {
  const flake = document.createElement('i');
  const size = 1 + random() ** 3 * 3;
  const x = random() * 100;
  const phase = random();
  const opacity = random() * .55 + .12;
  const duration = 22 - size * 3 + (i % 5);
  flake.style.cssText = `width:${size}px;height:${size}px;left:${x}%;opacity:${opacity};
    --drift:${Math.sin(i * 2.4) * 46}px;
    animation-duration:${duration}s;animation-delay:${-phase * duration}s`;
  snow.append(flake);
}
$('.sky').append(snow);

// Bake digits into two textures. Per frame each visible face only needs one draw.
const ctx = $('canvas').getContext('2d');
ctx.imageSmoothingQuality = 'medium';
function texture(top, n) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = n*20;
  const g = tile.getContext('2d');
  g.font = 'bold 25px monospace';
  g.scale(1.48,1);
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  const levels = Array.from({length:256}, random);
  const grass = Array.from({length:16}, () => 2 + Math.floor(random()*4));
  for (let i=0; i<n; i++) {
    for (let j=0; j<n; j++) {
      const col = Math.floor(i*16/n), row = Math.floor(j*16/n);
      const light = levels[row*16 + col];
      const edge = !i || !j || i===n-1 || j===n-1;
      const bright = top || row < grass[col];
      g.globalAlpha = edge ? .98 : (bright ? .58 + light*.42 : .28 + light**2*.71) * (.6 + random()*.4);
      g.fillText(Math.floor(random()*10), (10+i*20)/1.48, 18+j*20);
    }
  }
  return tile;
}
const lid = texture(true, 24), side = texture(false, 32);
const smallLid = texture(true, 6), smallSide = texture(false, 6);
function face(tile, a, b, d, opacity) {
  ctx.globalAlpha = opacity;
  ctx.setTransform((b.x-a.x)/320, (b.y-a.y)/320, (d.x-a.x)/320, (d.y-a.y)/320, a.x*2, a.y*2);
  ctx.drawImage(tile, 0, 0, 640, 640);
}
function cube(x, y, radius, yaw, pitch) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const h = Math.sqrt(1-pitch*pitch) * radius;
  const corners = [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v]) => ({
    x:x + radius*(c*u - s*v), y:y - h - radius*pitch*(s*u + c*v)
  }));
  face(radius < 30 ? smallLid : lid, corners[3], corners[2], corners[0], 1);
  for (let i=0; i<4; i++) {
    const b = corners[i], a = corners[(i+1)%4];
    if (a.x <= b.x) continue;
    const light = .76 + .23*(b.y-a.y)/(2*radius*pitch);
    face(radius < 30 ? smallSide : side, b, a, {x:b.x, y:b.y+h*2}, light);
  }
}
const dust = Array.from({length:140}, (_,i) => {
  const angle = random()*Math.PI*2, distance = 205 + random()*100;
  return {x:330 + Math.cos(angle)*distance, y:205 + Math.sin(angle)*distance*.65,
    alpha:random()**2*.63, digit:String(i%10)};
});
let targetX=0, targetY=0, tiltX=0, tiltY=0, time=0;
function draw() {
  ctx.setTransform(2,0,0,2,0,0);
  ctx.clearRect(0,0,660,450);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 9px monospace';
  for (const p of dust) {
    ctx.globalAlpha = p.alpha*(.66 + .33*Math.cos(time+p.x));
    ctx.fillText(p.digit, p.x+tiltX*8, p.y+Math.sin(time*.6+p.x)*12);
  }
  const yaw = Math.PI/4 + time*.19 + tiltX*.38;
  const pitch = .386 + Math.sin(time*.48)*.035 - tiltY*.065;
  cube(330, 213+6*Math.sin(time*1.1), 132, yaw, pitch);
  cube(97, 147+12*Math.sin(time), 21, -yaw*1.5, pitch);
  cube(565, 248+14*Math.cos(time*.88), 25, yaw*1.8, pitch);
  cube(114, 340+7*Math.cos(time), 12, yaw, pitch);
  cube(549, 74+8*Math.sin(time*1.2), 11, -yaw, pitch);
}
const hero = $('.hero');
hero.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || paused) return;
  const box = hero.getBoundingClientRect();
  targetX = (e.clientX-box.left)/box.width*2-1;
  targetY = (e.clientY-box.top)/box.height*2-1;
});
hero.addEventListener('pointerleave', () => { targetX = targetY = 0; });
for (const card of document.querySelectorAll('article')) {
  card.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--x', e.clientX-rect.left+'px');
    card.style.setProperty('--y', e.clientY-rect.top+'px');
  });
}
for (const rail of document.querySelectorAll('.rail')) {
  const part = rail.firstElementChild;
  for (let i=0; i<5; i++) rail.append(part.cloneNode(true));
}

let frame, previous, paused;
function tick(now) {
  frame = requestAnimationFrame(tick);
  if (now-previous < 15) return;
  const dt = Math.min((now-previous)/1000, .08);
  previous = now;
  time += dt;
  const ease = 1-Math.exp(-dt*5);
  tiltX += (targetX-tiltX)*ease;
  tiltY += (targetY-tiltY)*ease;
  draw();
}
function syncLoop() {
  cancelAnimationFrame(frame);
  if (!paused && !document.hidden && !hero.classList.contains('offscreen')) {
    previous = performance.now();
    frame = requestAnimationFrame(tick);
  }
}
document.addEventListener('visibilitychange', syncLoop);
const visible = new IntersectionObserver(entries => {
  for (const entry of entries) {
    entry.target.classList.toggle('offscreen', !entry.isIntersecting);
    if (entry.target === hero) syncLoop();
  }
});
visible.observe(hero);
visible.observe($('#features'));

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const running = new Set();
function setPaused(value) {
  paused = value;
  document.documentElement.classList.toggle('paused', paused);
  document.documentElement.classList.toggle('playing', !paused);
  const label = paused ? 'Включить анимацию' : 'Приостановить анимацию';
  $('#motion').title = label;
  $('#motion').setAttribute('aria-label', label);
  if (paused) for (const effect of running) effect.cancel();
  syncLoop();
}
let savedPause = false;
try { savedPause = localStorage.lurusPause === 'true'; } catch {}
draw();
setPaused(savedPause || reduced.matches);
reduced.addEventListener('change', () => setPaused(savedPause || reduced.matches));
$('#motion').onclick = () => {
  savedPause = !paused;
  setPaused(savedPause);
  try { localStorage.lurusPause = savedPause; } catch {}
};

function reveal(element, delay=0, distance=24) {
  if (paused || !element.animate) return;
  const effect = element.animate([
    {opacity:0, transform:'translateY('+distance+'px)'},
    {opacity:1, transform:'translateY(0)'}
  ], {duration:550, delay, easing:'cubic-bezier(.18,.75,.22,1)', fill:'backwards'});
  running.add(effect);
  effect.onfinish = effect.oncancel = () => running.delete(effect);
}
const entrance = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entrance.unobserve(entry.target);
    const card = entry.target;
    const stagger = card.matches('article') && innerWidth > 1000;
    reveal(card, stagger ? [...card.parentNode.children].indexOf(card)*95 : 0);
  }
});
document.querySelectorAll('article, .wrap h2, #design .tabs, #install > div:last-child, #answers').forEach(el => entrance.observe(el));
reveal($('canvas'));
[...$('.intro').children].forEach((el,i) => reveal(el, 65+i*70, 16));


// Keep the bundled release available when GitHub is unreachable.
async function refreshRelease() {
  const repo='https://github.com/maynes01/Lurus-Launcher/releases/';
  const response=await fetch('https://api.github.com/repos/maynes01/Lurus-Launcher/releases?per_page=10');
  if(!response.ok) return;
  for(const release of await response.json()){
    const tag=release.tag_name;
    if(release.draft || release.prerelease || !/^v\d+\.\d+\.\d+$/.test(tag)) continue;
    const name='Lurus-Setup-'+tag.slice(1)+'-x64.exe';
    const has=file=>release.assets.some(asset=>asset.name===file);
    if(!has(name) || !has('SHA256SUMS.txt')) continue;
    if(tag.localeCompare('v2.0.3','en',{numeric:true})<=0) return;
    const base=repo+'download/'+tag+'/';
    document.querySelectorAll('.download').forEach(link=>link.href=base+name);
    $('#version').textContent=name;
    $('#version').href=repo+'tag/'+tag;
    $('#checksum').href=base+'SHA256SUMS.txt';
    return;
  }
}
refreshRelease().catch(()=>{});

const search = $('#search');
const topics = [...document.querySelectorAll('.topics button')];
const groups = [...document.querySelectorAll('#answers > div')];
let selected = 0;
const normalize = value => value.toLowerCase().replaceAll('ё', 'е').replace(/[\s–—-]+/g, '');
function filterQuestions() {
  const query = normalize(search.value);
  const matches = [];
  groups.forEach((group, index) => {
    topics[index].setAttribute('aria-pressed', !query && index === selected);
    let count = 0;
    for (const item of group.querySelectorAll('details')) {
      item.hidden = query ? !normalize(item.textContent).includes(query) : index !== selected;
      item.open = false;
      if (!item.hidden) {
        count++;
        matches.push(item);
      }
    }
    group.hidden = !count;
  });
  if (matches.length === 1) matches[0].open = true;
  $('#status').textContent = query ? 'Найдено ответов — ' + matches.length : '';
  $('#missing').hidden = matches.length > 0;
}
topics.forEach((button, index) => {
  button.onclick = () => {
    selected = index;
    search.value = '';
    filterQuestions();
  };
});
search.addEventListener('input', filterQuestions);
filterQuestions();

