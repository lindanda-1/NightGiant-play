'use strict';
(() => {
const books = /* BOOKS */;
const $ = id => document.getElementById(id);
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const tabs = books.map(b => $(b.key));
const desk = $('desk'), volume = $('volume'), spread = $('spread');
const left = $('left'), right = $('right'), cover = $('cover');
const detail = $('detail'), viewport = $('viewport'), full = $('full');
const number = $('number'), notice = $('notice');
const source = new Map();
let book = books[0], focus = 1, layout, busy = false, refresh = false;
const label = () => book.subject + ' · 五年级上册';
function src(n) {
  const name = book.key + '/' + n + '.jpg';
  const inline = $(name);
  if (!inline) return name;
  if (source.has(name)) {
    const cached=source.get(name);
    source.delete(name);
    source.set(name,cached);
  } else {
    const s = atob(inline.textContent.trim());
    const a = new Uint8Array(s.length);
    for(let i=0;i<s.length;i++) a[i]=s.charCodeAt(i);
    source.set(name, URL.createObjectURL(new Blob([a], {type:'image/jpeg'})));
    // Bound the number of extra blob URLs kept alive when reading offline.
    if (source.size>14) {
      const oldest=source.keys().next().value;
      URL.revokeObjectURL(source.get(oldest));
      source.delete(oldest);
    }
  }
  return source.get(name);
}
function visiblePages(n) {
  if (n===1 || n===book.total || innerWidth < 720 || innerWidth < innerHeight * .96)
    return [n];
  return [n - n%2,n - n%2+1];
}
function describe(n) {
  if (n===1) return '封面';
  if (n===book.total) return '封底';
  return ({2:'封二',3:'扉页',4:'版权页'})[n] || ('第 '+n+' 张');
}
async function load(n) {
  const im = new Image();
  im.src=src(n);
  im.alt=label()+'，'+describe(n);
  im.draggable=false;
  await im.decode();
  return im;
}
async function motion(element, frames, duration=380) {
  if (reduce.matches || !element.animate) return;
  const animation=element.animate(frames,{duration,easing:'cubic-bezier(.22,.68,.24,1)',fill:'forwards'});
  await animation.finished;
  animation.cancel();
}
function bendingSheet() {
  const canvas = $('turn');
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false});
  if (!gl) return null;
  const W=1, D=1800/1274, NX=56, NZ=26, blank=null;
  /* BOOK_GEOMETRY */
  const sheet=grid(null,null);
  const program=prog(`
    attribute vec3 p,n;
    attribute vec2 uv;
    varying vec2 coords;
    varying vec3 norm;
    void main(){
      gl_Position=vec4(p.x,-p.z*1.17963,-p.y*.7,1.-p.y*.105);
      coords=uv;
      norm=n;
    }`,`
    precision mediump float;
    uniform sampler2D paperA,paperB;
    uniform float dir;
    varying vec2 coords;
    varying vec3 norm;
    void main(){
      bool front=gl_FrontFacing==(dir>0.);
      vec2 q=vec2(gl_FrontFacing?coords.x:1.-coords.x,coords.y);
      vec3 rgb=front?texture2D(paperA,q).rgb:texture2D(paperB,q).rgb;
      vec3 N=normalize(norm)*(gl_FrontFacing?1.:-1.);
      float light=.72+.28*abs(N.y)-.125*N.x;
      gl_FragColor=vec4(rgb*light,1.);
    }`);
  gl.useProgram(program);
  for (let [name,buffer,size] of [['p',sheet.p,3],['n',sheet.n,3],['uv',sheet.u,2]]) {
    const loc=gl.getAttribLocation(program,name);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc,size,gl.FLOAT,false,0,0);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,sheet.i);
  gl.enable(gl.DEPTH_TEST);
  canvas.addEventListener('webglcontextlost',()=>{bend=null});
  return async (a,b,dir,opening)=>{
    const scale=Math.min(devicePixelRatio,1.7);
    canvas.width=Math.round(spread.clientWidth*scale);
    canvas.height=Math.round(spread.clientHeight*1.2*scale);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform1f(gl.getUniformLocation(program,'dir'),dir);
    const textures=[a,b].map((image,i)=>{
      gl.activeTexture(gl.TEXTURE0+i);
      gl.uniform1i(gl.getUniformLocation(program,i?'paperB':'paperA'),i);
      return tex(image);
    });
    try {
      await new Promise(resolve=>{
        const start=performance.now();
        function draw(now) {
          const t=clamp((now-start)/(opening?580:455));
          deform(sheet,t,dir,0,0,opening);
          gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
          gl.drawElements(gl.TRIANGLES,sheet.count,gl.UNSIGNED_SHORT,0);
          canvas.hidden=false;
          canvas.style.filter='drop-shadow('+Math.round(12*dir*Math.sin(Math.PI*t))+'px 7px 9px #35261336)';
          if(t<1) requestAnimationFrame(draw);
          else resolve();
        }
        draw(start);
      });
    } finally {
      canvas.hidden=true;
      textures.forEach(t=>gl.deleteTexture(t));
    }
  };
}
let bend;
function place(arr) {
  spread.classList.toggle('solo',arr.length===1);
  spread.style.setProperty('--cols',arr.length);
  left.hidden=arr.length===1;
  if (arr.length===2) left.replaceChildren(arr[0]);
  right.replaceChildren(arr[arr.length-1]);
}
function update() {
  const closed=focus===1;
  desk.hidden=$('brand').hidden=$('open').hidden=!closed;
  spread.hidden=$('close').hidden=$('controls').hidden=closed;
  document.body.classList.toggle('reading',!closed);
  document.title='拾光书桌 · '+label();
  tabs.forEach(t=>t.setAttribute('aria-pressed',String(t.id===book.key)));
  $('volume').setAttribute('aria-label','翻开'+label());
  const [first,second]=layout;
  number.value=first;
  $('second').textContent=second?'–'+second:'';
  $('total').textContent='/ '+book.total;
  $('caption').textContent=first===2 && !second?'封二':first===book.total?'封底':'书页';
  $('next').disabled=first===book.total;
  $('status').textContent=label()+'，'+(closed?'封面':layout.map(describe).join('、'));
}
async function swap(arr,dir,opening) {
  if (bend===undefined && !reduce.matches) {
    try {bend=bendingSheet()} catch(e){bend=null}
  }
  if (!reduce.matches && arr.length===2 && (opening || layout.length===2) && bend) {
    const from=opening ? cover : (dir>0?right:left).firstElementChild;
    const to=arr[dir>0?0:1];
    if (opening) {
      $('open').hidden=true;
      place(arr);
      spread.hidden=false;
      const a=desk.getBoundingClientRect(), b=right.getBoundingClientRect();
      const target='translate(-50%,0) translate('+(b.x+b.width/2-a.x-a.width/2)+'px,'+(b.y+b.height/2-a.y-a.height/2)+'px) scale('+b.height/a.height+')';
      spread.style.visibility='hidden';
      document.body.classList.add('reading');
      await Promise.all([
        motion(desk,[{transform:'translate(-50%,0)'},{transform:target}],420),
        motion(volume,[{transform:getComputedStyle(volume).transform},{transform:'rotateY(0deg)'}],420),
        motion($('cast'),[{opacity:1},{opacity:0}],300)
      ]);
      desk.hidden=true;
      spread.style.visibility='';
      left.style.visibility='hidden';
      spread.classList.add('unfolding');
    }
    (dir>0?right:left).replaceChildren(arr[dir>0?1:0]);
    try {await bend(from,to,dir,opening)}
    finally {
      left.style.visibility='';
      spread.classList.remove('unfolding');
    }
  } else if (opening || layout.length!==arr.length || !bend) {
    place(arr);
    desk.hidden=true;
    spread.hidden=false;
    document.body.classList.add('reading');
    await motion(spread,[{opacity:.15,transform:'translate(-50%,-50%) scale(.86) rotateY(-12deg)'},{opacity:1,transform:'translate(-50%,-50%)'}]);
  } else {
    const original=right.firstElementChild;
    place(arr);
    if (!reduce.matches) {
      original.className='fly';
      spread.append(original);
      original.style.transformOrigin=dir>0?'left':'right';
      await motion(original,[{opacity:1,transform:'perspective(1100px) rotateY(0)'},{opacity:.2,transform:'perspective(1100px) rotateY('+(-dir*88)+'deg)'}],330);
      original.remove();
    }
  }
}
async function go(n, target=book, instant=false) {
  if (busy || !Number.isInteger(n) || n<1 || n>target.total) return;
  busy=true;
  notice.hidden=true;
  const old=book;
  book=target;
  const next=visiblePages(n);
  try {
    if (n===1) {
      const image=await load(1);
      if (focus!==1) await motion(spread,[{opacity:1},{opacity:0,transform:'translate(-50%,-50%) scale(.82)'}],230);
      else if (old!==target) await motion(desk,[{opacity:1},{transform:'translateX(-56%) rotateY(32deg)',opacity:0}],220);
      cover.src=image.src;
      cover.alt=image.alt;
      await cover.decode();
      document.documentElement.style.setProperty('--tint',book.key==='sx'?'#4898b5':'#e98e30');
      if (old!==target && focus===1) motion(desk,[{transform:'translateX(-43%) rotateY(-28deg)',opacity:0},{transform:'translateX(-50%)',opacity:1}],320);
    } else if (instant || !next.every(p=>layout.includes(p)) || next.length!==layout.length) {
      const arr=await Promise.all(next.map(load));
      if(!instant) await swap(arr,n>focus?1:-1,focus===1);
      place(arr);
    }
    focus=n;
    layout=next;
    update();
  } catch(err) {
    book=old;
    notice.hidden=false;
    notice.textContent='第 '+n+' 张未能打开。请确认教材文件完整，解压后再打开。';
    console.error(err);
    if (layout) update();
  } finally {
    busy=false;
    if(refresh){refresh=false;go(focus,book,true)}
  }
}
function step(dir) {
  if (!layout || busy) return;
  go(dir>0?layout[layout.length-1]+1:layout[0]-1);
}
function magnify(leaf,e) {
  if (busy || detail.open) return;
  const rect=leaf.getBoundingClientRect();
  const x=e?.clientX?(e.clientX-rect.x)/rect.width:.5;
  const y=e?.clientY?(e.clientY-rect.y)/rect.height:.22;
  full.src=leaf.firstElementChild.src;
  full.alt=leaf.firstElementChild.alt;
  detail.showModal();
  viewport.scrollLeft=x*full.clientWidth-innerWidth/2;
  viewport.scrollTop=y*full.clientWidth*1800/1274-innerHeight/2;
}
let pan=null;
viewport.onpointerdown=e=>{
  if(e.pointerType!=='mouse')return;
  pan={x:e.clientX,y:e.clientY,l:viewport.scrollLeft,t:viewport.scrollTop};
  viewport.setPointerCapture(e.pointerId);
};
viewport.onpointermove=e=>{
  if(!pan)return;
  viewport.scrollLeft=pan.l+pan.x-e.clientX;
  viewport.scrollTop=pan.t+pan.y-e.clientY;
};
viewport.onlostpointercapture=()=>pan=null;
$('exit').onclick=()=>detail.close();
$('zoom').onclick=()=>magnify(layout.length===2 && focus===layout[0] && focus!==2?left:right);
let swipe=null,dragged=false;
spread.onpointerdown=e=>{
  if(busy)return;
  dragged=false;
  swipe={x:e.clientX,y:e.clientY};
  e.target.setPointerCapture(e.pointerId);
};
spread.onpointercancel=()=>swipe=null;
spread.onpointerup=e=>{
  if(!swipe)return;
  const dx=e.clientX-swipe.x,dy=e.clientY-swipe.y;
  dragged=Math.hypot(dx,dy)>12;
  swipe=null;
  if (Math.abs(dx)>38 && Math.abs(dx)>Math.abs(dy)) step(dx<0?1:-1);
};
for(let leaf of [left,right]) leaf.onclick=e=>{if(!dragged || !e.detail)magnify(leaf,e)};
$('open').onclick=volume.onclick=()=>go(2);
tabs.forEach((tab,i)=>tab.onclick=()=>{if(book!==books[i]) go(1,books[i])});
$('close').onclick=()=>go(1);
$('contents').onclick=()=>go(book.contents);
$('prev').onclick=()=>step(-1);
$('next').onclick=()=>step(1);
number.onfocus=()=>number.select();
number.onblur=()=>{number.value=layout[0]};
$('jump').onsubmit=e=>{
  e.preventDefault();
  const n=Number(number.value);
  number.blur();
  if(n<1||n>book.total || !Number.isInteger(n)){
    notice.hidden=false;
    notice.textContent='请输入 1 到 '+book.total+' 的电子书页序。';
  } else go(n);
};
addEventListener('keydown',e=>{
  if(detail.open || e.altKey || e.ctrlKey || e.metaKey)return;
  if(e.target===number){if(e.key==='Escape') number.blur();return}
  if(e.key==='ArrowRight'||e.key==='PageDown')step(1);
  else if(e.key==='ArrowLeft'||e.key==='PageUp')step(-1);
  else if(e.key==='End')go(book.total);
  else if(e.key==='Home'||e.key==='Escape')go(1);
  else return;
  e.preventDefault();
});
addEventListener('resize',()=>{
  if(busy)refresh=true;
  else if(layout && focus>1 && visiblePages(focus).length!==layout.length)go(focus,book,true);
});
go(1);
})();
