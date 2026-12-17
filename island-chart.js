// Draw the engraved margins once at each viewport size.
(() => {
  const canvas = document.querySelector('.island-chart');
  const ctx = canvas.getContext('2d');
  function draw() {
    const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio, 2);
    canvas.width = w*d; canvas.height = h*d;
    ctx.setTransform(d,0,0,d,0,0);
    const dark = document.documentElement.dataset.theme === 'dark';
    const ink = dark ? '#b5c0aa' : '#63583e';
    ctx.strokeStyle = ink; ctx.lineWidth = 0.9;
    const gutter = document.querySelector('.wrap').getBoundingClientRect().left;
    const inked = [];
    function engrave(name, right, level, span, height, offset=0) {
      const [width,depth,path] = chartInk[name];
      const scale = Math.min(gutter*span/width,h*height/depth);
      const x = (right ? w-gutter/2 : gutter/2) + offset*gutter;
      const y = level*h;
      inked.push([x,y,width*scale*.53,depth*scale*.51]);
      ctx.save();
      ctx.translate(x-width*scale/2,y-depth*scale/2);
      ctx.scale(scale,scale);
      ctx.fillStyle=dark?'#d8c8a7':'#59351f';
      ctx.globalAlpha=.86;
      ctx.fill(new Path2D(path),'evenodd');
      ctx.restore();
    }
    engrave('rose',false,.112,.65,.19);
    engrave('fleet',false,.323,.88,.205);
    engrave('whale',false,.503,.49,.115,.09);
    engrave('anchor',false,.53,.19,.09,-.29);
    engrave('frigate',false,.697,.79,.222);
    engrave('serpent',false,.906,.62,.125);
    engrave('siren',true,.113,.62,.19);
    engrave('isles',true,.273,.94,.102);
    engrave('clipper',true,.427,.57,.183,-.12);
    engrave('monster',true,.51,.28,.082,.27);
    engrave('star',true,.644,.61,.19);
    engrave('battle',true,.868,.91,.225);
    ctx.globalAlpha=.55;
    ctx.strokeRect(5,5,w-10,h-10);
    ctx.strokeRect(9,9,w-18,h-18);
    let seed=418;
    function random(){
      seed=(1664525*seed+1013904223)>>>0;
      return seed/4294967296;
    }
    // Broken swells with parallel shadow strokes and occasional whitecaps.
    ctx.strokeStyle=ink;
    for(let y=4;y<h;y+=8){
      for(let x=-18;x<w;x+=22+random()*30){
        if(x>gutter && x<w-gutter-40) continue;
        if(inked.some(([cx,cy,rx,ry])=>Math.hypot((x+15-cx)/rx,(y-cy)/ry)<1)) continue;
        const length=12+random()*28;
        const base=y+random()*4;
        for(let pass=0;pass<2;pass++){
          ctx.beginPath();
          ctx.lineWidth=pass?.45:.75;
          ctx.globalAlpha=pass?.22:.38;
          for(let n=0;n<length-pass*9;n++){
            const u=x+n+pass*4;
            ctx.lineTo(u,base+pass*2+1.2*Math.sin(u*.21+y)+.65*Math.sin(u*.54-y));
          }
          ctx.stroke();
        }
      }
    }
  }
  draw();
  addEventListener('resize',draw);
  new MutationObserver(draw).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
})();
