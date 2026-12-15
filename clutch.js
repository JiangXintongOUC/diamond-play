(() => {
  const {plays,resolve,home,first,second} = TurnTwo;
  const field = DiamondMatchField;
  const $ = id => document.getElementById(id);
  const canvas = document.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  ctx.scale(2,2);
  const bases = [home,first,second,[219,308]];
  const labels = {
    double:['转传双杀','游击 · 二垒 · 一垒'],
    first:['直传一垒','先抓打者'],
    force:['只封二垒','截住前位跑者'],
    step:['自踩再传','自己踩二垒再传一垒']
  };
  let index=0, play, plan, mode, time, frame, rate=1, previous, audio, sound=false;
  const clamp = n => Math.min(1,Math.max(0,n));
  const mix = (a,b,n) => a.map((x,i)=>x+(b[i]-x)*clamp(n));
  const progress = (t,start,end) => clamp((t-start)/(end-start));
  const park=createStadium(field,bases);
  let zoom=1,centerX=360,centerY=250;
  const resize=new ResizeObserver(()=>{
    const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);
    canvas.width=Math.round(1200*Math.min(1.7,Math.max(.83,aspect)));
    canvas.height=1200;
    if(plan)draw(time);
  });
  resize.observe(canvas);
  function effect(high) {
    if (!sound) return;
    const source = audio.createBufferSource();
    const buffer = audio.createBuffer(1,Math.floor(audio.sampleRate*.105),audio.sampleRate);
    const samples = buffer.getChannelData(0);
    for(let i=0;i<samples.length;i++) samples[i]=(Math.random()-.5)*Math.exp(-i/620);
    source.buffer=buffer;
    const filter=audio.createBiquadFilter();
    filter.frequency.value=high ? 4400 : 860;
    source.connect(filter).connect(audio.destination);
    source.start();
  }
  $('sound').onclick=()=>{
    audio ??= new AudioContext();
    audio.resume();
    sound=!sound;
    $('sound').textContent=sound?'音效开':'音效关';
    effect(true);
  };
  function route(a,b,color) {
    const [x,y]=field.project(a), [u,v]=field.project(b);
    ctx.save();
    ctx.strokeStyle=color;
    ctx.fillStyle=color;
    ctx.lineWidth=3;
    ctx.setLineDash([8,6]);
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
    ctx.translate(u,v);ctx.rotate(Math.atan2(v-y,u-x));
    ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-15,7);ctx.lineTo(-15,-7);ctx.fill();
    ctx.restore();
  }
  function badge(point,text,color,offset=0) {
    const [x,y]=field.project(point);
    ctx.font='bold 19px system-ui';
    const width=ctx.measureText(text).width+20;
    ctx.fillStyle='#081914ed';
    ctx.beginPath();ctx.roundRect(x-width/2,y+offset-16,width,32,7);ctx.fill();
    ctx.fillStyle=color;ctx.textAlign='center';ctx.fillText(text,x,y+offset+6);
  }
  function draw(t) {
    const {pickup,transfers,action,calls}=plan;
    const deciding=mode==='choose';
    const completed=calls.filter(c=>t>=c.time);
    const outs=1+completed.filter(c=>c.out).length;
    const occupied=completed.filter(c=>!c.out).reduce((mask,c)=>mask|(1<<(c.base-1)),0);
    const smooth=n=>n*n*(3-2*n);
    const focus=smooth(progress(t,pickup-.65,pickup));
    const target=transfers.at(-1);
    const follow=smooth(progress(t,target.start-.18,target.end));
    const portrait=canvas.width<canvas.height;
    const initial=Math.min(canvas.width/680,canvas.height/485);
    const tight=Math.min(canvas.width/(portrait?468:550),canvas.height/385);
    zoom=initial+(tight-initial)*focus+follow*.42;
    centerX=360+follow*(target.to===first?60:0);
    centerY=247+follow*4;
    ctx.save();
    ctx.setTransform(zoom,0,0,zoom,canvas.width/2-centerX*zoom,canvas.height/2-centerY*zoom);
    ctx.drawImage(park,-180,-250,1080,1000);
    if(t<=pickup) route(home,play.point,'#edb179');
    const self=action==='step';
    const players=[];
    function move(a,b,start,end) {
      const f=progress(t,start,end);
      const point=mix(a,b,f);
      return {point,toward:b,pose:f>0&&f<1?'run':'ready',phase:(t-start)*1.24};
    }
    for(const [a,b,end] of [
      [[360,331],[450,304],3.2],[[360,470],[324,436],2.5],[[186,285],[215,306],1.6],
      [[147,128],[204,188],3],[[360,87],[322,115],2.7],[[573,128],[579,241],4.6]
    ])players.push(move(a,b,.24,end));
    for(const base of [1,2]){
      const arrival=base===1?plan.toFirst:plan.toSecond;
      const start=base===1?[377,438]:mix(first,second,.12);
      const runner=move(start,bases[base],base===1?.56:.23,arrival);
      const call=completed.find(c=>c.base===base);
      if(call?.out && t>call.time+.38)continue;
      if(base===1 && t<.56){runner.pose='swing';runner.phase=clamp(t/.27);}
      if(base===2){
        runner.slide=progress(t,arrival-.44,arrival-.12)*(1-progress(t,arrival+.18,arrival+.65));
        if(runner.slide>0){
          runner.pose='slide';
          runner.point=mix(runner.point,start,runner.slide*.082);
        }
      }else if(t>arrival)runner.point=mix(first,[534,274],(t-arrival)/.6);
      if(deciding)route(runner.point,bases[base],'#ff8675');
      runner.opacity=call?.out?1-progress(t,call.time+.13,call.time+.38):1;
      players.push({...runner,runner:true});
      if(base===2 && runner.slide>.35){
        const [x,y]=field.project(runner.point);
        ctx.fillStyle='#ffce9244';
        for(let i=0;i<22;i++){
          ctx.beginPath();
          ctx.arc(x+i*1.3,y+Math.sin(i*33)*9,runner.slide*(i%5+1),0,Math.PI*2);
          ctx.fill();
        }
      }
    }
    const one=move([540,284],first,.19,1.55);
    const two=move(plan.cover,second,.22,plan.ready);
    const ss=move([293,217],play.point,.12,pickup);
    ss.selected=true;
    if(t>=pickup-.22 && t<=pickup+.16){
      ss.pose='field';ss.toward=home;
      ss.bend=progress(t,pickup-.22,pickup)*(1-progress(t,pickup,pickup+.16));
      ss.gloveTarget=play.point;
    }
    if(self && t>pickup+.16)Object.assign(ss,move(play.point,second,pickup+.16,plan.atSecond));
    if(self && t>pickup)Object.assign(two,move(two.point,[418,163],pickup,pickup+.55));
    function catchPose(from,base,f){
      const stretch=base===first;
      return {
        point:stretch?mix(first,[490,292],f):base,
        toward:from,pose:stretch?'stretch':'receive',plant:base,phase:f
      };
    }
    const firstThrow=transfers.find(p=>p.to===first);
    if(t>=1.55 && firstThrow){
      Object.assign(one,catchPose(firstThrow.from,first,progress(t,firstThrow.end-.29,firstThrow.end)));
    }
    if(t>=plan.ready && !self)Object.assign(two,catchPose(play.point,second,1));
    let ball=field.project(mix(home,play.point,t/pickup));
    let height=(1-progress(t,0,pickup))*18*Math.abs(Math.sin(t/pickup*Math.PI*4));
    ball[1]-=height;
    if(t>=pickup){
      ball=field.bodyPoint(ss,'glove');
      height=8;
      if(self)ball=mix(field.project(play.point),ball,(t-pickup)/.2);
    }
    for(const [i,p] of transfers.entries()){
      const sender=i===0||self?ss:two;
      const receiver=p.to===first?one:two;
      const windup=Math.max(i===0&&!self?pickup:plan.atSecond,p.start-.29);
      const release={point:p.from,toward:p.to,pose:'throw',phase:1};
      const target=catchPose(p.from,p.to,1);
      if(t>=windup && t<=p.start+.23){
        const phase=progress(t,windup,p.start);
        const shift=Math.sin(Math.PI*progress(t,p.start,p.start+.23));
        Object.assign(sender,release,{phase,pose:t>p.start?'follow':'throw',plant:p.from,
          point:mix(p.from,p.to,shift*.035),
          bend:.24*(1-phase),gloveTarget:null});
        if(t<=p.start){
          const caught=self?{point:second,pose:'ready',toward:second}:i===0?{point:p.from,pose:'field',bend:1,gloveTarget:p.from}:catchPose(play.point,second,1);
          ball=mix(field.bodyPoint(caught,'glove'),field.bodyPoint(sender,'hand'),clamp(phase*2.4));
          height=10+phase*26;
        }
      }
      if(t<=p.start)break;
      const f=progress(t,p.start,p.end);
      const origin=field.bodyPoint(release,'hand');
      const dest=field.bodyPoint(target,'glove');
      ball=mix(origin,dest,f);
      const arc=Math.sin(f*Math.PI)*17;
      ball[1]-=arc;
      height=34+arc;
      if(f<1){
        const tail=mix(origin,dest,Math.max(0,f-.14));
        ctx.strokeStyle='#fff9d693';ctx.lineWidth=3;
        ctx.beginPath();ctx.moveTo(tail[0],tail[1]-arc);ctx.lineTo(...ball);ctx.stroke();
      }
    }
    if(deciding){
      if(self)route(play.point,second,'#72e2ff');
      for(const p of transfers)route(p.from,p.to,'#fff587');
    }
    players.push(one,two,ss);
    for(const player of players.sort((a,b)=>a.point[1]-b.point[1])){
      ctx.save();
      ctx.globalAlpha=player.opacity??1;
      const [x,y]=field.project(player.point);
      ctx.fillStyle='#071c2445';
      ctx.beginPath();ctx.ellipse(x+11,y+5,21,5,.44,0,Math.PI*2);ctx.fill();
      field.player(ctx,player.point,{...player,uniform:true});
      ctx.restore();
    }
    if(t<=pickup || !self)badge(ss.point,'你 · SS','#91eaff',index===2?-86:-84);
    ctx.save();ctx.shadowColor='#fff7c8';ctx.shadowBlur=7;
    field.ballAt(ctx,ball,height);ctx.restore();
    if(deciding){
      if(index!==2)badge([398,165],'二垒','#eeffb0',-52);
      badge(first,'一垒','#eeffb0',37);
    }
    for(const c of completed){
      const fade=progress(t,c.time,c.time+.36);
      const color=c.out?'#ff9682':'#c6fc63';
      ctx.save();
      ctx.globalAlpha=1-fade;
      ctx.strokeStyle=color;
      ctx.lineWidth=4;
      ctx.beginPath();
      ctx.arc(...field.project(bases[c.base]),16+fade*39,0,2*Math.PI);
      ctx.stroke();
      ctx.restore();
      badge(bases[c.base],c.out?'OUT':'SAFE',color,35);
    }
    ctx.restore();
    $('outs').textContent=outs+' 出局';
    $('bases').textContent=outs===3?'比赛结束':!completed.length?'一垒有人':
      completed.length===1?'跑垒中':['垒上无人','一垒有人','二垒有人','一二垒有人'][occupied];
    $('seek').value=t;
  }
  function choose(action) {
    plan=resolve(play,action);
    for(const b of $('choices').children)b.setAttribute('aria-pressed',b.value===action);
    $('seek').max=plan.pickup;
    draw(time);
  }
  function decision(){
    mode='choose';time=plan.pickup;
    $('phase').textContent='接球暂停 · '+time.toFixed(2)+' 秒';
    $('go').disabled=false;
    choose(plan.action);
  }
  function animate(from,to,done) {
    cancelAnimationFrame(frame);
    let last=performance.now();
    time=from;
    function tick(now){
      const before=time;
      time=Math.min(to,time+Math.min(.08,(now-last)/1000)*rate);
      last=now;
      if([plan.pickup,...plan.transfers.map(p=>p.end)].some(x=>before<x&&time>=x))effect(false);
      draw(time);
      if(time<to)frame=requestAnimationFrame(tick);
      else done();
    }
    frame=requestAnimationFrame(tick);
  }
  function start(retry=false){
    cancelAnimationFrame(frame);
    play=plays[index];
    const actions=['double','first',index===2?'step':'force'];
    $('level').textContent='第 '+(index+1)+' / 3 球';
    $('title').textContent=play.name;
    $('story').textContent=play.note;
    $('report').replaceChildren();
    $('retry').hidden=true;
    $('go').disabled=true;
    $('go').textContent='执行战术';
    $('choices').replaceChildren();
    for(const key of actions){
      const b=document.createElement('button');
      b.value=key;
      b.textContent=labels[key][0];
      const hint=document.createElement('small');
      hint.textContent=labels[key][1];b.append(hint);
      b.onclick=()=>{if(mode==='choose'||mode==='intro')choose(key)};
      $('choices').append(b);
    }
    mode='intro';time=0;
    choose(retry?previous.action:actions[0]);
    if(retry){decision();return;}
    $('phase').textContent='击球 · 观察跑者';
    effect(true);
    animate(0,plan.pickup,decision);
  }
  function result(){
    mode='result';
    draw(plan.end);
    $('phase').textContent=plan.outs===2?'双杀 · 山城获胜':'本球结束';
    $('title').textContent=['两人安全上垒','拿到一个出局','双杀！守住胜利'][plan.outs];
    $('story').textContent=plan.outs===2?'最后两个出局，山城 3 比 2 险胜。':
      plan.outs===1?'九局上半还剩一个出局。试试其他路线，比较时间差。':'两名跑者都快了一步。试试缩短传球路线。';
    $('report').replaceChildren();
    for(const c of plan.calls){
      const row=document.createElement('div');
      const where=c.base===1?'一垒':'二垒';
      row.textContent=where+' · '+(c.out?'OUT':'SAFE')+'　'+(c.margin==null?'未传此垒':(c.out?'球快 ':'人快 ')+Math.abs(c.margin).toFixed(2)+' 秒');
      $('report').append(row);
    }
    const summary=document.createElement('strong');
    summary.textContent=labels[plan.action][0]+' · '+plan.outs+' 出局';
    if(previous)summary.textContent+='　上次 '+labels[previous.action][0]+' · '+previous.outs+' 出局';
    $('report').append(summary);
    $('go').textContent=index===2?'重新挑战':'下一球';
    $('go').disabled=false;
    $('retry').hidden=false;
  }
  function run(from){
    mode='run';
    $('title').textContent=labels[plan.action][0];
    $('story').textContent=labels[plan.action][1];
    $('report').replaceChildren();
    $('retry').hidden=true;
    $('phase').textContent='传接球中';
    $('go').disabled=true;
    $('choices').replaceChildren();
    $('seek').max=plan.end;
    animate(from,plan.end,result);
  }
  $('go').onclick=()=>{
    if(mode==='result'){index=(index+1)%plays.length;previous=null;start();}
    else if(mode==='choose')run(plan.pickup);
  };
  $('retry').onclick=()=>{previous=plan;start(true)};
  $('rate').onclick=()=>{
    rate=rate===1?.5:rate===.5?2:1;
    $('rate').textContent=rate+'×';
  };
  $('replay').onclick=()=>{
    if(mode==='result'||mode==='run')run(0);
    else start();
  };
  $('seek').oninput=()=>{
    cancelAnimationFrame(frame);
    time=Number($('seek').value);
    draw(time);
    $('phase').textContent='回看 · '+time.toFixed(2)+' 秒';
  };
  $('seek').onchange=()=>{
    if(mode==='run'||mode==='result')run(time);
    else animate(time,plan.pickup,decision);
  };
  canvas.onclick=e=>{
    if(mode!=='choose')return;
    const r=canvas.getBoundingClientRect();
    const scale=Math.max(r.width/canvas.width,r.height/canvas.height)*zoom;
    const x=(e.clientX-r.left-r.width/2)/scale+centerX;
    const y=(e.clientY-r.top-r.height/2)/scale+centerY;
    for(const base of [first,second]){
      const [u,v]=field.project(base);
      if(Math.hypot(x-u,y-v)<80)choose(base===first?'first':'double');
    }
  };
  start();
})();
