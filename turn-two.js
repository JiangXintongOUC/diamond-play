// Field units correspond to 27.43 metres between adjacent bags.
const TurnTwo = (() => {
  const home = [360,443], first = [501,308], second = [360,173];
  const metres = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]) * 27.43 / Math.hypot(141,135);
  const plays = [
    { name:'正面强滚', point:[286,244], speed:17, runner:7.6, batter:7.1, note:'球正冲你滚来。二垒手已经启动，打者起步偏慢。' },
    { name:'三游间慢滚', point:[250,269], speed:12.4, runner:8.6, batter:7.9, note:'你得向三垒侧迎球。一垒跑者离垒很远，打者也在全力冲刺。' },
    { name:'贴近二垒', point:[345,191], speed:20, runner:8.2, batter:8.1, note:'你横移到二垒旁，二垒手站得偏深。留意他还要多久才能到位。' }
  ];
  function resolve(play, action) {
    const {point,speed,runner,batter} = play;
    const pickup = metres(home,point) / speed;
    const toFirst = 27.43 / batter + .56;
    const toSecond = (27.43 - 3.3) / runner + .23;
    const cover = play.cover ?? [439,215];
    const ready = .22 + metres(cover,second)/6.95;
    const transfers = [], calls = [];
    function throwBall(from,to,start) {
      const end = start + metres(from,to)/31;
      transfers.push({from,to,start,end});
      return end;
    }
    function call(base,time,arrival) {
      const out = time < arrival;
      calls.push({base,time:Math.min(time,arrival),out,margin:arrival-time});
      return out;
    }
    let atSecond;
    if (action === 'first') {
      call(1,throwBall(point,first,pickup+.42),toFirst);
    } else {
      if (action === 'step') atSecond = pickup + .16 + metres(point,second)/6.8;
      else {
        const flight = metres(point,second)/31;
        atSecond = throwBall(point,second,Math.max(pickup+.34, ready-flight));
      }
      const forced = call(2,atSecond,toSecond);
      if (action === 'step' || action === 'double') {
        call(1,throwBall(second,first,atSecond + (action==='step' ? .42 : .39)),toFirst);
      } else if (forced) calls.push({base:1,time:toFirst,out:false});
    }
    if (!calls.some(c=>c.base===2)) calls.push({base:2,time:toSecond,out:false});
    if (!calls.some(c=>c.base===1)) calls.push({base:1,time:toFirst,out:false});
    calls.sort((a,b)=>a.time-b.time);
    const outs = calls.filter(c=>c.out).length;
    const end = Math.max(...calls.map(c=>c.time),...transfers.map(p=>p.end))+.38;
    return {pickup,toFirst,toSecond,cover,ready,atSecond,transfers,calls,outs,end,action};
  }
  plays[2].cover=[456,262];
  return {plays,resolve,home,first,second};
})();
if (typeof module !== 'undefined') module.exports = TurnTwo;
