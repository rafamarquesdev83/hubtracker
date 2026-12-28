/* Modelos 3D das rodas aro 16 (furação 5x139,7), usados pelo simulador3d.js.
   Unidade: milímetro. O eixo da roda é o Z; a face externa aponta para +Z.
   Para criar outro modelo, acrescente uma entrada em MODELOS. */
window.RODAS3D = (() => {
  "use strict";
  const TAU = Math.PI * 2, R = 203.2; // raio do assento do pneu
  const mistura = (a, b, t) => a + (b - a) * t;
  const suave = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // Janela arredondada entre raios: apexo voltado para o cubo
  const janela = (r0, r1, w0, w1, canto) => {
    const rc = mistura(r0, r1, 0.55), p = (v) => Math.sign(v) * Math.pow(Math.abs(v), canto);
    return { rc, em: (f) => {
      const v = p(Math.sin(f)), r = v > 0 ? rc + v * (r1 - rc) : rc + v * (rc - r0);
      return [r, p(Math.cos(f)) * mistura(w0, w1, (r - r0) / (r1 - r0))];
    } };
  };
  // Janela triangular: ponta arredondada no cubo e cantos vivos na borda. Contorno = envoltória de três círculos e do arco externo
  const triangulo = (r0, r1, ang, rPonta, rCanto, r0s, r1s, meio) => {
    const pts = [], circ = (x, y, a) => { for (let i = 0; i < 48; i++) pts.push([x + a * Math.cos((i / 48) * TAU), y + a * Math.sin((i / 48) * TAU)]); };
    circ(0, r0 + rPonta, rPonta);
    const rk = r1 - rCanto, ak = ang - rCanto / rk;
    for (const l of [-1, 1]) circ(l * rk * Math.sin(ak), rk * Math.cos(ak), rCanto);
    for (let i = -20; i <= 20; i++) pts.push([r1 * Math.sin((ak * i) / 20), r1 * Math.cos((ak * i) / 20)]);
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const gira = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lado = (l) => { const h = []; for (const q of l) { while (h.length > 1 && gira(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
    const cont = lado(pts).concat(lado([...pts].reverse())), rc = r0 + (r1 - r0) * 0.62;
    return { rc, em: (f) => {
      const c = Math.cos(f), n = Math.sin(f), g = Math.max(Math.abs(c), Math.abs(n));
      const rb = rc + (n / g) * (n > 0 ? r1s - rc : rc - r0s), ab = (c / g) * meio, dx = rb * Math.sin(ab), dy = rb * Math.cos(ab) - rc;
      let k = 1;
      for (let i = 0; i < cont.length; i++) {
        const [ax, ay] = cont[i], [bx, by] = cont[(i + 1) % cont.length], ex = bx - ax, ey = by - ay, det = dx * ey - dy * ex;
        if (Math.abs(det) < 1e-9) continue;
        const t = (ax * ey - (ay - rc) * ex) / det, u = (ax * dy - (ay - rc) * dx) / det;
        if (t > 0 && u >= -1e-6 && u <= 1 + 1e-6) k = Math.min(k, t);
      }
      const x = dx * k, y = rc + dy * k;
      return [Math.hypot(x, y), Math.atan2(x, y)];
    } };
  };
  const furo = (rc, a) => ({ rc, em: (f) => [rc + a * Math.sin(f), (a * Math.cos(f)) / rc] });

  const MODELOS = {
    original: {
      nome: "Original 5 raios", cor: "liga", raios: 5, giro: 0, r0: 48, r1: 191, aba: 6, bojo: 6, fundo: 60, afina: 0.86, pontos: 192,
      janela: triangulo(88, 187, 0.45, 18, 4, 48, 191, TAU / 10), rebaixo: true,
      // face quase reta, com leve queda para o centro
      z: (r) => 54 + 15 * suave(60, 191, r) - 3 * suave(78, 50, r)
    },
    aco: {
      nome: "Aço preta", cor: "preta", raios: 10, giro: 0, r0: 92, r1: 178, aba: 5, fundo: 9, janela: furo(141, 21),
      z: (r) => 22 + 26 * suave(92, 118, r) - 16 * suave(150, 178, r)
    },
    offroad: {
      nome: "Off-road grafite", cor: "grafite", borda: "liga", raios: 8, giro: TAU / 16, r0: 52, r1: 176, aba: 6, fundo: 36, janela: janela(92, 168, 0.17, 0.27, 0.5),
      z: (r) => 44 + 24 * suave(80, 172, r)
    }
  };

  function criar(T) {
    const torno = (pts, seg = 128) => {
      const g = new T.LatheGeometry(pts.map(([r, z]) => new T.Vector2(r, z)), seg);
      g.rotateX(Math.PI / 2); g.computeVertexNormals(); return g;
    };
    const curva = (pts, n = 40) => new T.SplineCurve(pts.map((p) => new T.Vector2(p[0], p[1]))).getSpacedPoints(n).map((p) => [p.x, p.y]);

    // Face com janelas: cada setor é uma malha que vai da borda da janela até os limites do setor
    function face(m) {
      const F = m.pontos || 64, LIN = 16, pos = [], idx = [], meio = Math.PI / m.raios, { rc, em } = m.janela;
      for (let k = 0; k < m.raios; k++) {
        const base = pos.length / 3, centro = Math.PI / 2 + (k * TAU) / m.raios + m.giro;
        for (let i = 0; i <= F; i++) {
          const f = (i / F) * TAU, c = Math.cos(f), s = Math.sin(f), q = em(f), g = Math.max(Math.abs(c), Math.abs(s));
          const b = [rc + (s / g) * (s > 0 ? m.r1 - rc : rc - m.r0), (c / g) * meio];
          for (let j = -1; j <= LIN; j++) {
            const t = j < 0 ? 0 : Math.pow(j / LIN, 1.7), k = j < 0 ? m.afina || 1 : 1;
            const r = mistura(rc, mistura(q[0], b[0], t), k), a = mistura(q[1], b[1], t) * k;
            const d = j < 0 ? 0 : Math.hypot(r - q[0], (a - q[1]) * r), e = Math.max(0, m.aba - d);
            const z = m.z(r) - (m.aba - Math.sqrt(m.aba * m.aba - e * e)) + (m.bojo || 0) * suave(0, 30, d) * suave(62, 92, r) * (0.45 + 0.55 * suave(191, 172, r)) - (j < 0 ? m.fundo : 0);
            pos.push(r * Math.cos(centro + a), r * Math.sin(centro + a), z);
          }
        }
        const L = LIN + 2;
        for (let i = 0; i < F; i++) for (let j = 0; j < L - 1; j++) { const p = base + i * L + j; idx.push(p, p + L, p + 1, p + 1, p + L, p + L + 1); }
      }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      // costura as emendas: vértices no mesmo lugar dividem a mesma normal
      const n = g.attributes.normal, soma = new Map(), ch = (i) => [0, 1, 2].map((e) => Math.round(pos[i * 3 + e] * 20)).join();
      for (let i = 0; i < n.count; i++) { const h = ch(i), v = soma.get(h) || [0, 0, 0]; v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i); soma.set(h, v); }
      for (let i = 0; i < n.count; i++) { const v = soma.get(ch(i)), d = Math.hypot(...v) || 1; n.setXYZ(i, v[0] / d, v[1] / d, v[2] / d); }
      return g;
    }

    const porca = new T.CylinderGeometry(9, 10.5, 20, 6); porca.rotateX(Math.PI / 2);
    const porcaLisa = new T.CylinderGeometry(7, 7.6, 12, 6); porcaLisa.rotateX(Math.PI / 2);
    const anel = torno(curva([[11, -1], [12, 1.6], [14, 2], [16.5, -0.6]], 16), 40), poco = torno([[0, 0.5], [11.6, 0.5]], 40);
    const tambor = torno(curva([[R + 8, -95], [R - 2, -88], [R - 12, -60], [R - 26, 0], [R - 25, 30], [R - 24, 46]], 24));
    const tampa = torno([[0, -70], [R - 14, -70]], 72); // fecha o interior por trás
    const freio = torno([[0, 0], [70, 2], [72, 10], [140, 10], [142, 6], [142, -12], [60, -14]], 72);
    const saida = {};
    for (const [chave, m] of Object.entries(MODELOS)) {
      const zb = m.z(m.r1), partes = [
        [face(m), m.cor],
        // aba externa: da face até a borda que segura o pneu
        [torno(curva((m.r1 > 180 ? [[m.r1, zb], [m.r1 + 5, zb + 4], [m.r1 + 9, zb + 13]] : [[m.r1, zb], [m.r1 + 6, zb + 3], [R - 13, 74], [R - 7, 86]]).concat([[R + 1, 93], [R + 8, 96], [R + 11, 93], [R + 10, 86]]), 48)), m.borda || m.cor],
        [tambor, m.rebaixo ? "liga" : "fundo"], [freio, "disco"], [tampa, "fundo"]
      ];
      if (chave === "aco") {
        partes.push([torno(curva([[56, 26], [70, 27], [84, 24], [92, 22]], 20), 96), m.cor]);
        partes.push([torno([[56, 26], [55, 20], [55, 0]], 64), "fundo"], [torno(curva([[0, 44], [22, 43], [36, 38], [42, 26], [43, 0]], 24), 64), "escuro"]);
      } else {
        const z0 = m.z(m.r0);
        if (chave === "original") {
          // calota central baixa, com anel, como na roda de fábrica
          partes.push([torno(curva([[0, z0 + 7], [24, z0 + 6.5], [33, z0 + 4], [36, z0 + 1]], 24), 72), "liga"]);
          partes.push([torno(curva([[36, z0 + 1], [37.5, z0 - 2], [39, z0 + 2], [42, z0 + 4], [45, z0 + 2], [46, z0 - 5]], 30), 72), "liga"]);
        } else partes.push([torno(curva([[0, z0 + 13], [26, z0 + 12], [40, z0 + 8], [46, z0 + 1], [47, z0 - 8]], 28), 72), "escuro"]);
        partes.push([torno([[45, z0 - 5], [m.r0 + 0.5, z0]], 72), "escuro"]);
      }
      const zp = chave === "aco" ? 34 : m.z(70) + (m.rebaixo ? 4 : 3);
      const furos = Array.from({ length: 5 }, (_, k) => { const a = Math.PI / 2 + TAU / 10 + (k * TAU) / 5; return [69.85 * Math.cos(a), 69.85 * Math.sin(a), 0]; });
      const em = (z) => furos.map(([x, y]) => [x, y, z]);
      if (m.rebaixo) partes.push([anel, m.cor, em(m.z(70) + 2.6)], [poco, "disco", em(m.z(70) + 2.6)]);
      partes.push([m.rebaixo ? porcaLisa : porca, m.rebaixo ? "liga" : "escuro", em(zp)]);
      saida[chave] = partes;
    }
    return saida;
  }
  return { MODELOS, criar };
})();
