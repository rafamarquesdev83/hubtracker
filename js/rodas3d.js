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
  const furo = (rc, a) => ({ rc, em: (f) => [rc + a * Math.sin(f), (a * Math.cos(f)) / rc] });

  const MODELOS = {
    original: {
      nome: "Original 5 raios", cor: "liga", raios: 5, giro: 0, r0: 52, r1: 176, aba: 10, fundo: 34, janela: janela(82, 168, 0.17, 0.485, 0.72),
      z: (r) => 47 + 16 * suave(70, 176, r) + 5 * suave(95, 50, r)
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
      const F = 64, LIN = 16, pos = [], idx = [], meio = Math.PI / m.raios, { rc, em } = m.janela;
      for (let k = 0; k < m.raios; k++) {
        const base = pos.length / 3, centro = Math.PI / 2 + (k * TAU) / m.raios + m.giro;
        for (let i = 0; i <= F; i++) {
          const f = (i / F) * TAU, c = Math.cos(f), s = Math.sin(f), q = em(f), g = Math.max(Math.abs(c), Math.abs(s));
          const b = [rc + (s / g) * (s > 0 ? m.r1 - rc : rc - m.r0), (c / g) * meio];
          for (let j = -1; j <= LIN; j++) {
            const t = j < 0 ? 0 : Math.pow(j / LIN, 1.7), r = mistura(q[0], b[0], t), a = mistura(q[1], b[1], t);
            const d = Math.hypot(r - q[0], (a - q[1]) * r), e = Math.max(0, m.aba - d);
            const z = m.z(r) - (m.aba - Math.sqrt(m.aba * m.aba - e * e)) - (j < 0 ? m.fundo : 0);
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
    const tambor = torno(curva([[R + 8, -95], [R - 2, -88], [R - 12, -60], [R - 26, 0], [R - 25, 30], [R - 24, 46]], 24));
    const freio = torno([[0, 0], [70, 2], [72, 10], [140, 10], [142, 6], [142, -12], [60, -14]], 72);
    const saida = {};
    for (const [chave, m] of Object.entries(MODELOS)) {
      const zb = m.z(m.r1), partes = [
        [face(m), m.cor],
        // aba externa: da face até a borda que segura o pneu
        [torno(curva([[m.r1, zb], [m.r1 + 6, zb + 3], [R - 13, 74], [R - 7, 86], [R + 1, 93], [R + 8, 96], [R + 11, 93], [R + 10, 86]], 48)), m.borda || m.cor],
        [tambor, "fundo"], [freio, "disco"]
      ];
      if (chave === "aco") {
        partes.push([torno(curva([[56, 26], [70, 27], [84, 24], [92, 22]], 20), 96), m.cor]);
        partes.push([torno([[56, 26], [55, 20], [55, 0]], 64), "fundo"], [torno(curva([[0, 44], [22, 43], [36, 38], [42, 26], [43, 0]], 24), 64), "escuro"]);
      } else {
        const z0 = m.z(m.r0);
        partes.push([torno(curva([[0, z0 + 13], [26, z0 + 12], [40, z0 + 8], [46, z0 + 1], [47, z0 - 8]], 28), 72), chave === "original" ? "liga" : "escuro"]);
        partes.push([torno([[45, z0 - 5], [m.r0 + 0.5, z0]], 72), "escuro"]);
      }
      const zp = chave === "aco" ? 34 : m.z(70) + 3;
      partes.push([porca, "escuro", Array.from({ length: 5 }, (_, k) => { const a = Math.PI / 2 + TAU / 10 + (k * TAU) / 5; return [69.85 * Math.cos(a), 69.85 * Math.sin(a), zp]; })]);
      saida[chave] = partes;
    }
    return saida;
  }
  return { MODELOS, criar };
})();
