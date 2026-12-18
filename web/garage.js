(() => {
  'use strict';
  const W = 1672, H = 941;
  const clip = n => Math.max(0, Math.min(1, n));
  const chassis = new Path2D(`M458 634 L468 620 463 551 Q463 542 472 536
    C481 483 552 479 622 463 Q612 458 617 442 Q621 425 648 429 Q662 429 661 444
    Q688 420 738 383 C786 343 838 334 944 336 C1090 338 1144 336 1192 371
    L1274 418 Q1468 416 1453 436 L1451 447 Q1469 458 1473 491 L1477 532
    L1500 544 1504 591 1486 635 1490 651 Q1486 662 1416 665
    Q1396 714 1332 711 Q1267 714 1250 687 L1163 696 1072 700 1006 700
    Q981 753 908 745 Q851 746 832 700 L598 665 Q588 687 511 673
    Q490 670 481 647 L468 643Z`);
  const opening = new Path2D('M285 114L1290 203V578L285 624Z');
  const glass = new Path2D(`M665 461 Q692 415 760 371 Q793 353 848 352
    Q873 352 880 366 L902 423 Q908 441 886 443 L798 455 Z
    M912 359 Q905 344 951 344 Q1126 337 1178 372 L1265 418
    L982 433 Q959 433 949 413Z`);
  const lamps = new Path2D(`M1094 521 Q1096 468 1129 468 H1220 Q1235 470 1241 519
    Q1242 528 1223 528 H1100 Z M1399 519 L1404 469 H1466 Q1473 478 1473 519 Z`);
  const rims = new Path2D();
  rims.ellipse(510,592,32.7,69,-.055,0,Math.PI*2);
  rims.moveTo(942,631);
  rims.ellipse(883,631,59.7,97,-.057,0,Math.PI*2);
  const pigments = {
    blue:[.015,.32,1.24], green:[.026,.83,.50], purple:[.59,.094,1.17],
    silver:[.83,.87,.96], red:[1.14,.033,.062]
  };
  const makeCanvas = (width,height) => Object.assign(document.createElement('canvas'), {width,height});

  function halo(ctx, x, y, w, h, color, strength) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(w,h);
    ctx.globalAlpha *= strength;
    const g = ctx.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0, color);
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }

  // This pass runs only for a new finish or light preset. Retain the source's
  // neutral specular reflections, using its warm channel separation as pigment.
  function finish(photo, {period,paint,rims:rim}) {
    const out = makeCanvas(W,H);
    const c = out.getContext('2d',{willReadFrequently:true});
    c.drawImage(photo,0,0);
    let frame;
    try { frame = c.getImageData(0,0,W,H); } catch { return out; }
    const mask = makeCanvas(W,H).getContext('2d',{willReadFrequently:true});
    mask.fillStyle = '#00ff00';
    mask.fill(opening);
    mask.fillStyle = '#ff0000';
    mask.fill(chassis);
    mask.fillStyle = '#000';
    mask.fill(new Path2D('M1166 676Q1171 644 1192 643L1266 639 1261 699 H1163Z'));
    mask.fill(glass);
    mask.fill(lamps);
    mask.fillStyle = '#0000ff';
    mask.fill(rims);
    const m = mask.getImageData(0,0,W,H).data, a = frame.data;
    const night = period==='night', day = period==='day', dawn = period==='dawn';
    const color = pigments[paint];
    for (let y=0,i=0; y<H; y++) {
      for (let x=0; x<W; x++,i+=4) {
        let r=a[i],g=a[i+1],b=a[i+2];
        if (m[i+1] && period!=='dusk') {
          const v = (r*.44+g*.42+b*.14)/255;
          const horizon = clip((y-112)/255), sea = clip((y-430)/22);
          let R,G,B;
          if (night) {
            R=5+v*v*28; G=9+v*v*65; B=17+v*90;
            if (r>175 && g>92 && x>425 && y>380+Math.max(0,650-x)*.19 && y<444 && r>b*1.3) {
              R=r; G=g; B=b;
            }
          } else if (day) {
            R=v*(124+horizon*137-sea*98); G=v*(237+horizon*62-sea*17); B=v*316+v*(1-v)*71;
          } else {
            R=v*(241+horizon*68); G=v*235; B=v*(321-horizon*100+sea*45);
          }
          const f=m[i+1]/255;
          r+=(R-r)*f; g+=(G-g)*f; b+=(B-b)*f;
        } else if (m[i+2] && rim!=='silver') {
          const v=(r+g+b)/3;
          const f=clip(1.3-(r-g)*.025)*m[i+2]/255;
          const metal=rim==='gold' ? [v*1.32,v*.89,v*.39+v**4*1.1e-8] :
            [v*.21+v**4*2.7e-8,v*.24+v**4*2.7e-8,v*.28+v**4*2.7e-8];
          r+=(metal[0]-r)*f; g+=(metal[1]-g)*f; b+=(metal[2]-b)*f;
        } else {
          const reflection = y>=665 && x<1080 ? clip((x-428)/70)*clip((1080-x)/60)*clip((r-b)*.018)*.9 : 0;
          if (color && r>g && r>b && (m[i] || reflection)) {
            const f=Math.max(m[i]/255,reflection);
            const base=Math.min(g,b), sat=r-base, gloss=clip((g-105)/132);
            const luster=sat*gloss*.43;
            r+=(base+sat*color[0]+luster-r)*f;
            g+=(base+sat*color[1]+luster-g)*f;
            b+=(base+sat*color[2]+luster-b)*f;
          }
          if (day || dawn) {
            const boost=(day?.54:.22)*clip(1.08-x/1540)*clip((y-110)/360);
            r+=r*boost*.8; g+=g*boost; b+=b*boost*1.16;
          } else if (night) {
            const shade=.55*clip((y-382)/245)*clip((984-x)/421);
            r*=1-shade; g*=1-shade*.68; b*=1-shade*.25;
          }
        }
        a[i]=r; a[i+1]=g; a[i+2]=b;
      }
    }
    c.putImageData(frame,0,0);
    if(day || night) {
      c.save();
      c.globalCompositeOperation='color';
      c.fillStyle=day?'#567daa':'#273b76';
      c.fill(glass);
      if(night) {
        c.globalCompositeOperation='multiply';
        c.fillStyle='#8092c4';
        c.fill(glass);
      }
      c.restore();
    }
    if (day || dawn) {
      c.globalCompositeOperation='screen';
      halo(c,388,435,645,630,day?'#c5ecff':'#ffaf71',day?.32:.22);
    }
    if (night) {
      c.globalCompositeOperation='screen';
      c.save();
      c.clip(opening);
      for (let i=0; i<145; i++) {
        const x=365+i*373%662,y=117+i*191%207;
        c.fillStyle='rgba(204,230,255,'+(.13+(i%9)*.055)+')';
        c.beginPath(); c.arc(x,y,.23+i%4*.18,0,7); c.fill();
      }
      c.restore();
      c.save(); c.translate(600,32); c.rotate(.141);
      halo(c,346,0,526,44,'#72dcff',.24);
      halo(c,655,-100,373,38,'#72dcff',.25);
      c.restore();
      halo(c,1626,325,78,194,'#60d7ff',.25);
    }
    return out;
  }

  // Project each rolling shutter slat toward the vanishing point. The aperture
  // and body share one stationary cutout, so the door travels behind the car.
  function shutter(ctx, amount) {
    ctx.clearRect(0,0,W,H);
    if (!amount) return;
    ctx.save();
    ctx.clip(opening);
    const background = new Path2D(chassis);
    background.rect(0,0,W,H);
    ctx.clip(background,'evenodd');
    const lip=amount*507;
    const panel=(d,u,fill)=>{
      ctx.beginPath();
      ctx.moveTo(285,117+d);
      ctx.lineTo(1290,206+d*.734);
      ctx.lineTo(1290,206+u*.734);
      ctx.lineTo(285,117+u);
      ctx.closePath();
      ctx.fillStyle=fill;
      ctx.fill();
    };
    const metal=ctx.createLinearGradient(285,0,1290,0);
    ['#0c1419','#34434a','#526169','#28363f','#182429','#34434a','#101b20'].forEach((v,i)=>metal.addColorStop(i/6,v));
    panel(-8,lip,metal);
    for(let d=lip;d>0;d-=34) {
      panel(d-34,d-31,'#ffffff14');
      panel(d-31,d-29,'#ffffff05');
      panel(d-14,d-4,'#06121924');
      panel(d-4,d-1,'#03080cce');
      panel(d-1,d,'#83979e88');
    }
    panel(lip-14,lip-13,'#c7e6fb99');
    panel(lip-12,lip,'#0e171c');
    panel(lip-4,lip,'#03090c');
    const shadow=ctx.createLinearGradient(282,110,259,470);
    shadow.addColorStop(0,'#000c'); shadow.addColorStop(.21,'#060d1311'); shadow.addColorStop(1,'#040d17aa');
    panel(-8,lip,shadow);
    ctx.restore();
  }

  // Three exhaust pulses per crank revolution. The half-order component adds
  // a slightly irregular six-cylinder rumble under the intake and starter.
  function ignition(ac, rev) {
    const t=ac.currentTime;
    const gain=()=>ac.createGain(), out=gain(), bus=gain();
    const voices=[];
    function curve(param,points) {
      param.setValueAtTime(points[0][1],t);
      for(const [delta,val] of points.slice(1)) param.linearRampToValueAtTime(val,t+delta);
    }
    function play(voice) { voices.push(voice); voice.start(t); }
    const rpm=rev ? [[0,135],[.09,265],[.16,172],[.25,331],[.32,225],[.40,404],[.49,1110],[.65,2280],[.81,2650],[.92,2520],[1.26,1610],[1.63,1170],[2.12,790],[2.43,865],[2.85,824]] : [[0,824]];
    const tone=ac.createOscillator(), shimmer=ac.createOscillator(), modulation=gain();
    const harmonics = new Float32Array(84);
    for(let i=1;i<harmonics.length;i++) {
      const n=i/6;
      harmonics[i]=(i%6===0?1:i%3===0?.21:.045)*Math.min(1,1.9/n)**1.39*Math.cos(n*.12);
    }
    tone.setPeriodicWave(ac.createPeriodicWave(new Float32Array(84),harmonics));
    curve(tone.frequency,rpm.map(([s,r])=>[s,r/120]));
    shimmer.frequency.value=1.53; modulation.gain.value=.102;
    shimmer.connect(modulation).connect(tone.frequency);
    const pipe=ac.createBiquadFilter();
    pipe.type='peaking'; pipe.frequency.value=122; pipe.Q.value=1.55; pipe.gain.value=5;
    tone.connect(pipe).connect(bus);
    play(shimmer); play(tone);
    const buf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);
    const wave=buf.getChannelData(0);
    for(let i=0;i<wave.length;i++) wave[i]=Math.random()*2-1;
    const air=ac.createBufferSource(), bore=ac.createBiquadFilter(), airflow=gain();
    air.buffer=buf; air.loop=true;
    bore.type='bandpass'; bore.Q.value=.97;
    curve(bore.frequency,rpm.map(([s,r])=>[s,100+r*.25]));
    curve(airflow.gain,rev?[[0,.03],[.35,.17],[.66,.53],[1.21,.28],[2,.15]]:[[0,.15]]);
    air.connect(bore).connect(airflow).connect(bus);
    if(rev) {
      const start=gain(), relay=ac.createBiquadFilter();
      relay.type='bandpass'; relay.Q.value=3.1;
      curve(relay.frequency,[[0,1640],[.048,931],[.25,1391],[.46,683]]);
      curve(start.gain,[[0,0],[.013,.29],[.036,.025],[.09,.12],[.15,.036],[.25,.134],[.32,.031],[.405,.122],[.49,0]]);
      air.connect(relay).connect(start).connect(out);
    }
    play(air);
    curve(bus.gain,rev?[[0,0],[.32,.037],[.43,.28],[.51,.18],[.77,.25],[.96,.237],[1.36,.143],[2.12,.13]]:[[0,0],[.23,.13]]);
    bus.connect(out); out.gain.value=.85; out.connect(ac.destination);
    return {
      stop(now) {
        const at=ac.currentTime;
        if(!now) {
          out.gain.setTargetAtTime(0,at,.079);
          tone.frequency.cancelScheduledValues(at);
          tone.frequency.setTargetAtTime(.42,at,.16);
        }
        const disconnect=()=>{ voices.forEach(v=>v.disconnect()); out.disconnect(); };
        if(now) disconnect(); else tone.onended=disconnect;
        voices.forEach(v=>v.stop(at+(now?0:.46)));
      }
    };
  }

  window.scenes.garage=function(root,api) {
    function layer(x=0,y=0,w=W,h=H) {
      const canvas=makeCanvas(w,h);
      canvas.style.cssText='position:absolute;pointer-events:none;left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px';
      root.appendChild(canvas);
      return canvas.getContext('2d');
    }
    const photo = new Image();
    photo.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    root.appendChild(photo);
    const main=layer(), coast=layer(285,341,391,217), door=layer(284,110,1007,515), shade=layer(0,0,1310,H);
    door.translate(-284,-110);
    const lights=layer(248,397,1360,533), smoke=layer(1170,565,502,259);
    let params, readied=false, key='', openAmount, previousAmount, motor=null;
    let lastLight=-1, engineAge=99, paused=false, lastCoast=-1, destroyed=false;
    const fumes=[];
    // Reuse a single feathered particle instead of building gradients at idle.
    const puff=makeCanvas(128,128);
    halo(puff.getContext('2d'),64,64,64,64,'#c7deed',1);
    function repaint() {
      if(!readied || !params) return;
      const next=[params.paint,params.rims,params.period].join('/');
      if(next===key) return;
      main.drawImage(finish(photo,params),0,0);
      key=next;
      main.save();
      main.clip(lamps);
      main.fillStyle='rgba(12,1,6,.60)';
      main.fillRect(1093,463,387,69);
      main.restore();
      main.save();
      main.globalCompositeOperation='multiply';
      halo(main,1321,825,298,186,'#230f13',.71);
      main.restore();
      lights.clearRect(0,0,1360,533);
      lights.save(); lights.translate(-248,-397);
      lights.save(); lights.clip(lamps); lights.drawImage(photo,0,0); lights.restore();
      lights.globalCompositeOperation='screen';
      for(const [x,y,r] of [[1147,499,22],[1201,497,22],[1422,495,15],[1454,495,14]]) {
        halo(lights,x,y,r*4,r*3.5,'#ff0f00',.60);
        halo(lights,x,y,r*1.6,32,'#ff3920',.52);
      }
      halo(lights,1181,499,216,3,'#ff2a19',.26);
      halo(lights,1442,495,147,2,'#ff3118',.22);
      halo(lights,1178,535,97,32,'#ff1600',.39);
      halo(lights,1441,539,69,29,'#ff1600',.33);
      halo(lights,457,529,77,64,'#a8daff',.51);
      halo(lights,471,532,20,19,'#fffefe',.92);
      halo(lights,379,663,121,43,'#a0d4ff',.42);
      halo(lights,1190,839,140,111,'#ff0000',.48);
      halo(lights,1447,814,97,114,'#ff0000',.52);
      lights.restore();
      lights.canvas.style.mixBlendMode='screen';
    }
    shade.save();
    shade.globalCompositeOperation='source-over';
    halo(shade,338,532,674,491,'#0a141e',.76);
    shade.fillStyle='#0613206e'; shade.fill(glass);
    shade.restore();
    shade.canvas.style.opacity='0';
    lights.canvas.style.opacity='0';
    coast.canvas.style.mixBlendMode='screen';
    smoke.canvas.style.mixBlendMode='screen';
    photo.onload=()=>{ if(!destroyed) { readied=true; repaint(); } };
    photo.src=api.asset('afterhours.png');

    function audio(rev) {
      if(paused || !params) return;
      if(params.engine && params.sound) {
        if(!motor) {
          const ac=api.audio();
          if(ac && ac.state!=='closed') motor=ignition(ac,rev);
        }
      } else if(motor) {
        motor.stop(!params.sound);
        motor=null;
      }
    }

    function update(state) {
      const rev=!!(params && !params.engine && state.engine);
      params={...state};
      if(openAmount===undefined) openAmount=state.door?1:0;
      if(rev) engineAge=0;
      repaint();
      audio(rev);
    }
    function frame(t,dt) {
      if(!params || paused) return;
      engineAge+=dt;
      openAmount=clip(openAmount+(params.door?1:-1)*dt/3.15);
      if(previousAmount!==openAmount) {
        const down=openAmount**2*(3-2*openAmount);
        shutter(door,down);
        shade.canvas.style.opacity=String(down);
        previousAmount=openAmount;
      }
      const night=params.period==='night';
      if(openAmount<1 && t-lastCoast>.094) {
        lastCoast=t;
        coast.clearRect(0,0,391,217);
        coast.save();
        coast.translate(15,-166);
        for(let i=0;i<36;i++) {
          const x=150+i*103%158,y=260-(x-150)*.152+Math.sin(i*31.7)*3.15;
          const glint=(.5+.5*Math.sin(i*3.31+t*(i%3+1)*.84));
          halo(coast,x,y,2,1.8,'#ffc678',(night?.76:.27)*glint);
        }
        for(let i=0;i<37;i++) {
          const y=275+i*37%76, x=i*419%160+Math.sin(t*.58+i)*5;
          halo(coast,x,y,4+i%17,1,'#e6ecff',(.04+.037*Math.sin(t+i))*(night?.7:1.3));
        }
        // A distant launch gliding into the headland. A short fragmented
        // reflection drifts across the waves beneath its navigation lamp.
        const boat=(t*4.8+71)%240-20, strength=clip((191-boat)/15);
        halo(coast,boat,294,6,5,'#ffb16b',strength*(night?.83:.44));
        halo(coast,boat,294,1.9,1.5,'#fff6db',strength);
        for(let i=1;i<7;i++) {
          halo(coast,boat+Math.sin(i*17+t*2)*1.5,294+i*2.35,1.6+i*.44,.65,
            '#ffe0ab',strength*(.54-i*.067)*(.77+.23*Math.sin(t*5+i)));
        }
        coast.restore();
      }
      const flash = params.engine && engineAge<.42 ? .42+.21*Math.sin(engineAge*50):1;
      const light=(params.engine?flash*(night?1:.86):night?.38:0);
      if(light!==lastLight) {
        lights.canvas.style.opacity=String(light);
        lastLight=light;
      }
      if(!params.engine && !fumes.length) return;
      smoke.clearRect(0,0,502,259);
      const rev=engineAge<1.6;
      if(params.engine && engineAge>.33 && fumes.length<54 && (rev || Math.random()<dt*11)) {
        fumes.push({x:Math.random()<.5?39:73,y:108,dx:Math.random()*28+(rev?128:52),
          dy:Math.random()*17-2,age:0,life:1.3+Math.random()*1.45,a:rev?.145:.081});
      }
      for(let i=fumes.length-1;i>=0;i--) {
        const f=fumes[i];
        f.age+=dt;
        const u=f.age/f.life;
        if(u>=1){fumes.splice(i,1);continue;}
        f.x+=f.dx*dt; f.y+=dt*(f.dy-53*u);
        const size=10+87*u;
        smoke.globalAlpha=f.a*(1-u)**1.65;
        smoke.drawImage(puff,f.x-size*1.33,f.y-size,size*2.66,size*2);
      }
    }
    return {
      update, frame,
      point(x,y,click) {
        const hot=main.isPointInPath(chassis,x,y);
        if(click && params && hot) api.patch({engine:!params.engine});
        return hot;
      },
      pause(flag) { paused=flag; if(!flag) audio(false); },
      destroy() {
        destroyed=true;
        if(motor) motor.stop(true);
        photo.onload=null;
        root.replaceChildren();
      }
    };
  };
})();
