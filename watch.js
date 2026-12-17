(() => {
  const canvas = document.querySelector('.scene canvas');
  const ctx = canvas.getContext('2d');
  // The scene uses 560 × 212 world units. Loot uses half-unit pixels.
  canvas.width=2240;
  canvas.height=848;
  ctx.scale(4,4);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const vessel = document.createElement('canvas');
  vessel.width = 788;
  vessel.height = 576;
  const deck = vessel.getContext('2d');
  deck.scale(4,4);
  const ship = new Image();
  ship.src = 'privateer.png';
  const ensigns = new Image();
  ensigns.src = 'ensigns.png';

  let elapsed = 0;
  let previous = 0;
  let frame;
  function pixel(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }
  function fine(surface,x,y,w,h,color){
    surface.fillStyle=color;
    surface.fillRect(Math.round(x*4)/4,Math.round(y*4)/4,w,h);
  }
  function figureDetails(surface,x,feet,headY){
    fine(surface,x,headY,.5,2,'#684947');
    fine(surface,x+1.5,headY+.5,.5,.5,'#382e39');
    fine(surface,x+.5,headY+2,1,.5,'#cb9271');
    fine(surface,x-.5,feet-6,1,1,'#e1c5a3');
    fine(surface,x+.5,feet-5,.5,2,'#d5b691');
    fine(surface,x-1,feet-3,3,.5,'#523c40');
    fine(surface,x+.5,feet-3,.5,.5,'#e0b572');
    fine(surface,x+1.25,headY+.25,1,.25,'#805746');
    fine(surface,x+1.75,headY+.5,.25,.25,'#f9d3ad');
    fine(surface,x+2,headY+1,.5,.5,'#f0bc8b');
    fine(surface,x+.25,headY+1.75,1,.25,'#bf886c');
    fine(surface,x+.75,feet-4.5,.25,.25,'#f1d3a3');
    fine(surface,x-1,feet-3.25,2.5,.25,'#a08269');
  }
  function harborSmoke(t) {
    for (const [chimney, roof] of [[28,125], [73,129], [114,134]]) {
      for (let i = 0; i < 15; i++) {
        const age = (i / 15 + t * .089 + chimney * .01) % 1;
        const drift = age * age * 22 + Math.sin(t + age * 8) * age * 2;
        const size = Math.round(2 + age * 6);
        ctx.globalAlpha = .26 * Math.sin(Math.PI * age);
        pixel(chimney + drift, roof - age * 23, size, 3, '#dac1c3');
        pixel(chimney + drift + 2, roof - age * 23 - 1, size - 1, 2, '#dcced3');
      }
    }
    ctx.globalAlpha = 1;
  }

  function rigShip(t) {
    deck.clearRect(0, 0, vessel.width, vessel.height);
    deck.save();
    deck.imageSmoothingEnabled = false;
    // Keep the rigging on its native pixel grid. The swell moves the completed sprite.
    deck.translate(8, 5);
    deck.drawImage(ship, 0, 0);
    // Leave the yards fixed. Bow the cloth between their attachment points.
    for (const [mast, top, width, count] of [[39,37,33,2],[82,9,48,3],[127,26,39,2]]) {
      for (let j = 0; j < count; j++) {
        const w = width - (2-j)*6;
        const start = mast - Math.floor(w/2) + 8;
        const h = 13 + j*5;
        for (let row = 2; row < h-3; row++) {
          const bulge = Math.sin(Math.PI*row/h) * (1.6 + 1.4*Math.sin(t*2.3+mast*.05+j));
          const y = top+9+j*21+row;
          deck.drawImage(ship,start,y,w-14,1,start+Math.round(bulge),y,w-14,1);
        }
      }
    }
    if (ensigns.complete && ensigns.naturalWidth) {
      for (const [mast, top, spriteY] of [[82,-2,0],[39,19,16]]) {
        deck.fillStyle='#756050';
        deck.fillRect(mast,top,1,20);
        const hoist=spriteY===0?1:Math.min(1,(t-(firstShot-2.4))/2,smooth((departure-.45-t)/2.6));
        if(hoist<=0) continue;
        const flagTop=top+Math.round((1-hoist)*57);
        const clothWidth=Math.round(8+28*hoist);
        for (let column=0;column<clothWidth;column++) {
          const fold=Math.sin(t*4.5-column*.24+mast*.1);
          const y=flagTop+Math.round(fold*column/16);
          deck.drawImage(ensigns,Math.floor(column*36/clothWidth),spriteY,1,16,mast+1+column,y,1,16);
          deck.fillStyle='rgba(30,24,42,'+((1-fold)*.1)+')';
          deck.fillRect(mast+1+column,y,1,16);
        }
      }
    }
    if(t<dockedAt) crew(t);
    drawCargo(t);
    deck.restore();
  }

  function foreground(t) {
    // Narrow crests briefly catch the light as successive swells pass.
    for (let band=0; band<4; band++) {
      for (let x=0; x<560; x+=3) {
        const phase=x*.045 + t*.86 + band*2;
        const crest=Math.sin(phase)+.55*Math.sin(x*.071-t*.6+band);
        if (crest<.47) continue;
        const y=187+band*7+Math.sin(x*.026+t+band)*1.7;
        pixel(x,y,3,1,crest>1.22?'#527e89':'#304f63');
      }
    }
  }

  const layers = prefix => ['night','day'].map(time => {
    const image = new Image();
    image.src = prefix+'-'+time+'.png';
    return image;
  });
  const landscape=layers('bare');
  const houses=layers('houses');
  const endTime=87;
  const dockedAt=43, loadingAt=56, tripTime=5.2, departure=74;
  const smooth=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u);};

  function chest(surface,x,y,shine) {
    surface.save();
    surface.translate(Math.round(x)+3,Math.round(y)+4);
    surface.scale(.5,.5);
    const dot=(dx,dy,w,h,color)=>{
      surface.fillStyle=color;
      surface.fillRect(dx,dy,w,h);
    };
    // Raised arched lid, dark interior, two brass straps and a central keyhole.
    dot(1,-8,14,2,'#251e28');dot(-1,-6,18,7,'#2d222a');
    dot(1,-6,14,5,'#915737');dot(3,-5,10,3,'#492e2b');
    dot(1,-6,2,5,'#c99755');dot(13,-6,2,5,'#c99755');
    dot(-2,0,20,9,'#211c26');dot(0,2,16,5,'#94552f');
    dot(0,5,16,1,'#633b32');dot(-1,0,18,2,'#d7ab68');
    for(let k=0;k<5;k++){
      const h=k%3;
      dot(1+k*3,-2-h,4,3,'#c88435');dot(1+k*3,-3-h,3,2,k===shine?'#fff3ac':'#f5c853');
    }
    dot(1,1,2,6,'#e4b66d');dot(13,1,2,6,'#e4b66d');
    dot(6,1,4,4,'#f0c471');dot(8,2,1,2,'#624632');
    surface.restore();
  }

  const ruins=[[133,158],[116,153],[99,146],[78,149],[58,144],[31,145],[12,140]];
  const lootSites=[[2,5,0],[4,1,6],[6,3,2]];
  const meeting=site=>(site<3?50:54)+(site%3)*.22;

  function runner(site,t){
    const [x,y]=ruins[site];
    const clock=Math.min(t,meeting(site));
    return [x+10*Math.sin(clock*2+site),y+6+2*Math.cos(clock*2.8+site)];
  }

  function blendPoint(a,b,k){
    const u=smooth(k);
    return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u];
  }

  function cargoLoad(t){
    let weight=0;
    for(let i=0;i<3;i++) for(let trip=0;trip<3;trip++)
      weight+=smooth((t-loadingAt-i*.44-(trip+.81)*tripTime)/.65);
    return weight;
  }

  function drawCargo(t){
    if(t<dockedAt)return;
    deck.fillStyle='#ab8260';deck.fillRect(65,96,24,5);
    deck.fillStyle='#201d29';deck.fillRect(67,96,20,3);
  }

  function lootOrigin(sailor,trip){
    const site=lootSites[sailor][trip], [x,y]=ruins[site];
    // Two ruined houses contain a second coffer behind the first.
    const rear=(site===2 && trip===2)||(site===6 && trip===1);
    return [x-8+(rear?7:0),y-7-(rear?4:0)];
  }

  function wreckage(t){
    for(let site=0;site<ruins.length;site++){
      const [x,y]=ruins[site];
      const collapse=smooth((t-firstShot-site*interval-flight-1)/11);
      if(!collapse) continue;
      ctx.save();
      ctx.globalAlpha=collapse;
      // Broken masonry and the remains of a door frame stay after salvage.
      pixel(x-9,y-5,3,7,'#57444a');pixel(x+7,y-8,3,10,'#483943');
      for(let k=0;k<7;k++)pixel(x-10+k*3,y-(k*7%4),4,3,k%2?'#62545a':'#463d4b');
      for(let k=0;k<11;k++){
        const dx=x-10+(k*7)%21,dy=y-(k*3)%4;
        fine(ctx,dx,dy,1.5,.5,'#99837a');
        fine(ctx,dx+1,dy+.5,.5,1,'#3d3642');
      }
      fine(ctx,x+7.5,y-7,.5,6,'#94796a');
      for(let n=0;n<5;n++){
        fine(ctx,x+7.75+n*.25,y-7+n*.75,.25,1.25,'#b1967f');
        fine(ctx,x-8+n*3.25,y-1+n%2,1.25,.25,'#b5a094');
      }
      ctx.restore();
    }
    // Draw rear coffers first so lifting a front one reveals what was behind it.
    for(let trip=2;trip>=0;trip--)for(let sailor=2;sailor>=0;sailor--){
      const site=lootSites[sailor][trip], [x,y]=lootOrigin(sailor,trip);
      const reveal=smooth((t-firstShot-site*interval-flight-2)/9);
      const pickup=loadingAt+sailor*.44+(trip+.34)*tripTime;
      if(reveal>0 && t<pickup){
        ctx.save();ctx.beginPath();ctx.rect(x+2,y,10,Math.ceil(17*reveal)/2);ctx.clip();
        chest(ctx,x,y,sailor);ctx.restore();
      }
      if(reveal>0){
        // The sailor shifts this charred timber aside before lifting the coffer.
        const shift=smooth((t-pickup+.65)/.6);
        ctx.save();ctx.globalAlpha=reveal;
        ctx.translate(Math.round(x-2-3*shift),Math.round(y+5+2*shift));
        ctx.rotate(-.32+.52*shift);
        pixel(0,0,16,3,'#3c323c');pixel(1,0,13,1,'#927260');ctx.restore();
      }
    }
  }

  function dockhands(t,shipX,shipY){
    if(t<dockedAt)return;
    const hinge=[shipX+14,shipY+88], pier=[179,153], hatch=[shipX+77,shipY+96];
    const deployed=smooth((t-dockedAt)/2)*smooth((departure-t)/1.3);
    // Pivot a fixed-length plank off the deck until its tip meets the jetty.
    const length=Math.hypot(pier[0]-hinge[0],pier[1]-hinge[1]);
    const angle=(1-deployed)*Math.PI*2+deployed*(Math.atan2(pier[1]-hinge[1],pier[0]-hinge[0])+ (pier[1]<hinge[1]?Math.PI*2:0));
    const tip=[hinge[0]+length*Math.cos(angle),hinge[1]+length*Math.sin(angle)];
    ctx.strokeStyle='#bf9870';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(...hinge);ctx.lineTo(...tip);ctx.stroke();ctx.lineWidth=1;
    function cross(a,b,u,outbound){
      const stops=outbound?[a,hinge,pier,b]:[a,pier,hinge,b];
      const part=Math.min(2,Math.floor(Math.max(0,u)*3));
      return blendPoint(stops[part],stops[part+1],u*3-part);
    }
    for(let i=0;i<3;i++){
      const initial=[shipX+45+i*20,shipY+96];
      const clock=t-loadingAt-i*.44;
      let pos=initial,cut=0,carrying=false,lower=0,lift=0;
      if(clock<0){
        const first=meeting(i),second=meeting(i+3);
        const one=runner(i,first),two=runner(i+3,second);
        one[0]+=5;two[0]+=5;
        const start=dockedAt+2+i*.17;
        if(t<first+.55)pos=cross(initial,one,(t-start)/(first-start),true);
        else pos=blendPoint(one,two,(t-first-.55)/(second-first-.55));
        for(const strike of [first,second])if(t>=strike-.22 && t<strike+.45)cut=(t-strike+.22)/.67;
      }else{
        const trip=Math.min(2,Math.floor(clock/tripTime)),u=Math.min(1,clock/tripTime-trip);
        const origin=lootOrigin(i,trip), pick=[origin[0]+6,origin[1]+11];
        if(u<.34){
          if(trip===0){const start=runner(i+3,meeting(i+3));start[0]+=5;pos=blendPoint(start,pick,u/.34);}
          else pos=cross(hatch,pick,u/.34,true);
        }else if(u<.81){
          lift=smooth((u-.34)/.09);
          pos=cross(pick,hatch,(u-.43)/.38,false);carrying=true;
        }else{
          lift=1; lower=smooth((u-.81)*tripTime/.65);carrying=lower<1;
          const clearHatch=trip===2?smooth((clock-2.81*tripTime-.65)/1.1):0;
          pos=[hatch[0]+clearHatch*(i-1)*17,hatch[1]];
        }
      }
      const [x,y]=pos,step=Math.sin(t*14+i)>0?1:-1;
      pixel(x-2,y-2,2,3,'#282739');pixel(x+step,y-2,2,3,'#282739');
      pixel(x-1,y-7,4,5,['#cb866d','#98ada9','#ac875f'][i]);
      pixel(x,y-10,3,3,'#e6b492');pixel(x-1,y-11,5,2,'#443341');
      figureDetails(ctx,x,y,y-10);
      if(cut){ctx.strokeStyle='#ddd8ca';ctx.beginPath();ctx.moveTo(x-2,y-6);ctx.lineTo(x-3-8*Math.sin(cut*Math.PI),y-15+13*cut);ctx.stroke();}
      if(carrying){
        ctx.save();
        if(lower>0){ctx.beginPath();ctx.rect(x-14,y-28,32,29);ctx.clip();}
        chest(ctx,x-6,y-11-lift+lower*17,i);ctx.restore();
      }
    }
  }
  const tower=layers('tower');
  const targets=[[133,140],[116,136],[99,130],[78,132],[58,126],[31,128],[12,122],[82,98],[83,74],[82,112]];
  const firstShot=13.98, interval=1.85, flight=.85;
  const towerHit=firstShot+(targets.length-1)*interval+flight;

  // Choose the choreography once per voyage so random decisions never jitter between frames.
  const revels = ['toss', 'jig', 'clap'].map((signature, sailor) => {
    const cues = [];
    let x = 34+sailor*6;
    let start = 0;
    let move = signature;
    while (start < endTime) {
      const length = 1.25+Math.random()*1.25;
      const destination = 33+sailor*23+Math.round(Math.random()*13);
      cues.push({start,length,move,x,destination});
      start += length;
      x = destination;
      const choices = [signature,'toss','jig','clap','salute','stomp'].filter(choice=>choice!==move);
      move = choices[Math.floor(Math.random()*choices.length)];
    }
    return cues;
  });

  function celebrate(age,i,rect) {
    const cue=revels[i].find(c=>age<c.start+c.length);
    const progress=(age-cue.start)/cue.length;
    const walk=Math.min(1,progress/.42);
    const roaming=cue.x+(cue.destination-cue.x)*walk*walk*(3-2*walk);
    const muster=smooth((age+towerHit-flight+.24-(dockedAt-2))/2);
    const x=Math.round(roaming+(45+i*20-roaming)*muster);
    const action=Math.max(0,(progress-.42)/.58);
    const swing=Math.sin(Math.PI*action);
    const dancing=cue.move==='jig' || cue.move==='stomp';
    const bounce=dancing?Math.abs(Math.sin(action*Math.PI*(cue.move==='jig'?3:2))):0;
    const stride=walk<1?Math.round(Math.sin(walk*Math.PI*4)*2):Math.round(bounce*2);
    const y=96+Math.round((x-35)*.04)-Math.round(bounce*4);
    const lean=cue.move==='salute'?Math.round(swing*2):0;
    const skin='#e6b492';
    const hat=['#982f44','#294659','#bf995b'][i];
    rect(x-2-stride,y-2,2,3,'#322c37'); rect(x+1+stride,y-2-bounce,2,3,'#322c37');
    rect(x-1+lean,y-6,4,5,['#cb866d','#98ada9','#ac875f'][i]);
    rect(x-1+lean,y-9,4,3,skin);
    figureDetails(deck,x+lean,y,y-9);
    const lift=cue.move==='toss'?Math.round(13*4*action*(1-action)):0;
    const hatX=x+lean+Math.round(lift*.24);
    rect(hatX-2,y-10-lift,5,2,hat); rect(hatX-1,y-11-lift,3,1,hat);
    for(const side of [-1,1]){
      const shoulder=x+lean+(side<0?-2:2);
      let handX=shoulder+side*2, handY=y-4;
      if(walk<1) handY+=side*stride;
      else if(cue.move==='clap'){
        handX=shoulder+side*(2-Math.round(Math.abs(Math.sin(action*Math.PI*3))*4));
        handY=y-7;
      } else if(cue.move==='salute' && side===1){ handX=x+3;handY=y-9; }
      else handY-=Math.round((lift?1:bounce||swing)*(side===1?6:3));
      rect((shoulder+handX)/2,(y-6+handY)/2,2,2,skin);
      rect(handX,handY,2,2,skin);
    }
  }

  function crew(t) {
    const cycle=t;
    const cheerAge=t-(towerHit-flight+.24);
    const cheering=cheerAge>=0;
    const beat=((cycle-firstShot)%interval+interval)%interval/interval;
    const recoil=cycle>=firstShot && cycle<towerHit && beat<.12;
    const rect=(x,y,w,h,c)=>{deck.fillStyle=c;deck.fillRect(Math.round(x),Math.round(y),w,h);};
    for(let i=0;i<3;i++) {
      const arrival=cycle-(firstShot-2.4+i*.22);
      if(arrival<=0) continue;
      if(cheering){
        celebrate(cheerAge,i,rect);
        continue;
      }
      const climb=Math.min(1,arrival/.55);
      deck.save();
      deck.beginPath();
      deck.rect(0,0,vessel.width,climb<1?100:144);
      deck.clip();
      deck.translate(0,Math.round((1-climb)*16));
      const travel=(1-Math.cos(beat*2*Math.PI))*.5;
      const x=34+i*6+travel*(18+i*19);
      const step=Math.sin(t*11+i)>0?1:-1;
      const y=96+(recoil?2:0)+Math.round((x-35)*.04);
      rect(x-1,y-9,4,3,'#e6b492');rect(x-2,y-10,5,2,['#982f44','#294659','#bf995b'][i]);
      rect(x-1,y-6,4,4,['#cb866d','#98ada9','#ac875f'][i]);
      rect(x-3,y-5,3,2,'#e6b492');
      rect(x-1-step,y-2,2,3,'#322c37');rect(x+1+step,y-2,2,3,'#322c37');
      figureDetails(deck,x,y,y-9);
      if(i===0) rect(x-10,y-4,10,1,'#d5aa7d');
      if(i===1) rect(x-5,y-6,3,3,'#202433');
      deck.restore();
    }
    rect(20+(recoil?3:0),93,15,3,'#343042');rect(18+(recoil?3:0),92,3,5,'#575260');
    rect(27,96,10,2,'#a07959');rect(29,98,3,2,'#332d39');
  }

  function drawTower(t,day) {
    if (!tower.every(image=>image.complete && image.naturalWidth)) return;
    const age=t-towerHit;
    const cracked=age>=-2*interval;
    const lanternHit=age>=-interval;
    ctx.save();
    for(let j=0;j<2;j++){
      ctx.globalAlpha=j?day:1;
      for(let row=0;row<68;row+=4){
        for(let col=0;col<23;col+=4){
          // The lantern breaks loose on the second hit. On the third,
          // individual blocks lose support from the base upward.
          const seed=(row*13+col*37)%31;
          const clock=lanternHit && row<21 ? age+interval : age;
          const f=Math.max(0,clock-(67-row)*.006-seed*.009);
          const floor=65-row-(seed%4);
          const landing=Math.sqrt(Math.max(0,floor)/55);
          const drop=Math.min(Math.max(0,floor),55*f*f);
          const drift=Math.min(f,landing+.18)*(seed-14)*1.45;
          const shake=cracked && age<0 ? Math.exp(-9*((age+2*interval)%interval))*Math.sin(t*52)*1.4 : 0;
          const w=Math.min(4,23-col);
          ctx.drawImage(tower[j],col,row,w,4,Math.round(71+col+drift+shake),Math.round(57+row+drop),w,4);
        }
      }
    }
    if(cracked && age<0){
      ctx.globalAlpha=1;
      for(let k=0;k<10;k++) pixel(80+Math.floor(k/3)+k%2,94+k,1,2,'#4c424f');
      if(lanternHit) for(let k=0;k<9;k++) pixel(84-k%3,81+k,2,1,'#544754');
    }
    if(age>=0 && age<3){
      for(let i=0;i<24;i++){
        const life=Math.min(1,age/3);
        ctx.globalAlpha=(1-life)*.45;
        pixel(82+(i-12)*life*2,122-Math.sin(life*Math.PI)*(3+i%8),3+5*life,2+i%3,'#b4a19a');
      }
    }
    ctx.restore();
  }

  const watches = [
    [0,    [38,36,74], [161,94,123], [255,170,108], 'FIRST LIGHT'],
    [.10,  [83,122,159], [247,174,152], [255,224,160], 'SUNRISE'],
    [.25,  [45,116,164], [122,195,207], [216,230,199], 'HIGH SUN'],
    [.41,  [68,101,153], [215,157,141], [255,206,125], 'AFTERNOON WATCH'],
    [.50,  [57,48,98], [210,97,105], [255,168,79], 'SUNSET'],
    [.60,  [24,28,66], [96,67,113], [211,126,134], 'BLUE HOUR'],
    [.74,  [10,17,41], [33,46,81], [77,87,114], 'MIDNIGHT WATCH'],
    [.92,  [16,22,53], [55,52,88], [111,84,116], 'BEFORE DAWN'],
    [1,    [38,36,74], [161,94,123], [255,170,108], 'FIRST LIGHT']
  ];
  function blend(a,b,k) {
    return 'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*k)).join(',')+')';
  }
  function sky(t) {
    const phase=t<endTime?Math.min(.87,t/60+.005):(.87+(t-endTime)/60)%1;
    const i=watches.findIndex((row,n)=>n>0 && row[0]>phase)-1;
    const a=watches[i], b=watches[i+1];
    const k=(phase-a[0])/(b[0]-a[0]);
    const altitude=Math.sin(phase*Math.PI*2);
    // Slow the apparent crossing around second contact so totality is readable.
    const transit = (phase - .25) * 60 / 7;
    const offset = 34 * Math.sign(transit) * Math.pow(Math.abs(transit), 1.55);
    const distance = t<endTime?Math.abs(offset):Infinity;
    const coverage = Math.max(0, 1 - distance / 34);
    const darkness = coverage * coverage * (3 - 2 * coverage);
    const day=(1-darkness)*Math.max(0,Math.min(1,.44+altitude*1.75));
    const solar=phase<.5;
    const arc=(phase*2)%1;
    const x=Math.round(119+arc*366);
    const y=Math.round(146-Math.sin(arc*Math.PI)*(solar?110:105));
    const ramp=ctx.createLinearGradient(0,0,0,155);
    [0,.66,1].forEach((stop,n)=>ramp.addColorStop(stop,blend(a[n+1],b[n+1],k)));
    ctx.fillStyle=ramp;ctx.fillRect(0,0,560,212);
    if (darkness > 0) {
      const shadow = ctx.createLinearGradient(0,0,0,154);
      shadow.addColorStop(0,'#101831'); shadow.addColorStop(.68,'#30405b');
      shadow.addColorStop(1,'#ca927e');
      ctx.globalAlpha=darkness; ctx.fillStyle=shadow; ctx.fillRect(0,0,560,212); ctx.globalAlpha=1;
    }
    if(day<1) {
      ctx.globalAlpha=(1-day)*.86;
      for(let n=0;n<138;n++) pixel((n*173+13)%559,(n*67+Math.floor(n*n/7))%115,1,1,'#dedadf');
      ctx.globalAlpha=1;
    }
    // Horizontal chords keep the discs and their halos on the pixel grid.
    const rad=solar?16:12;
    const corona = Math.max(0,1-distance/9);
    if (corona > 0) {
      // Fine pearly streamers flare along the equator of the black sun.
      for (let ray=0;ray<120;ray++) {
        const angle=ray*Math.PI/60;
        const length=4+14*Math.pow(Math.cos(angle),6)+4*Math.sin(ray*13.1);
        for(let n=0;n<length;n++) {
          const bend=angle+.045*Math.sin(angle*3)*n/length;
          ctx.globalAlpha=corona*(1-n/length)*.66;
          pixel(x+(18+n)*Math.cos(bend),y+(18+n)*Math.sin(bend),1,1,'#d6e9eb');
        }
      }
    }
    for(const halo of [12,6,0]) {
      const radius=rad+halo;
      ctx.globalAlpha=halo?(halo===12?.08:.14)*(1-darkness):1;
      for(let row=-radius;row<=radius;row+=.25) {
        const width=Math.floor(4*Math.sqrt(radius*radius-row*row))/4;
        const tone=solar?(row>rad*.62?'#ffd993':row<-rad*.65?'#fff6c9':'#fff0b5'):'#eee2cb';
        if (halo || !coverage) fine(ctx,x-width,y+row,width*2+.25,.25,tone);
        else {
          const chord=Math.sqrt(18*18-row*row);
          const left=Math.max(-width,Math.ceil(4*(offset-chord))/4);
          const right=Math.min(width,Math.floor(4*(offset+chord))/4);
          if(left>right) fine(ctx,x-width,y+row,width*2+.25,.25,tone);
          else {
            fine(ctx,x-width,y+row,left+width,.25,tone);
            fine(ctx,x+left,y+row,right-left+.25,.25,'#161e34');
            fine(ctx,x+right+.25,y+row,width-right,.25,tone);
          }
        }
      }
    }
    if (distance < 4) {
      const flash=Math.max(0,1-Math.abs(distance-2)/1.7);
      const edge=x+(offset<0?16:-16);
      ctx.globalAlpha=flash;
      pixel(edge-4,y,9,1,'#fff8d9');pixel(edge,y-3,1,7,'#fff8d9');
      ctx.globalAlpha=1;
    }
    if(!solar) {
      for(const [dx,dy,r] of [[-4,-3,2.5],[4,4,2],[-1,7,1],[5,-6,1.5],[-8,2,1],[1,-8,.75],[7,1,.75],[-5,5,.5]]){
        for(let row=-r;row<=r;row+=.25){
          const half=Math.floor(4*Math.sqrt(r*r-row*row))/4;
          fine(ctx,x+dx-half,y+dy+row,2*half+.25,.25,row<-r/2?'#c9bdaf':row>r/2?'#f6ead0':'#dcd0be');
        }
      }
    }
    // Drift long banks of cloud across the light; their rims catch low sun.
    for(let n=0;n<13;n++) {
      const cx=Math.floor((n*127+t*(.6+n%3*.32))%690)-100;
      const cy=29+(n*41)%87;
      const w=19+(n*29)%66;
      ctx.globalAlpha=.40;
      pixel(cx,cy,w,2,blend([93,84,120],[227,217,213],day));
      pixel(cx+6,cy-2,w-13,2,blend([79,70,105],[218,215,219],day));
      pixel(cx+11,cy+2,w-9,1,blend([138,111,148],[255,219,171],1-Math.abs(altitude)));
    }
    ctx.globalAlpha=1;
    if(landscape.every(img=>img.complete && img.naturalWidth)) {
      ctx.drawImage(landscape[0],0,0);
      ctx.globalAlpha=day;ctx.drawImage(landscape[1],0,0);ctx.globalAlpha=1;
    }
    const foundations=[[125,158],[107,154],[89,147],[66,149],[45,144],[21,145],[1,140]];
    if(houses.every(image=>image.complete && image.naturalWidth)){
      foundations.forEach(([x,base],i)=>{
        const age=t-firstShot-i*interval-flight;
        const burn=Math.max(0,Math.min(1,(age-1)/11));
        for(let col=0;col<28;col+=2){
          const sag=Math.min(1,burn*(1+.18*Math.sin(col+i)));
          const h=Math.max(2,22-Math.floor(24*sag));
          for(let j=0;j<2;j++){
            ctx.globalAlpha=j?day:1;
            ctx.drawImage(houses[j],i*112+col*4,0,8,88,x+col,base-h+1,2,h);
          }
          if(burn>0 && col<16){
            ctx.globalAlpha=burn;
            pixel(x+3+col,base-1,2,1+(col+i)%3,'#332e38');
          }
        }
      });
      ctx.globalAlpha=1;
    }
    wreckage(t);
    drawTower(t,day);
    return {day,x,solar,darkness};
  }

  function fleeingCrew(t,shipX,shipY) {
    const cycle=t;
    // Feet start at street level below each roof. The keepers descend the bluff.
    for (let site=0;site<8;site++) {
      const tower=site===7;
      const start=tower?towerHit-.5:firstShot+site*interval+flight;
      const [roofX,roofY]=targets[site];
      for(let person=0;person<(site<2?3:2);person++) {
        const age=cycle-start-.18-person*.57;
        const duration=tower?4.5:3.3;
        if(age<0) continue;
        if(site<6 && person===0){
          const [x,y]=runner(site,t);
          const fall=smooth((t-meeting(site))/.55);
          ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.rotate(-Math.PI*.5*fall);
          const step=fall===0?Math.round(Math.sin(t*15)):0;
          pixel(-2-step,-2,2,3,'#28303a');pixel(1+step,-2,2,3,'#28303a');
          pixel(-1,-6,3,5,site%2?'#90a8aa':'#b38a72');pixel(-1,-9,3,3,'#ddb191');
          figureDetails(ctx,-.5,0,-9);
          ctx.restore();
          continue;
        }
        const run=Math.min(age,duration);
        const fall=Math.max(0,Math.min(1,(age-duration)/.65));
        const direction=tower?(person?1:-1):(site%3===0?1:-1);
        const x=Math.round(roofX+direction*(run*(11+person*2))+person*3);
        const gait=Math.sin(run*17+person);
        const ground=tower?123+Math.min(25,age*10):roofY+18+Math.min(5,age*3);
        const feet=Math.round(ground+(gait>.7?-1:0));
        ctx.save();
        ctx.globalAlpha=Math.min(1,age*9);
        ctx.translate(x,feet);ctx.rotate(direction*fall*Math.PI/2);ctx.translate(-x,-feet);
        const stride=gait>0?2:-1;
        pixel(x-stride,feet-2,2,3,'#202333');
        pixel(x+stride,feet-2,2,2,'#423748');
        pixel(x-1,feet-6,3,4,person?'#7397a1':'#ac6f66');
        pixel(x,feet-9,3,3,'#e1b393');
        pixel(x,feet-10,3,1,'#463945');
        pixel(x+direction*2,feet-6-(gait>0?1:0),2,2,'#e1b393');
        figureDetails(ctx,x,feet,feet-9);
        ctx.globalAlpha*=Math.max(0,Math.min(1,duration+2-age));
        const flame=Math.round(2+1.5*Math.sin(age*23+site));
        pixel(x-direction*2,feet-6-flame,2,flame+4,'#f27737');
        pixel(x-direction*3,feet-6,2,3,'#ffcb63');
        const ember=(age*2+person*.3)%1;
        pixel(x-direction*(3+ember*5),feet-9-ember*5,1,1,'#ffad56');
        ctx.restore();
      }
    }
  }

  function cannonScene(t, shipX, shipY, target, shot) {
    const age=t-firstShot-shot*interval;
    if (age<0) return;
    const portX=shipX+19, portY=shipY+95;
    const [houseX,roofY]=target;

    ctx.save();
    if (age<.24) {
      const flare=Math.sin(Math.PI*age/.24);
      pixel(portX-12*flare,portY-2,Math.ceil(13*flare),4,'#ffab51');
      pixel(portX-7*flare,portY-1,Math.ceil(8*flare),2,'#fff3c4');
      pixel(portX-7,shipY+129,10,1,'#eaa575');
    }
    if (age<3) {
      for(let i=0;i<8;i++) {
        const radius=2+age*1.6;
        ctx.globalAlpha=(1-age/3)*.53;
        pixel(portX-5-age*(5+i)+Math.sin(i*2)*3,portY-age*(3+i%3)+Math.cos(i)*3,radius*2,radius,'#c1bac0');
      }
    }
    ctx.globalAlpha=1;
    if(age<flight) {
      const u=age/flight;
      const x=portX+(houseX-portX)*u;
      const y=portY+(roofY-portY)*u-23*4*u*(1-u);
      pixel(x,y,3,3,'#242438');pixel(x,y,2,1,'#f6ba77');
    } else {
      const since=age-flight;
      if(since<.9) {
        for(let i=0;i<18;i++) {
          const angle=i*2.4;
          const speed=10+(i*13)%28;
          const x=houseX+Math.cos(angle)*speed*since;
          const y=roofY-(12+Math.abs(Math.sin(angle))*speed)*since+34*since*since;
          pixel(x,y,2+i%3,2,i%3?'#8a655e':'#ffc076');
        }
        const burst=Math.sin(Math.min(1,since/.48)*Math.PI);
        pixel(houseX-9*burst,roofY-5*burst,18*burst,8*burst,'#ffb04f');
        pixel(houseX-4*burst,roofY-8*burst,8*burst,12*burst,'#fff1be');
      }
      if (shot>=7 && shot<targets.length-1) {
        ctx.restore();
        return;
      }
      const base=shot===targets.length-1? Math.min(122-roofY,since*since*35):0;
      ctx.translate(houseX-133,roofY-140+base+(shot<7?Math.min(12,since):0));
      const fade=Math.max(0,Math.min(1,(16-since)/5));
      ctx.globalAlpha=fade;
      pixel(132,139,7,5,'#433544');
      for(let i=0;i<10;i++) {
        const heat=.5+.5*Math.sin(t*(5+i%3)+i*2.7);
        const h=Math.round(3+heat*(8-Math.abs(i-5)));
        pixel(129+i,146-h,2,h,'#ed743d');pixel(129+i,146-h/2,1,h/2,'#ffd780');
      }
      for(let i=0;i<15;i++) {
        const life=(since*.34+i/15)%1;
        if(life>since*.34) continue;
        ctx.globalAlpha=fade*(1-life)*.53;
        pixel(133+life*life*20+Math.sin(i+life*5)*2,137-life*25,3+life*5,2+life*3,'#6c606b');
      }
    }
    ctx.restore();
  }

  function draw(t) {
    ctx.clearRect(0, 0, 560, 212);
    ctx.imageSmoothingEnabled = false;
    const lightCycle = sky(t);
    if(t<firstShot+flight) harborSmoke(t);
    ctx.globalAlpha=t<towerHit-interval?1-lightCycle.day:0;
    const sweep = (1 + Math.cos(t * .38)) / 2;
    const reach = 15 + 168 * sweep;
    const light = ctx.createLinearGradient(82, 0, 82 + reach, 0);
    light.addColorStop(0, 'rgba(255,219,150,.39)');
    light.addColorStop(1, 'rgba(255,219,150,0)');
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(82,72); ctx.lineTo(82+reach,64); ctx.lineTo(82+reach,95); ctx.fill();
    ctx.globalAlpha=1-lightCycle.day;
    for (let i = 0; i < 42; i++) {
      const shine = Math.sin(t * .9 + i * 17);
      if (shine > .65) pixel((i*113+19)%554,(i*41+9)%73, shine>.98?3:1,1,'#dedbd3');
    }
    ctx.globalAlpha=1;
    for (let i = 0; i < 430; i++) {
      const depth = ((i*37)%59)/59;
      const x = (i*173.4 + Math.sin(t*.68+i)*4 + 560)%560;
      const y = 154 + depth*58;
      const glint = Math.sin(i*8.3+t*1.6);
      if (glint < -.25 || (x<198 && y<171-x*.035)) continue;
      const moon = Math.abs(x-lightCycle.x-Math.sin(depth*14+t)*6)<9+depth*34;
      ctx.globalAlpha=moon?1-lightCycle.darkness*.98:1;
      pixel(x,y,Math.ceil(1+depth*7+glint*2),1,moon ? (lightCycle.solar ? (glint>.8?'#ffdb95':'#d7ae8f') : (glint>.8?'#c0c9db':'#8c9bb1')) : 'rgba(153,179,198,.33)');
    }
    ctx.globalAlpha=1;
    // Approach from beyond the open edge and ease into the offshore swell.
    const entrance=1-smooth(t/10);
    const offshore=213+Math.sin(t*.12)*24+Math.cos(t*1.4)*1.3+460*entrance;
    const moored=smooth((t-37)/(dockedAt-37));
    const x=Math.round(offshore*(1-moored)+184*moored+412*smooth((t-departure)/(endTime-departure)));
    const y = Math.round(53 + 6*moored + 1.2*cargoLoad(t) + Math.sin(t*1.4)*(t>=dockedAt && t<departure?.4:1.5));
    if (t<endTime && ship.complete && ship.naturalWidth) {
      rigShip(t);
      if (lightCycle.darkness>0) {
        deck.globalCompositeOperation='source-atop';
        deck.fillStyle='rgba(17,29,56,'+(lightCycle.darkness*.62)+')';
        deck.fillRect(0,0,vessel.width,vessel.height);
        deck.globalCompositeOperation='source-over';
      }
      for (let j=0;j<28;j+=2) {
        ctx.globalAlpha=.40*(1-j/29);
        ctx.drawImage(vessel,0,(128-j*3)*4,788,12,x-8+Math.round(Math.sin(j*.7+t*2)*4),y+125+j,197,1);
      }
      ctx.globalAlpha=1;
      ctx.drawImage(vessel,x-8,y-5,197,144);
      for(let i=0;i<34;i++) {
        const age=(i/34+t*.18)%1;
        pixel(x+42-age*67,y+124+Math.sin(i*9+t)*2+age*3,2+Math.round(age*4),1,'rgba(182,208,207,'+(.58*(1-age))+')');
      }
    }
    if (ship.complete && ship.naturalWidth) targets.forEach((target,shot)=>cannonScene(t,x,y,target,shot));
    if(t<endTime) dockhands(t,x,y);
    fleeingCrew(t,x,y);
    foreground(t);

    for(let i=0;i<3;i++) {
      const bx= Math.round(560-(t*4+i*13+49)%580);
      const by= Math.round(65+i*3+Math.sin(t*.7+i)*2);
      const wing=Math.sin(t*4+i)>0?-1:1;
      pixel(bx,by,2,1,'#454054');pixel(bx-2,by+wing,2,1,'#454054');pixel(bx+2,by+wing,2,1,'#454054');
    }
  }
  function tick(now) {
    if (previous && now-previous<62) {frame=requestAnimationFrame(tick); return;}
    if (previous) elapsed+=(now-previous)/1000;
    previous=now; draw(elapsed);
    frame=requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame); previous=0;
    document.body.classList.toggle('paused',motion.matches);
    draw(elapsed);
    if (!motion.matches && !document.hidden) frame=requestAnimationFrame(tick);
  }
  motion.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  [...landscape,...houses,...tower].forEach(image=>{image.onload=sync;});
  ensigns.onload=sync;
  ship.onload=sync;
  sync();
})();
