(() => {
  const field = DiamondMatchField;
  const ctx = field.context(document.getElementById('park'));
  const bases = [[360,443],[501,308],[360,173],[219,308]];
  field.field(ctx, bases, 1);
  const defense = [[155,134],[360,90],[565,134],[300,230],[437,216],[182,279],[524,284],[360,331],[360,470]];
  for (const point of defense) {
    const selected = point === defense[3];
    field.player(ctx, point, { pose: selected ? 'field' : 'ready', toward: bases[0], selected });
  }
  field.player(ctx, [455,270], { runner: true, pose: 'run', toward: bases[2], phase: .24 });
  field.player(ctx, [425,382], { runner: true, pose: 'run', toward: bases[1], phase: .53 });
  field.ball(ctx,[310,255],4);
})();
