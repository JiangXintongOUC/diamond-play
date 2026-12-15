// Paint the park once at twice the field resolution, including space for portrait cameras.
function createStadium(field, bases) {
  const park = document.createElement('canvas');
  park.width = 2160;
  park.height = 2000;
  const c = park.getContext('2d', { alpha: false, willReadFrequently: true });
  c.setTransform(2,0,0,2,360,500);
  const [home,first,second,third] = bases.map(field.project);
  let seed = 284;
  function random() {
    seed = Math.imul(seed,1664525)+1013904223 >>> 0;
    return seed / 4294967296;
  }
  function band(y, height, top, bottom) {
    const g = c.createLinearGradient(0,y,0,y+height);
    g.addColorStop(0,top);
    g.addColorStop(1,bottom);
    c.fillStyle=g;
    c.fillRect(-180,y,1080,height);
  }
  function oval(x,y,w,h,fill) {
    c.fillStyle=fill;
    c.beginPath();
    c.ellipse(x,y,w,h,0,0,Math.PI*2);
    c.fill();
  }
  function path(points,fill,stroke,width=1) {
    c.beginPath();
    for (const p of points) c.lineTo(...p);
    if(fill){c.closePath();c.fillStyle=fill;c.fill();}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
  }
  band(-250,1000,'#273e41','#071a21');
  const wall = x => 32 + (x-360)**2*.00068;
  // Tiers follow the curve of the outfield wall.
  const fans=['#b7d4cf','#dd994f','#eff0e8','#1a394d','#c75333','#60909e','#253c45'];
  for(let row=51;row>=0;row--) {
    for(let x=-179;x<900;x+=4) {
      const y=wall(x)-row*5;
      if(row%11===0 || Math.abs(x-360)%108<9){
        c.fillStyle=row%11===0?'#0c222b':'#5a6562';
        c.fillRect(x,y-1,4.5,7);
        continue;
      }
      c.fillStyle=fans[Math.floor(random()*fans.length)];
      c.fillRect(x,y+random()*2,3,4);
      c.fillStyle='#ebbe8c';
      c.fillRect(x+.6,y-1,1.8,2);
    }
  }
  for(let x=-180;x<900;x++) {
    const y=wall(x);
    c.fillStyle='#122c34';c.fillRect(x,y-6,1,24);
    c.fillStyle='#e9b75d';c.fillRect(x,y-7,1,2);
    c.fillStyle='#8e5037';c.fillRect(x,y+18,1,12);
    if(x%22===0){c.fillStyle='#335452';c.fillRect(x,y-4,1,21);}
  }
  c.textAlign='center';c.font='bold 11px Arial';
  for(const x of [117,230,360,490,603]){
    c.save();c.translate(x,wall(x)+10);c.rotate(Math.atan((x-360)*.00136));
    c.fillStyle='#f2d99c';c.fillText(x===360?'400':x===230||x===490?'DIAMOND':'350',0,0);c.restore();
  }
  c.save();
  c.beginPath();c.moveTo(-180,wall(-180)+30);
  c.quadraticCurveTo(360,62-540**2*.00068,900,wall(900)+30);
  c.lineTo(900,750);c.lineTo(-180,750);c.closePath();c.clip();
  band(0,655,'#216545','#519043');
  for(let i=-16;i<16;i+=2){
    const x=360+i*48;
    path([[x,0],[x+48,0],[360+(i+1)*91,750],[360+i*91,750]],'#cfe9811f');
  }
  for(let y=48;y<730;y+=46) c.fillRect(-180,y,1080,22);
  // Infield dirt, baselines, cutouts and the raised mound.
  const clay=c.createLinearGradient(190,120,460,430);
  clay.addColorStop(0,'#a25a3c');clay.addColorStop(.47,'#d88d58');clay.addColorStop(1,'#b96c43');
  c.beginPath();c.moveTo(175,281);
  c.bezierCurveTo(218,63,502,63,545,281);
  c.lineTo(360,433);c.closePath();c.fillStyle=clay;c.fill();
  c.strokeStyle='#613c29a6';c.lineWidth=2;c.stroke();
  path([[360,390],[483,294],[360,197],[237,294]],'#387942','#774e32',2);
  oval(360,313,39,19,'#673c2b');
  oval(360,311,39,19,clay);
  oval(360,313,23,11,'#82442265');
  oval(...home,51,30,clay);
  for(const [x,y] of [first,second,third]){
    oval(x,y,25,16,clay);
    oval(x,y,16,10,'#82483144');
  }
  // Reuse a small, seamless grain tile across the grass and clay.
  const grain = document.createElement('canvas');
  grain.width = grain.height = 128;
  const brush = grain.getContext('2d');
  for (let i = 0; i < 3200; i++) {
    brush.fillStyle = random() > .5 ? '#fff3bc27' : '#101a1d26';
    brush.fillRect(random()*128, random()*128, random()*1.8+.4, random()+.35);
  }
  c.fillStyle = c.createPattern(grain, 'repeat');
  c.fillRect(-150,0,1020,700);
  c.fillStyle='#fff4d8';c.fillRect(350,307,20,3);
  for(const side of [-1,1]){
    const base=side===1?first:third;
    const x=360+side*390;
    const y=home[1]+(base[1]-home[1])*390/Math.abs(base[0]-360);
    path([home,[x,y]],null,'#fff8df',2);
    c.strokeStyle='#fffbdfce';c.lineWidth=1.6;
    c.strokeRect(349+side*27,home[1]-13,22,26);
    oval(360+side*192,415,27,15,'#234e3d');
    c.stroke();
  }
  for(const [x,y] of [first,second,third]){
    for(const offset of [3,0])path([[x,y-6+offset],[x+10,y+offset],[x,y+6+offset],[x-10,y+offset]],offset?'#764532':'#fff9e5');
  }
  path([[352,408],[368,408],[368,415],[360,421],[352,415]],'#fff9df');
  c.restore();
  // Behind home plate.
  for(let i=0;i<15;i++){
    const y=530+i*15;
    path([[-180,y-156],[230,y],[490,y],[900,y-156]],null,i===0?'#e2b261':i===1?'#18353a':'#0a2428',16);
    if(i<2)continue;
    for(let x=-178;x<900;x+=7){
      c.fillStyle=fans[Math.floor(random()*fans.length)];
      c.fillRect(x,y-Math.max(0,Math.abs(x-360)-130)*.38,5,6);
    }
  }
  const sun=c.createRadialGradient(136,10,0,136,10,690);
  sun.addColorStop(0,'#ffe59936');sun.addColorStop(.56,'#ffffff00');sun.addColorStop(1,'#03182780');
  c.fillStyle=sun;c.fillRect(-180,-250,1080,1000);
  return park;
}
