/**
 * Rath wheel: a chariot wheel lying on its axle block, rim, hub and eight
 * tapered spokes. The pointer's bearing from the hub turns the wheel, on one
 * spring; the spoke nearest the pointer takes the bright stroke. At rest it
 * stands a sixteenth of a turn off square with one spoke bright.
 */
import HL from './kernel.js';

const { Cam, circ, facing, fit, hull, mk, open, poly, prism, proj, put, ringAt, run, solid, spring, stepS, unproj, pointer, register, disposer } = HL;

const SPOKES = 8, OUT = 76, IN = 63, HUB = 15, TURN = Math.PI * 2, REST = 0.2;
const scale = (ring, r) => ring.map((q) => ({ ...q, u: q.nu * r, v: q.nv * r }));

export function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.62, 1.62);
  fit(C, [[-OUT, 0, 0], [OUT, 0, 0], [0, -OUT, 0], [0, OUT, 0], [0, 0, 26]], 200, 166);
  const P = proj(C), front = facing(C), unit = circ(1, 96);
  const g = mk("g", {}, svg);
  let amount = value, picked = 0;

  // The rim: an outer wall, then the opening it leaves, then the far inner wall.
  const rim = solid(g);
  put(rim, prism(P, front, scale(unit, OUT), scale(unit, OUT - 2.2), 0, 11));
  mk("path", { d: poly(ringAt(P, scale(unit, IN), 11)) }, g);
  const back = (q) => !front(q);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(scale(unit, IN), back), 2)) }, g);
  // Studs on the rim, one between each pair of spokes, turning with the wheel.
  const studs = Array.from({ length: SPOKES }, () => mk("path", { class: "nf" }, g));

  const spokes = Array.from({ length: SPOKES }, () => {
    const layer = mk("g", {}, g);
    return { layer, el: solid(layer) };
  });
  const hub = solid(g);
  put(hub, prism(P, front, scale(unit, HUB), scale(unit, HUB - 1.8), 2, 18));
  const cap = solid(g);
  put(cap, prism(P, front, scale(unit, 7), scale(unit, 5.4), 18, 26));

  const angle = spring(REST, { eps: 0.0008 });
  let drawn = NaN, bright = -1;

  function draw() {
    if (angle.x !== drawn) {
      drawn = angle.x;
      spokes.forEach((s, i) => {
        const a = angle.x + (i / SPOKES) * TURN, c = Math.cos(a), n = Math.sin(a);
        const at = (along, side) => ({ u: c * along - n * side, v: n * along + c * side });
        const foot = [at(HUB - 2, 4.4), at(IN - 1, 2.8), at(IN - 1, -2.8), at(HUB - 2, -4.4)];
        put(s.el, {
          sil: poly(hull(ringAt(P, foot, 3).concat(ringAt(P, foot, 9)))),
          crease: open(ringAt(P, [at(HUB + 3, 0), at(IN - 4, 0)], 9)),
        });
        const b = a + TURN / SPOKES / 2, r = (OUT + IN) / 2;
        studs[i].setAttribute("d", poly(circ(1.7, 12).map((q) => P(Math.cos(b) * r + q.u, Math.sin(b) * r + q.v, 11))));
      });
    }
    if (picked !== bright) {
      bright = picked;
      spokes.forEach((s, i) => s.el.sil.classList.toggle("hi", i === bright));
    }
  }

  const B = register(stage, (dt) => {
    const moving = stepS(angle, dt);
    draw();
    return moving;
  });
  bag.add(B.unregister);

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 9);
      const bearing = Math.atan2(y, x);
      // The chosen spoke is read from the target pose, never the pose on screen.
      const step = TURN / SPOKES;
      const near = Math.round((bearing - REST) / step);
      picked = ((near % SPOKES) + SPOKES) % SPOKES;
      const lean = bearing - REST - near * step;
      angle.t = REST + lean * amount;
      read.textContent = `spoke ${picked + 1}`;
      B.wake();
    },
    leave: () => { angle.t = REST; picked = 0; read.textContent = "rest"; B.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amount = v; }, destroy: bag.dispose };
}
