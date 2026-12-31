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
    $('.tabs [aria-pressed=true]').setAttribute('aria-pressed', false);
    tab.setAttribute('aria-pressed', true);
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
    --phase:${phase * 100}%;--drift:${Math.sin(i * 2.4) * 46}px;
    animation-duration:${duration}s;animation-delay:${-phase * duration}s`;
  snow.append(flake);
}
$('.sky').append(snow);

const ctx = $('canvas').getContext('2d');
ctx.scale(2,2);
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
ctx.fillStyle = '#fff';
function digit(x,y,alpha,size) {
  ctx.globalAlpha = Math.min(1,alpha);
  ctx.font = 'bold ' + size + 'px monospace';
  ctx.fillText(Math.floor(random()*10),x,y);
}

// Project the three visible faces of a grass block into a grid of digits.
function block(cx,top,r,n) {
  const step = r/n;
  const depth = r*.43;
  const height = r*1.04;
  for(let face=0;face<3;face++) {
    const texture = Array.from({length:256},()=>random());
    const fringe = Array.from({length:16},()=>2+Math.floor(random()*4));
    for(let i=0;i<n;i++) {
      for(let j=0;j<n;j++) {
        const u=(i+.5)/n, v=(j+.5)/n;
        const col=Math.floor(u*16), row=Math.floor(v*16);
        const t=texture[row*16+col];
        const grass=row<fringe[col];
        let light=face===0 ? .45+t*.55 : (grass?.48:.12)+t**2*.57;
        if(face===2) light*=.55;
        if(i===0 || j===0 || (face===0 && (i===n-1 || j===n-1))) light=.98;
        const x=cx + (face===0 ? u-v : face===1 ? -u : u)*r;
        const y=top + (face===0 ? (u+v)*depth : (2-u)*depth+v*height);
        digit(x,y,light*(.4+random()*.85),step*(face===0?1.26:1.55));
        if(face && j===n-1 && n>12) {
          const trail=random()**3*12+1;
          for(let k=1;k<trail;k++)
            digit(x,y+k*step,.34*(1-k/trail)*random(),step*1.3);
        }
      }
    }
  }
}
block(330,18,190,32);
block(100,127,27,6);
block(560,222,34,7);
block(183,312,17,4);
block(513,62,14,4);
for(let i=0;i<180;i++){
  const angle=random()*Math.PI*2;
  const distance=205+random()*100;
  digit(330+Math.cos(angle)*distance,202+Math.sin(angle)*distance*.68,random()**2*.55,4+random()*6);
}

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
    if(tag.localeCompare('v2.0.1','en',{numeric:true})<=0) return;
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

