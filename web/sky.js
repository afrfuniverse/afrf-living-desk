(() => {
  'use strict';
  const {sin, cos, PI, exp} = Math;
  const TAU = 2 * PI;
  const palettes = {
    dawn: ['linear-gradient(160deg,#82609944,#ffbc8645 65%,#805da023)', .67],
    day:  ['linear-gradient(150deg,#71b8ed66,#a4d5fb32 48%,#ffeca531 82%,#7ca2b92b)', .4],
    dusk: ['transparent', .93],
    night:['linear-gradient(155deg,#03072a85,#06103a70 55%,#11123b96)', 1]
  };
  // Sprite index, centre, square extent in the original artwork, atmospheric opacity.
  const town = [[0,429,344,119,.82],[3,1415,408,79,.62],[1,551,175,114,.73],
                [4,402,564,120,.86],[5,694,119,124,.84]];
  const beacons = [[438,340],[1422,398],[555,166],[386,561],[697,109]];
  const homes = [
    [1008,268,22,25,0],[934,255,12,25,0],[1054,257,10,26,0],[1009,327,20,30,0],
    [937,404,13,22,0],[714,499,31,31,0],[641,504,10,19,1],[715,452,11,15,1],
    [1152,527,20,24,2],[1086,528,9,17,2],[1151,491,8,13,2],
    [809,361,18,24,3],[753,362,9,16,3],[809,329,6,9,3],
    [1523,415,6,12,4],[1521,459,5,9,4],[1553,461,4,9,5]
  ];
  const lamps = [[857,483,40],[968,403,28],[1053,403,28],[1263,551,18],
    [1285,558,17],[1303,560,16],[1327,563,18],[1357,559,17],[1370,554,13],
    [1384,550,15],[1400,542,13],[1416,535,14],[1435,520,13],[1454,506,12]];

  // A tilted rotor disc in a pinhole camera. Sail battens and timber ribs
  // are projected from the same shaft, with depth for the pitched canvas.
  function windmill(c, angle) {
    c.save();
    c.translate(1022,202);
    c.lineCap = 'round';
    function line(a,b,w,color) {
      c.beginPath(); c.moveTo(...a); c.lineTo(...b);
      c.lineWidth=w; c.strokeStyle=color; c.stroke();
    }
    function disk(x,y,r,color) {
      c.beginPath(); c.arc(x,y,r,0,TAU); c.fillStyle=color; c.fill();
    }
    function blade(a, shadow) {
      const co=cos(a), si=sin(a);
      function p(u,v,z=0) {
        const x=u*co-v*si, y=u*si+v*co;
        const s=1380/(1380+.17*x-.10*y-z);
        return [(x*.985-.15*z)*s,(y*.94+.02*x+.10*z)*s];
      }
      const width=u=>9+u*.121;
      const shape = (u,side) => p(u,side*width(u),side*width(u)*.18);
      const tip=p(184,0);
      if (shadow) {
        line([0,0],tip,8,'#2a081790');
        c.beginPath();
        for (const [u,v] of [[40,-1],[177,-1],[177,1],[40,1]]) c.lineTo(...shape(u,v));
        c.closePath(); c.fillStyle='#2a081773'; c.fill();
        return;
      }
      function wood(from,to,w) {
        const dx=to[0]-from[0], dy=to[1]-from[1], len=Math.hypot(dx,dy);
        const dir=dy+.42*dx<0?-1:1;
        const offset=(v,s)=>[v[0]+s*dy*dir/len,v[1]-s*dx*dir/len];
        line([from[0]-1,from[1]+1.7],[to[0]-1,to[1]+1.7],w+1,'#371528b8');
        line(from,to,w,'#552721');
        line(offset(from,.35),offset(to,.35),w*.66,'#aa582c');
        line(offset(from,w*.32),offset(to,w*.32),w*.21,'#efaa56');
      }
      wood(p(2,0),p(46,0),9);
      for (let k=0;k<3;k++) {
        const r=42+45*k, end=r+45;
        const g=c.createLinearGradient(...shape(r+22,-1),...shape(r+22,1));
        ['#975051','#e08956','#ffc683','#ffd394','#fbb67c','#ad6155'].forEach(
          (col,i)=>g.addColorStop([0,.14,.38,.54,.79,1][i],col));
        c.beginPath(); c.moveTo(...shape(r,-1));
        c.quadraticCurveTo(...p(r+22,-width(r+22)+2),...shape(end,-1));
        c.quadraticCurveTo(...p(end-6,0,6),...shape(end,1));
        c.quadraticCurveTo(...p(r+22,width(r+22)-2),...shape(r,1));
        c.quadraticCurveTo(...p(r+4,0,6),...shape(r,-1));
        c.fillStyle=g; c.fill();
        c.fillStyle='rgba(69,29,59,'+(.065+.055*si+.025*co)+')'; c.fill();
        for(const v of [-1,1]) {
          line(shape(r,v),p(r+19,width(r)*v*.4,5),1.2,'#ffecb852');
          line(shape(end,v),p(end-15,width(end)*v*.56,5),2.1,'#9143543d');
        }
      }
      for(const v of [-1,1]) wood(shape(37,v),shape(183,v),5.2);
      for(const r of [42,87,132,177]) {
        wood(shape(r,-1.11),shape(r,1.11),r===177?6.6:4.7);
        for(const v of [-1,1]) {
          const [x,y]=shape(r,v);
          disk(x,y,2,'#692f19'); disk(x+.45,y-.65,1.05,'#ffcc6d');
        }
      }
    }
    // Clip moving cast shadows to the roof and the tower wall.
    c.save();
    c.beginPath(); c.moveTo(-29,-105); c.lineTo(-128,16);
    c.lineTo(-108,24); c.lineTo(-120,193); c.lineTo(47,193);
    c.lineTo(41,26); c.lineTo(62,17); c.closePath(); c.clip();
    c.translate(-17,11); c.globalAlpha=.54;
    for(let i=0;i<4;i++) blade(angle+i*PI/2,true);
    c.restore();
    for(let i=0;i<4;i++) blade(angle+i*PI/2,false);
    disk(-1,2,15,'#35172a');
    const bronze=c.createLinearGradient(-11,11,11,-11);
    ['#51252a','#b26430','#ffcf81'].forEach((col,i)=>bronze.addColorStop(i/2,col));
    disk(0,0,14,bronze); disk(0,0,11.8,'#5e3028');
    disk(.2,-.6,10.6,'#87442a'); disk(-.4,.4,7,'#562328');
    disk(.7,-.5,6.3,bronze); disk(1.6,-1.5,4,'#894321');
    for(let i=0;i<4;i++) disk(9*cos(angle+i*PI/2),9*sin(angle+i*PI/2),1.05,'#ffc471');
    c.restore();
  }

  // Parametric streams turn over the lip and then accelerate under gravity.
  function waterfall(c,t,glow) {
    c.save();
    c.lineCap='round';
    c.globalCompositeOperation='screen';
    for(let i=1;i<=86;i++) {
      const w=(i*.618034%1)-.5;
      const f=(t*(.55+.18*sin(i))+.329*i)%1;
      const head=f*.955, tail=Math.max(0,head-.041-.018*sin(i*25));
      c.beginPath();
      for(let j=0;j<=4;j++) {
        const u=tail+(head-tail)*j*.25;
        const x=1049+69*(1-exp(-8*u))+w*(47+20*u)+1.2*sin(10*u+3*t+i);
        const y=596-9*w+55*u+240*u*u;
        c.lineTo(x,y);
      }
      c.lineWidth=.35+1.6*(i%13/13);
      c.globalAlpha=sin(PI*f)*(.16+.27*(i%5)/5);
      c.strokeStyle=w<-.04?'#92edff':'#ffe6b7'; c.stroke();
    }
    for(let i=1;i<=18;i++) {
      const u=(i*.27+t*.37)%1;
      glow(1119+43*sin(i*3.1)+12*u,850-u*31,19+u*17,.14*sin(u*PI));
    }
    c.restore();
  }

  function ambience(ctx) {
    const src=ctx.createBufferSource(), gain=ctx.createGain();
    const noise=ctx.createBuffer(2,ctx.sampleRate*5,ctx.sampleRate);
    for(let n=0;n<2;n++) {
      const samples=noise.getChannelData(n);
      for(let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
    }
    src.buffer=noise; src.loop=true;
    const wind=ctx.createBiquadFilter(), water=ctx.createBiquadFilter();
    wind.type='lowpass'; wind.frequency.value=310; wind.Q.value=.28;
    water.type='bandpass'; water.frequency.value=1650; water.Q.value=.85;
    const wash=ctx.createGain(); wash.gain.value=.18;
    const breeze=ctx.createOscillator(), sweep=ctx.createGain();
    breeze.frequency.value=.064; sweep.gain.value=110;
    breeze.connect(sweep).connect(wind.frequency);
    src.connect(wind).connect(gain); src.connect(water).connect(wash).connect(gain);
    gain.connect(ctx.destination);
    gain.gain.value=0; gain.gain.setTargetAtTime(.14,ctx.currentTime,.7);
    breeze.start(); src.start();
    return {
      mute(flag){gain.gain.setTargetAtTime(flag?0:.14,ctx.currentTime,.14);},
      stop(){
        src.stop(); breeze.stop();
        [src,breeze,sweep,water,wind,wash,gain].forEach(node=>node.disconnect());
      }
    };
  }

  window.scenes.sky = function(root,api) {
    let state, angle=-.78, boost=0, sound, paused=false, loaded=false, lastTime=0;
    const element=(tag,css)=>{
      const el=document.createElement(tag);
      el.style.cssText='position:absolute;pointer-events:none;'+css;
      root.appendChild(el); return el;
    };
    const scene=element('img','inset:0;width:100%;height:100%');
    scene.alt=''; scene.src=api.asset('skyhaven.png');
    // Keep the original desktop image outside the short feathered cut-in.
    const plate=element('div','left:828px;top:24px;width:380px;height:340px;overflow:hidden;'+
      'mask-image:linear-gradient(to right,transparent,#000 6%,#000 94%,transparent),'+
      'linear-gradient(transparent,#000 6%,#000 97%,transparent);mask-composite:intersect');
    const mill=new Image();
    mill.alt=''; mill.style.cssText='position:absolute;left:-828px;top:-24px;width:1672px;height:941px;max-width:none';
    plate.appendChild(mill);
    const isles=town.map(([id,x,y,w])=>{
      const tile=element('div','opacity:0;filter:blur(.36px);left:'+(x-w/2)+'px;top:'+(y-w/2)+'px;width:'+w+'px;height:'+w+
        'px;background-size:300% 200%;background-position:'+(id%3*50)+'% '+(id>=3?100:0)+'%;');
      tile.style.backgroundImage='url("'+api.asset('sky/isles.png')+'")';
      return tile;
    });
    const wheel=element('canvas','left:814px;top:0;width:410px;height:410px');
    wheel.width=615; wheel.height=615;
    const rot=wheel.getContext('2d'); rot.scale(1.5,1.5); rot.translate(-814,0);
    const tint=element('div','inset:0');
    const fx=element('canvas','left:320px;top:0');
    fx.width=1352; fx.height=898;
    const c=fx.getContext('2d'); c.translate(-320,0);
    const halo=document.createElement('canvas');
    halo.width=halo.height=96;
    const h=halo.getContext('2d');
    const gradient=h.createRadialGradient(48,48,0,48,48,48);
    for(const [offset,color] of [[0,'#fffada'],[.12,'#ffc549ce'],[.32,'#ff912a70'],[.68,'#ff782018'],[1,'#ff741900']])
      gradient.addColorStop(offset,color);
    h.fillStyle=gradient; h.fillRect(0,0,96,96);
    function glow(x,y,r,alpha) {
      c.globalAlpha=Math.min(1,alpha);
      c.drawImage(halo,x-r,y-r,r*2,r*2);
    }
    function windows(t,light) {
      for(const [x,y,w,height,level] of homes) {
        const on=state.level>=level, lit=on?light:light*.37;
        const ctx=y<390 && x>900 ? rot : c;
        ctx.globalAlpha=1-lit; ctx.fillStyle='#271f3c';
        ctx.beginPath();
        ctx.roundRect(x-w/2,y-height/2,w,height,[w*.5,w*.5,0,0]); ctx.fill();
        if(on) {
          ctx.globalAlpha=lit*(.35+.06*sin(t*1.65+y));
          const r=w*1.9;
          ctx.drawImage(halo,x-r,y-r,2*r,2*r);
        }
      }
      rot.globalAlpha=c.globalAlpha=1;
    }
    function lighting(t,light) {
      c.save();
      for(const [x,y,r] of lamps) {
        if(state.lights) glow(x,y,r,light*(.74+.11*sin(t*2.35+x)));
        else {
          c.globalAlpha=.72; c.fillStyle='#693f40';
          c.beginPath(); c.ellipse(x,y,r*.225,r*.34,0,0,TAU); c.fill();
        }
      }
      if(state.lights && state.level) {
        for(let i=0;i<Math.min(state.level,beacons.length);i++) {
          const [x,y]=beacons[i];
          glow(x,y,11+3*(i%2),light*.67);
        }
      }
      const beam=t*.49, sweep=cos(beam);
      const extent=342*sweep;
      if(state.lights) {
        c.save(); c.globalCompositeOperation='screen'; c.translate(1536,354);
        const fade=c.createLinearGradient(0,0,extent,-22);
        fade.addColorStop(0,'#ffd77c98'); fade.addColorStop(1,'#ffb15600');
        c.globalAlpha=light*Math.abs(sweep);
        c.fillStyle=fade; c.beginPath(); c.moveTo(0,-6);
        c.lineTo(extent,-63+23*sin(beam)); c.lineTo(extent,42+23*sin(beam));
        c.lineTo(0,6); c.fill(); c.restore();
        glow(1536,354,72+11*sin(beam),light*(.79+.18*sin(beam)));
      }
      c.restore();
    }

    function frame(t,dt) {
      if(!state)return;
      lastTime=t;
      if(!paused) {
        boost*=exp(-dt*.75);
        angle=(angle+dt*(.265+.025*sin(t*.71)+boost))%TAU;
      }
      rot.clearRect(814,0,410,410);
      c.clearRect(320,0,1352,898);
      const light=palettes[state.period][1];
      windows(t,light);
      if(loaded) windmill(rot,angle);
      lighting(t,light);
      waterfall(c,t,glow);
      c.save();
      c.globalCompositeOperation='screen';
      if(light>.7) {
        c.fillStyle='#ffead8';
        for(let i=1;i<76;i++) {
          const x=346+(i*198.634)%1315, y=12+(i*i*73.157)%242;
          if(x>600 && x<1220 && y>40)continue;
          c.globalAlpha=(.44+.4*sin(i*217+t*.85))*(state.period==='night'?1:.58);
          c.beginPath(); c.arc(x,y,.38+i%6*.12,0,TAU); c.fill();
        }
      }
      if(state.lights) {
        for(let i=1;i<=21+state.level*4;i++) {
          const x=543+(i*131.24)%652+15*sin(.7*t+i);
          const phase=(.067*t+i*.734)%1;
          const y=610-125*phase+26*cos(i*67+.61*t);
          const brightness=light*sin(phase*PI)*(.6+.25*sin(2*t+i));
          glow(x,y,6+i%4,brightness);
          c.fillStyle='#ffec8c'; c.globalAlpha=brightness;
          c.beginPath(); c.arc(x,y,.95,0,TAU); c.fill();
        }
      }
      c.restore();
    }
    function syncSound() {
      if(!sound && state?.sound && !paused) {
        const ctx=api.audio();
        if(ctx)sound=ambience(ctx);
      }
      sound?.mute(paused||!state?.sound);
    }
    function update(next) {
      const first=!state;
      state=next;
      tint.style.background=palettes[state.period][0];
      isles.forEach((tile,i)=>{
        if(!first)tile.style.transition='opacity 1.65s ease-out';
        tile.style.opacity=state.level>i?town[i][4]:0;
      });
      syncSound();
      frame(lastTime,0);
    }
    function point(x,y,click) {
      const millHit=Math.hypot(x-1022,y-202)<190;
      const towerHit=x>1500&&x<1570&&y>304&&y<504;
      if(click && towerHit)api.patch({lights:!state.lights});
      if(click && millHit)boost=Math.min(2.4,boost+1.35);
      return millHit||towerHit;
    }
    mill.onload=()=>{ loaded=true; frame(lastTime,0); };
    mill.src=api.asset('sky/mill.png');
    return {
      frame, update, point,
      pause(flag){paused=flag; syncSound();},
      destroy(){mill.onload=null; sound?.stop(); root.replaceChildren();}
    };
  };
})();

