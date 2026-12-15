const DiamondMatchField = (() => {
  function project([x, y]) {
    return [360 + (x - 360) * (.83 + y / 1150), 22 + y * .88];
  }

  function ellipse(ctx, x, y, width, height, color) {
    ctx.beginPath();
    ctx.ellipse(x, y, width, height, 0, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  function line(ctx, points, color, width) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }


  let stadium;
  function context(canvas) {
    const ctx = canvas.getContext('2d', { alpha: false });
    if (canvas.id === 'field') {
      // The central 720 × 500 area remains in view. Extra stands fill tall and wide displays.
      const viewport = document.createElement('div');
      viewport.className = 'park-window';
      canvas.before(viewport);
      viewport.append(canvas);
      const scale = matchMedia('(max-width: 600px)').matches ? .8 : 1.2;
      canvas.width = 1080 * scale;
      canvas.height = 1000 * scale;
      ctx.setTransform(scale, 0, 0, scale, 180 * scale, 250 * scale);
    } else {
      canvas.width = 1440;
      canvas.height = 1000;
      ctx.scale(2, 2);
    }
    return ctx;
  }

  function prepare(bases) {
    stadium ??= createStadium(DiamondMatchField, bases);
  }

  function field(ctx, bases, occupied, camera = {}) {
    prepare(bases);
    const { zoom = 1, x = 360, y = 250 } = camera;
    ctx.translate(360, 250);
    ctx.scale(zoom, zoom);
    ctx.translate(-x, -y);
    ctx.fillStyle = "#0b211e";
    ctx.fillRect(-220,-320,1160,1140);
    ctx.drawImage(stadium, -180, -250, 1080, 1000);
    for (let base = 1; base <= 3; base++) {
      if (!(occupied & (1 << (base - 1)))) continue;
      const [bx, by] = project(bases[base]);
      ctx.save();
      ctx.translate(bx, by);
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(11, 0);
      ctx.lineTo(0, 7);
      ctx.lineTo(-11, 0);
      ctx.closePath();
      ctx.fillStyle = '#ffcc49';
      ctx.strokeStyle = '#fff3bc';
      ctx.lineWidth = 1.5;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function camera(progress, target, amount = .14) {
    const t = progress * progress * (3 - 2 * progress);
    const [x, y] = project(target);
    return { zoom: 1 + amount * t, x: 360 + (x - 360) * t * .26, y: 250 + (y - 250) * t * .23 };
  }

  function stance({ point, pose, phase = 0, direction, toward, bend, plant, front, slide, gloveTarget, projected }) {
    const ground = projected ? point : project(point);
    const [x, y] = ground;
    const scale = .68 + y / 690;
    const [tx, ty] = toward ? (projected ? toward : project(toward)) : [x + (direction || 1), y];
    const distance = Math.hypot(tx - x, ty - y) || 1;
    const dx = (tx - x) / distance;
    const dy = (ty - y) / distance;
    const lead = Math.sign(dx) || 1;
    const running = pose === 'run';
    const sliding = slide ?? Number(pose === 'slide');
    const cycle = phase * Math.PI * 7;
    const stride = running ? Math.sin(cycle) : 0;
    const lift = running ? Math.cos(cycle) : 0;
    const low = bend ?? ({ field: .85, catch: .8, stretch: .26 * phase, pivot: .25 }[pose] ?? 0);
    const hip = -22 + low * 9 + sliding * 16 - Math.abs(stride) * 2;
    const shoulder = hip - 15 + sliding * 7 + low * 5;
    const lean = dx * (low * 12 + (running ? 6 : 0) + (pose === 'follow' ? 8 : 0) - sliding * 12);
    const step = 13 * stride + sliding * 18;
    const footOnGround = base => {
      const [bx, by] = projected ? base : project(base);
      return [(bx - x) / scale, (by - y) / scale];
    };
    const feet = [
      plant ? footOnGround(plant) : [dx * step - 4, dy * step - Math.max(0, lift) * 7],
      front ? footOnGround(front) : [dx * (sliding * 12 - step) + 4, dy * (sliding * 12 - step) - Math.max(0, -lift) * 7]
    ];
    if (plant && !front) {
      const reach = pose === 'stretch' ? 10 + 13 * phase : 9;
      feet[1] = [dx * reach, dy * reach];
    }
    let glove = [lean - lead * 7 - dx * stride * 10, hip - 5 + stride * 7];
    let hand = [lean + lead * 7 + dx * stride * 10, hip - 5 - stride * 7];
    if (pose === 'field') glove = [dx * 14, -16 + low * 14];
    if (pose === 'catch') glove = [lead * 10, shoulder + 7];
    if (pose === 'receive') glove = [lean + dx * 18, shoulder + 4 + dy * 11];
    if (pose === 'pivot') glove = [lean + dx * 6, shoulder + 7];
    if (pose === 'stretch') glove = [dx * (17 + phase * 12), shoulder + dy * 13];
    if (pose === 'tag') glove = [dx * (12 + phase * 11), -11 + dy * 7];
    if (pose === 'throw' || pose === 'follow') {
      const release = pose === 'follow' ? 1 : phase;
      const reach = -13 + release * 36;
      hand = [lean + dx * reach, shoulder - Math.sin(release * Math.PI * .68) * 16 + dy * reach * .35];
      glove = [lean + dx * (9 - release * 12), shoulder + 5];
    }
    if (gloveTarget && low > 0) {
      const [gx, gy] = footOnGround(gloveTarget);
      glove = [glove[0] + (gx - glove[0]) * low, glove[1] + (gy - 2 - glove[1]) * low];
    }
    if (pose === 'swing') {
      hand = [lean + dx * (6 + phase * 26), shoulder + 5];
      glove = [hand[0] - 3, hand[1] + 2];
    }
    return { x, y, scale, dx, lead, hip, shoulder, lean, feet, glove, hand, sliding };
  }

  function player(ctx, point, actor) {
    const { runner, selected, pose } = actor;
    const { x, y, scale, dx, lead, hip, shoulder, lean, feet, glove, hand, sliding } = stance({ ...actor, point });
    if (!actor.uniform) {
      ctx.save();
      ellipse(ctx, x + 11 * scale, y + 5 * scale, 21 * scale, 5 * scale, '#071c2445');
      if (sliding > .3) {
        for (let i = 0; i < 20; i++) {
          const dust = sliding * (i % 4 + 1);
          ellipse(ctx, x - lead * i * 1.6, y + Math.sin(i * 33) * 7, dust, dust, '#ffce9244');
        }
      }
      ctx.restore();
    }
    const jersey = runner ? '#fff2d7' : '#185781';
    const pants = runner ? '#f4ede1' : '#c5d3d5';
    const cap = runner ? '#7f342d' : '#122c41';
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ellipse(ctx, 3, 2, 14 + 7 * sliding, 4, '#10261fb0');
    if (selected) {
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 10, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#9ceafe';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    for (const [i, [footX, footY]] of feet.entries()) {
      const knee = [footX * .53 + dx * (i ? 5 : -3), (hip + footY) * .5 - 2 * sliding];
      line(ctx, [[0, hip], knee, [footX, footY]], '#233637', 8);
      line(ctx, [[0, hip], knee, [footX, footY]], i ? pants : '#9eaeb5', 5);
      line(ctx, [[footX - 2, footY], [footX + lead * 4, footY]], '#253737', 4);
    }
    const arm = (from, to, side) => {
      const elbow = [(from[0] + to[0]) / 2 + lead * side * 3, (from[1] + to[1]) / 2 + 5];
      line(ctx, [from, elbow], jersey, 5);
      line(ctx, [elbow, to], '#bd8a68', 3.4);
    };
    arm([lean - 3 * lead, shoulder], hand, -1);
    line(ctx, [[0, hip], [lean, shoulder]], '#142530', 13);
    line(ctx, [[0, hip], [lean, shoulder]], jersey, 10.5);
    line(ctx, [[-3, hip], [4, hip]], cap, 2);
    line(ctx, [[lean - 2, shoulder + 3], [-1, hip - 3]], runner ? '#a75341' : '#95bbc8', 1.25);
    {
      line(ctx, [[lean - 4, shoulder + 1], [lean, shoulder + 4], [lean + 4, shoulder + 1]], runner ? '#b83f29' : '#f6cb65', 1.6);
      line(ctx, [[-5,hip-1],[5,hip-1]], cap, 2.6);
      line(ctx, [[lean + 4,shoulder+4],[4,hip-3]], '#14253859', 2);
      if (pose === 'throw' || pose === 'follow') {
        line(ctx, [[hand[0]-2, hand[1]+2],hand], '#fff8e7', 2);
      }
    }
    arm([lean + 4 * lead, shoulder + 1], glove, 1);
    if (pose === 'swing') line(ctx, [hand, [hand[0] + dx * 19, hand[1] - 10]], '#e3b986', 3);
    ellipse(ctx, ...glove, runner ? 2.5 : 5, runner ? 2.5 : 3.9, runner ? '#bd8a68' : '#33261c');
    if (!runner) ellipse(ctx, glove[0] + 1, glove[1] - 1, 3.4, 2.7, '#ad7150');
    ellipse(ctx, ...hand, 2.6, 2.6, '#bd8a68');
    ellipse(ctx, lean, shoulder - 8, 5.3, 6, '#bd8a68');
    ellipse(ctx, lean - lead, shoulder - 11, 5.9, 4, cap);
    line(ctx, [[lean + lead, shoulder - 9], [lean + lead * 7, shoulder - 9]], cap, 2);
    {
      ellipse(ctx,lean-2,shoulder-13,2.7,1.15,'#ffffff38');
      ellipse(ctx,lean+lead*3,shoulder-11,1,1,runner?'#fff3e8':'#ffce60');
      if (!runner) {
        ellipse(ctx,...glove,5.8,4.7,'#522d1e');
        ellipse(ctx,glove[0]-1,glove[1]-1,4.3,3.2,'#b77037');
        ellipse(ctx,glove[0]+1,glove[1],2.8,2,'#57311e');
      }
    }
    ctx.restore();
  }

  function playerMarker(ctx, actor, size = 1) {
    const { x, y, scale, shoulder } = stance(actor);
    const labelY = Math.max(19 * size, y + shoulder * scale - 29 * size);
    const labelX = Math.max(36 * size, Math.min(720 - 36 * size, x));
    ctx.save();
    ctx.translate(labelX, labelY);
    ctx.scale(size, size);
    ctx.fillStyle = '#9ceafe';
    ctx.strokeStyle = '#102b25';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-36, -14, 72, 28, 6);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6, 13);
    ctx.lineTo(0, 21);
    ctx.lineTo(6, 13);
    ctx.fill();
    ctx.fillStyle = '#102b25';
    ctx.font = 'bold 19px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('你 ' + actor.id, 0, 0);
    ctx.restore();
  }

  function bodyPoint(actor, name) {
    const layout = stance(actor);
    const [x, y] = layout[name];
    return [layout.x + x * layout.scale, layout.y + y * layout.scale];
  }

  function ballAt(ctx, [x, y], height = 0) {
    ellipse(ctx, x + 2, y + height + 2, 6, 3, '#132923a8');
    ellipse(ctx, x, y, 4.5, 4.5, '#fff9e8');
  }

  return { context, prepare, camera, field, player, playerMarker, ball: (ctx, point, height = 0) => {
    const [x, y] = project(point);
    ballAt(ctx, [x, y - height], height);
  }, ballAt, bodyPoint, project };
})();
