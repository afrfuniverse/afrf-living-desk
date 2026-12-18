// Rainlight. Coordinates refer to the unscaled illustration.
(() => {
  'use strict';
  const W = 1672, H = 941;
  const { random, sin, cos, PI, min, max } = Math;
  const rand = (a, b) => a + random() * (b - a);
  const clamp = n => min(1, max(0, n));
  const glass = new Path2D(
    'M290 0 H1352 Q1310 110 1393 203 L1335 220 L1343 291 L1383 263 ' +
    'L1400 375 L1382 396 L1402 458 L1394 536 L1431 593 L1440 650 ' +
    'L1340 655 L1339 716 L148 747 Q178 539 225 342 Z'
  );
  const seated = new Path2D(
    'M936 795 Q943 694 1033 685 Q1028 604 1072 503 L1060 458 L1080 436 ' +
    'Q1052 401 1081 352 L1083 293 L1138 326 L1168 325 Q1194 291 1213 293 ' +
    'L1228 365 L1273 474 Q1340 555 1340 696 L1320 795 Q1125 819 936 795 Z'
  );
  const curious = new Path2D(
    'M1068 384 L1101 346 L1110 278 L1160 321 L1197 335 Q1230 312 1245 321 ' +
    'L1247 388 L1270 448 L1080 450 Z'
  );
  const asleep = new Path2D(
    'M849 772 L853 677 L859 633 L894 644 L974 590 L994 575 ' +
    'Q1213 482 1337 663 L1334 776 Q1195 854 849 772 Z'
  );

  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  // Prepaint the inverted sky, dark core, rim and point reflections once.
  function bead(warm) {
    const c = canvas(40, 56), g = c.getContext('2d');
    g.beginPath();
    g.moveTo(20, 2);
    g.bezierCurveTo(32, 2, 39, 28, 38, 36);
    g.bezierCurveTo(36, 58, 4, 60, 2, 36);
    g.bezierCurveTo(1, 25, 10, 2, 20, 2);
    const fill = g.createRadialGradient(21, 21, 0, 20, 22, 32);
    fill.addColorStop(0, '#00112766');
    fill.addColorStop(.52, '#041d34c0');
    fill.addColorStop(.72, '#04132ad4');
    fill.addColorStop(.88, warm ? '#ffb463' : '#66b6e4');
    fill.addColorStop(1, '#eaffff');
    g.fillStyle = fill;
    g.fill();
    g.strokeStyle = '#bddafa7a';
    g.lineWidth = 1.7;
    g.stroke();
    g.fillStyle = '#faffff';
    g.beginPath();
    g.ellipse(14, 11, 3.2, 6, .48, 0, 2*PI);
    g.ellipse(29, 42, 3, 2, -.5, 0, 2*PI);
    g.fill();
    return c;
  }
  const cold = bead(false), gold = bead(true);

  // Independent stereo soundscapes synthesized locally. The two co-prime loop
  // lengths keep the breaking surf and patter moving relative to one another.
  function ambience(ctx) {
    const nodes = [];
    function loop(sea, seconds) {
      const rate = 24000, frames = seconds * rate;
      const b = ctx.createBuffer(2, frames, rate);
      for (let channel = 0; channel < 2; ++channel) {
        const samples = b.getChannelData(channel);
        let soft = 0, body = 0, low = 0;
        for (let i = 0; i < frames; i++) {
          const white = random() * 2 - 1;
          soft += .49 * (white - soft);
          body += .119 * (soft - body);
          low += .015 * (body - low);
          const phase = i / frames * 2 * PI;
          const swell = .57 + .25 * sin(phase*3 + sin(phase) + channel*.25) + .11*cos(phase*5);
          samples[i] = sea ? (low*2 + .2*body + .045*soft) * swell : .48*soft + .66*body - low;
        }
        if (!sea) {
          // Short, randomly damped impacts on different parts of the pane.
          for (let n = 0; n < seconds*57; n++) {
            const start = Math.floor(random()*frames);
            const k = rand(.08,.75), vol = .04 + .36 * random()**4;
            let f = 0, amp = vol;
            const decay = rand(.988,.997);
            for (let j = 0; j < 1400; j++) {
              f += .57 * (random()*2-1-f);
              samples[(start+j)%frames] += amp * (f + .46*sin(k*j));
              amp *= decay;
            }
          }
        }
      }
      const source = ctx.createBufferSource(), gain = ctx.createGain();
      source.buffer = b;
      source.loop = true;
      gain.gain.value = 0;
      source.connect(gain).connect(ctx.destination);
      source.start();
      nodes.push([source,gain]);
      return gain.gain;
    }
    const surf = loop(true,19), rain = loop(false,13);
    return {
      set(enabled, level) {
        surf.setTargetAtTime(enabled ? .29 : 0,ctx.currentTime,.19);
        rain.setTargetAtTime(enabled ? .23*level : 0,ctx.currentTime,.14);
      },
      destroy() {
        for (const [source, gain] of nodes) {
          source.stop();
          source.disconnect();
          gain.disconnect();
        }
      }
    };
  }

  window.scenes.rain = (root, api) => {
    let level = .6, sleep = false, looking = false, lamp = true;
    let now = 0, attention = 0, paused = false, sound = false, audio, disposed = false;
    function layer(node, x=0, y=0) {
      node.style.cssText = 'position:absolute;pointer-events:none;left:'+x+'px;top:'+y+'px';
      root.appendChild(node);
      return node;
    }
    const base = layer(new Image(W,H));
    base.src = api.asset('rainlight.png');

    // Keep the original harbor stationary. Only composite the alternate pose
    // in the hand-matched region, with a soft falloff at its outer boundary.
    function pose(file, x, y, w, h, path, duration) {
      const c = layer(canvas(w,h),x,y), img = new Image();
      c.style.opacity = '0';
      c.style.transition = 'opacity '+duration+'ms ease';
      img.onload = () => {
        if (disposed) return;
        const g = c.getContext('2d');
        g.translate(-x,-y);
        g.filter = 'blur(6px)';
        g.fill(new Path2D(path));
        g.filter = 'none';
        g.globalCompositeOperation = 'source-in';
        g.drawImage(img,0,0,W,H);
      };
      img.src = api.asset('rain/'+file+'.png');
      return c;
    }
    const look = pose('look',952,223,413,360,
      'M1008 258 H1290 L1314 524 H998 Z',170);
    const nap = pose('sleep',753,209,643,690,
      'M1004 260 H1299 L1328 525 L1344 651 L1343 833 H816 V568 L996 538 Z',380);
    const weather = layer(canvas(1330,760),130,0);
    const g = weather.getContext('2d');
    g.translate(-130,0);
    const tone = layer(document.createElement('div'));
    tone.style.cssText += ';inset:0;transition:opacity .55s';
    const off = layer(canvas(914,H),758);
    off.style.cssText += ';opacity:0;transition:opacity .34s';
    // The light reaches the near side of the glass, but not the hillside.
    // Paint the shadow once per pose change, leaving distant windows lit.
    function shadows() {
      const shade = off.getContext('2d');
      shade.save();
      shade.translate(-758,0);
      shade.clearRect(758,0,914,H);
      const falloff = shade.createRadialGradient(1599,482,0,1570,536,750);
      falloff.addColorStop(0,'#05152ddf');
      falloff.addColorStop(.47,'#03172fc0');
      falloff.addColorStop(1,'#08163800');
      shade.fillStyle = '#000';
      shade.fillRect(758,0,914,H);
      shade.globalCompositeOperation = 'destination-out';
      shade.fillStyle = '#000000bd';
      shade.filter = 'blur(14px)';
      shade.fill(glass);
      shade.globalCompositeOperation = 'source-over';
      shade.fillStyle = '#000';
      shade.filter = 'blur(7px)';
      shade.fill(sleep ? asleep : seated);
      if (looking) shade.fill(curious);
      shade.filter = 'none';
      shade.globalCompositeOperation = 'source-in';
      shade.fillStyle = falloff;
      shade.fillRect(758,0,914,H);
      shade.restore();
    }
    const shade = layer(document.createElement('div'));
    shade.style.cssText += ';inset:0;opacity:0;transition:opacity .28s;background:#14213487;'+
      'clip-path:polygon(1516px 308px,1560px 298px,1615px 298px,1659px 305px,1672px 340px,1672px 500px,1560px 502px,1450px 494px)';

    function syncAudio() {
      if (sound && !paused && !audio) {
        const ctx = api.audio();
        if (ctx) audio = ambience(ctx);
      }
      if (audio) audio.set(sound && !paused, level);
    }
    function update(s) {
      const redraw = !s.lamp && (lamp || s.sleep!==sleep);
      level = clamp(s.rain / 100);
      lamp = s.lamp;
      sleep = s.sleep;
      sound = s.sound;
      if (redraw) shadows();
      if (!level) taps.length = 0;
      if (sleep) attention = 0;
      nap.style.opacity = sleep ? '1' : '0';
      off.style.opacity = shade.style.opacity = lamp ? '0' : '1';
      tone.style.background = ({
        night: 'linear-gradient(120deg,#050e34a8,#07163b6b 60%,#0a0a210d)',
        dawn: 'radial-gradient(ellipse at 38% 30%,#ffb99655,transparent 58%),linear-gradient(#b8aaff26,transparent)',
        day: 'radial-gradient(ellipse at 47% 22%,#bbecff4d,transparent 67%),linear-gradient(#ceefff20,transparent)',
        dusk: 'transparent'
      })[s.period];
      syncAudio();
    }

    const glints = [];
    for (const [x, y, w] of [[474,505,21],[636,513,10],[717,533,6],[744,534,8],
                              [863,535,7],[908,536,17],[932,536,8],[972,536,6],[1012,536,9]]) {
      for (let i = 0; i < 21; i++) {
        const d = random()**1.5;
        glints.push({x:x+rand(-w,w)*(1+d),y:y+157*d,phase:rand(0,7),
          w:rand(2,5+w*.54),speed:rand(1.7,4.7),v:(1-d)*rand(.36,1)});
      }
    }
    const beacon = g.createRadialGradient(474,367,0,474,367,65);
    beacon.addColorStop(0,'#fffed1');
    beacon.addColorStop(.14,'#ffc76e9b');
    beacon.addColorStop(1,'#ffb14d00');
    function harbor(t) {
      const strength = (.5 + .5*cos(t*.81))**9;
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = .15 + strength * .76;
      g.fillStyle = beacon;
      g.fillRect(408,301,132,132);
      g.fillStyle = '#ffae4f';
      for (const p of glints) {
        const phase = t*p.speed + p.phase;
        g.globalAlpha = p.v*(.28+.28*sin(phase)) * (p.x < 530 ? .55 + strength : 1);
        g.fillRect(p.x + sin(phase*.47)*4,p.y + cos(phase)*1.3,p.w*(.82+.45*cos(phase)),1.28);
      }
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
    }

    // Fine rain crossing the bay, then slower, irregular runs down the glass.
    const falling = Array.from({length:500}, (_,i) => ({
      x: rand(155,1460), y: rand(-30,755), speed:rand(365,650)*(i%2?.77:1),
      size:rand(9,24), lean:rand(.055,.122)
    }));
    function streaks(t,dt) {
      const wind = .046*sin(.81*t)+.024*sin(1.37*t);
      for (let depth=0;depth<2;depth++) {
        g.beginPath();
        g.strokeStyle = depth ? '#c1e6ff2e' : '#a9dbff19';
        g.lineWidth = depth ? .73 : .55;
        for (let i=depth;i<falling.length*level;i+=2) {
          const d = falling[i], speed = d.speed*(.78+.38*level);
          d.x -= dt*speed*(wind+d.lean);
          d.y += dt*speed;
          if (d.y>792) {
            d.y -= 805;
            d.x = rand(160,1510);
          }
          g.moveTo(d.x,d.y);
          g.lineTo(d.x+(d.lean+wind)*d.size,d.y-d.size);
        }
        g.stroke();
      }
    }

    function drop(x,y,r,active=false) {
      return {x, y, r, life:0, speed:active ? 109 : 0,
        run:active ? rand(.6,1.9) : 0, target:rand(70,166), wait:rand(.36,6.6),
        wave:rand(0,8), drift:0, trail:[], expiry:rand(7,22)};
    }
    function scatter() {
      return drop(rand(202,1416),rand(-20,715),1.2 + random()**3*6.8);
    }
    const beads = Array.from({length:365}, () => {
      const d = scatter();
      d.life = rand(1,6);
      return d;
    });
    const taps = [];
    function run(d,dt) {
      d.life += dt;
      if (d.run>0) d.run -= dt;
      else if ((d.wait-=dt)<0 && d.r>4.1) {
        d.run = rand(.29,1.19);
        d.wait = rand(.77,5.4);
      }
      const move = d.run>0 ? d.target*(.72+.35*sin(d.y*.089+d.wave)) : 0;
      d.speed += (move-d.speed)*min(1,dt*11);
      if (d.speed>1) {
        const distance = dt*d.speed;
        d.drift = .87*d.drift + .13*rand(-.24,.24);
        d.x += distance*(d.drift+.103*sin(d.y*.055+d.wave)+.04*sin(d.y*.19));
        d.y += distance;
        const last = d.trail[d.trail.length-1];
        if (!last || d.y-last.y>2.6) d.trail.push({x:d.x,y:d.y,born:d.life});
      }
      while (d.trail.length && d.life-d.trail[0].born>1.36) d.trail.shift();
      const alpha = clamp(min(d.life*3,d.expiry-d.life,(800-d.y)/46));
      if (d.trail.length>2) {
        g.globalAlpha = alpha*.46 * clamp(1.36-d.life+d.trail[d.trail.length-1].born);
        g.beginPath();
        g.moveTo(d.trail[0].x,d.trail[0].y);
        for (const pt of d.trail) g.lineTo(pt.x,pt.y);
        g.lineWidth = d.r*.37;
        g.strokeStyle = '#041728';
        g.stroke();
        g.lineWidth = d.r*.143;
        g.strokeStyle = '#99d8f6';
        g.stroke();
      }
      const warm = (d.y>337 && Math.abs(d.x-474)<63) ||
        (d.y>365 && d.x>610) || (lamp && d.x>1160);
      const h = d.r*(1.17+.38*clamp(d.speed/100));
      g.globalAlpha = alpha * clamp(.57 + d.r*.055);
      g.drawImage(warm ? gold : cold,d.x-d.r/2,d.y-h*.7,d.r,h);
      return d.y > 810 || d.life > d.expiry;
    }
    const steam = g.createLinearGradient(0,664,0,482);
    steam.addColorStop(0,'#ffdea600');
    steam.addColorStop(.18,'#ffebc4');
    steam.addColorStop(.58,'#ffe8cd99');
    steam.addColorStop(1,'#ffeed000');
    function coffee(t) {
      g.globalCompositeOperation = 'lighter';
      g.strokeStyle = steam;
      for (let k=0;k<4;k++) {
        const start = 1377 + k*6;
        g.beginPath();
        for (let j=0;j<=180;j+=3) {
          const height = j/180;
          const phase = j*.075 - t*1.93 + k*1.4;
          const x = start + (3+height*13)*sin(phase) +
            height*(18*sin(j*.052-t*1.18)+11*sin(t*.71+j*.031));
          g.lineTo(x,662-j);
        }
        g.lineWidth = 12;
        g.globalAlpha = .038;
        g.stroke();
        g.lineWidth = 5;
        g.globalAlpha = .057;
        g.stroke();
        g.lineWidth = 1.65;
        g.globalAlpha = .096;
        g.stroke();
      }
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
    }

    function frame(t,dt) {
      now = t;
      dt = paused ? 0 : min(.09,dt || 0);
      const turn = !sleep && attention>now;
      if (turn!==looking) {
        looking = turn;
        look.style.opacity = looking ? '1' : '0';
        if (!lamp) shadows();
      }
      g.clearRect(130,0,1330,760);
      g.save();
      g.clip(glass);
      harbor(t);
      if (level>0) {
        streaks(t,dt);
        for (let i=0;i<beads.length*level;i++) {
          if (run(beads[i],dt)) beads[i] = scatter();
        }
      }
      for (let i=taps.length-1;i>=0;i--) {
        if (run(taps[i],dt)) taps.splice(i,1);
      }
      // The sitting and sleeping silhouettes each have a separate matte.
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = '#000';
      g.fill(sleep ? asleep : seated);
      if (looking) g.fill(curious);
      g.restore();
      coffee(t);
    }
    function inside(path,x,y) {
      // isPointInPath takes canvas coordinates, independent of the transform.
      return g.isPointInPath(path,x-130,y);
    }
    function point(x,y,click) {
      const cat = inside(sleep ? asleep : seated,x,y) || (looking && inside(curious,x,y));
      const light = (y>292 && y<505 && x>1519-(y-292)*.35) ||
        (y>=505 && y<631 && x>1529 && x<1655);
      const hit = cat || light || (level>0 && inside(glass,x,y));
      if (cat && !sleep) attention = now+3.4;
      if (!click || !hit) return hit;
      if (cat) {
        if (sleep) attention = now+4.2;
        api.patch({sleep:!sleep});
      } else if (light) {
        api.patch({lamp:!lamp});
      } else {
        // A tap dislodges a large drop, followed by a few much smaller ones.
        taps.push(drop(x,y,11,true));
        for (let i=0;i<7;i++) taps.push(drop(x+rand(-21,21),y+rand(-20,16),rand(2,5)));
        if (taps.length>72) taps.splice(0,8);
      }
      return true;
    }
    return {
      update, frame, point,
      pause(flag) {
        paused = flag;
        syncAudio();
      },
      destroy() {
        disposed = true;
        if (audio) audio.destroy();
        for (const el of [base,look,nap,weather,tone,off,shade]) el.remove();
      }
    };
  };
})();
