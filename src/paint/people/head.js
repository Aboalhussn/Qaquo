// The measures of a head, for things that sit on it (goggles, headphones). The head itself: visage.js, its hair: persons.js. Head space: chin at y 0, top of the skull at 0.318, front -Z, metres before the head's own size.
import { D, mix, sm, bell, Loft } from './clay.js';
const TOP = 0.318;
const ROWS = (j, c, w) => [[0, 0.022, 0.096, -0.034], [0.008, 0.042 * j, 0.106, 0], [0.026, 0.064 * j, 0.1095 + c, 0.03], [0.054, 0.0865 * mix(j, 1, 0.3), 0.111 + c * 0.6, 0.058], [0.09, 0.1055 * mix(j, 1, 0.6), 0.113, 0.09], [0.13, 0.1185, 0.115, 0.114], [0.17, 0.1255, 0.1175, 0.127], [0.21, 0.126, 0.1175, 0.131], [0.25, 0.1165, 0.107, 0.124], [0.282, 0.094, 0.083, 0.103], [0.304, 0.06, 0.052, 0.068], [0.315, 0.026, 0.022, 0.03], [TOP, 0.0005, 0.0005, 0.0005]].map(r => [r[0], r[1] * w, r[2], r[3]]);
export class Head {
  constructor(R, { jaw = 1, chin = 0, wide = 1, nose = 1, tall = 1 } = {}) {
    this.R = R; this.k = R.HK; this.tall = tall; this.L = new Loft(ROWS(jaw, chin, wide), { n: 2.12 });
    this.dent = (x, y) => { const ax = Math.abs(x); return -0.0055 * bell(ax - 0.05, 0.03) * bell(y - 0.143, 0.021) + 0.003 * bell(ax - 0.062, 0.022) * bell(y - 0.088, 0.02) + 0.0045 * bell(x, 0.03) * bell(y - 0.046, 0.017) + 0.0035 * bell(x, 0.024) * bell(y - 0.012, 0.014) + 0.003 * bell(ax - 0.035, 0.03) * bell(y - 0.178, 0.011); };
    this.nose = (x, y, wid = 1) => nose * (0.0185 * bell(x, 0.0125 * wid) * bell(y - 0.088, y > 0.088 ? 0.019 : 0.0095) + 0.0075 * bell(x, 0.0095 * wid) * sm(0.17, 0.125, y) * sm(0.075, 0.095, y) + 0.004 * bell(Math.abs(x) - 0.0115, 0.0065) * bell(y - 0.085, 0.008));
  }
  loc(h, y, off = 0, raw) { const p = this.L.pt(h, y, off); if (!raw && Math.cos(h) > 0) p[2] -= this.dent(p[0], y) + this.nose(p[0], y, this.fat || 1); return p; }
  m(p) { return [p[0] * this.k, this.R.CHIN + p[1] * this.k * this.tall, p[2] * this.k + 0.006]; } // head space -> model
  S(deg, y, off = 0) { return this.m(this.L.pt(deg * D, y, off)); } P(x, y, z) { return this.m([x, y, z]); }
  mid() { return this.P(0, 0.16, 0.01); }
}
