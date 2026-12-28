/* Simulador 3D de pneus e lift - Tracker / Grand Vitara 2.0 16V, aro 16.
   Unidade: milímetro. O eixo da roda é o Z; a face externa aponta para +Z. */
(() => {
  "use strict";
  // o ?v= do index.html vale também para os arquivos carregados daqui (evita versão antiga no cache)
  const VERSAO = ((document.currentScript && document.currentScript.src) || "").split("?")[1] || "";
  const comVersao = (u) => (VERSAO ? u + "?" + VERSAO : u);
  const THREE_URL = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";

  const carregar = (src) => new Promise((ok, erro) => {
    const sc = document.createElement("script"); sc.src = src; sc.onload = ok; sc.onerror = erro; document.head.appendChild(sc);
  });

  function iniciar() {
  const T = window.THREE;
  const $ = (id) => document.getElementById(id);
  const TAU = Math.PI * 2;

  // ---------- Dados ----------
  const ORIGINAL = "235/60";
  const PNEUS = {
    "235/60": { largura: 235, perfil: 60 }, "215/70": { largura: 215, perfil: 70 }, "225/70": { largura: 225, perfil: 70 },
    "235/70": { largura: 235, perfil: 70 }, "225/75": { largura: 225, perfil: 75 }
  };
  const TIPOS = {
    ht: { nome: "Asfalto", texto: "HIGHWAY  H/T", sulco: 8, desc: "Quatro canais retos e cortes finos. Silencioso e firme no asfalto, sem mordida na lama." },
    at: { nome: "Misto AT", texto: "ALL TERRAIN  A/T", sulco: 11, desc: "Blocos médios encaixados. Roda bem no asfalto e encara terra e cascalho." },
    mt: { nome: "Lama MUD", texto: "MUD TERRAIN  M/T", sulco: 17, desc: "Blocos grandes e bem afastados, com garras na lateral. Limpa a lama, mas ronca no asfalto." }
  };
  // Desenho da banda por tipo e medida: a original usa um, as mais altas usam outro
  const DESENHOS = { ht1: { passos: 84 }, ht2: { passos: 62 }, at1: { passos: 46 }, at2: { passos: 44 }, mt: { passos: 27 } };
  const desenho = (medida, tipo) => (tipo === "mt" ? "mt" : tipo + (medida === ORIGINAL ? 1 : 2));
  const ARO = 16 * 25.4;
  const raioPneu = (m) => ARO / 2 + (PNEUS[m].largura * PNEUS[m].perfil) / 100;
  const R0 = raioPneu(ORIGINAL);
  const VAO_ORIGINAL = 195; // mm, valor de fábrica usado em data/specs.js

  // Folgas medidas numa Tracker com 235/60 R16 e lift de 1 pol, carro parado (mm).
  // Para-lama: do topo do pneu até a borda do aplique. Lateral: menor distância na altura do cubo (na traseira, lado do para-choque).
  const MEDIDO = { frente: 130, tras: 130, latFrente: 90, latTras: 50, lift: 25.4 };

  // Vereditos: experiência do Rafael e da comunidade. Trocar quando houver medição no carro.
  function veredito(medida, lift) {
    if (medida === ORIGINAL)
      return lift === 0
        ? ["ok", "Original de fábrica, não raspa", "É a medida que saiu de fábrica. Serve de referência para as outras."]
        : ["ok", "Não raspa", "O pneu continua original e só a carroceria sobe."];
    if (medida === "215/70")
      return ["ok", lift === 0 ? "Indicado sem lift" : "Indicado, com folga maior", "É a troca mais simples: o pneu cresce menos de 1 cm para cada lado. Confira a roda esterçada antes de comprar."];
    if (medida === "225/70")
      return lift === 0
        ? ["talvez", "No limite sem lift", "Pode encostar no parabarro ao esterçar tudo ou quando a suspensão trabalha. O indicado é 1 polegada."]
        : ["ok", lift === 1 ? "Combinação indicada para 1 polegada" : "Indicado, com folga maior", "Enche mais a caixa de roda sem exigir muita adaptação. Confira a roda esterçada antes de comprar."];
    if (medida === "225/75") {
      if (lift < 2) return ["ruim", "Não indicado com esta altura", "É o pneu mais alto da lista e pega no para-choque e no parabarro ao esterçar. Pede 2 polegadas."];
      return ["talvez", "Usado com 2 polegadas, mas confira", "Muita gente roda assim, só que atrás sobra muito pouco até o para-choque. Meça no seu carro antes de comprar."];
    }
    if (lift === 0) return ["ruim", "Raspa sem lift", "Parado parece que cabe, mas o pneu fica mais de 2 cm mais perto da caixa e pega ao esterçar ou quando a suspensão trabalha."];
    if (lift === 1) return ["talvez", "No limite, não conte que cabe", "Tem quem rode assim, mas pode raspar ao esterçar. Se for comprar este pneu, planeje o lift de 2 polegadas."];
    return ["ok", "Combinação recomendada", "É o padrão para este carro. Pode pedir ajuste no parabarro, e atrás o pneu fica perto do para-choque. Confira essa folga antes de comprar."];
  }

  const estado = { medida: "235/70", tipo: "at", lift: 2, esterco: 0, vista: "lado", roda: "original", cena: "campo" };

  // ---------- Perfil do pneu ----------
  // Meia seção, do centro da banda até o talão, por comprimento de arco
  function perfil(medida, tipo) {
    const R = raioPneu(medida) - TIPOS[tipo].sulco;
    const L = PNEUS[medida].largura / 2;
    const r = ARO / 2;
    const h = R - r;
    const quad = tipo === "ht" ? 0.76 : tipo === "at" ? 0.82 : 0.87;
    const curva = new T.SplineCurve([
      [0, R], [L * 0.45, R - 1], [L * quad, R - 5], [L * (quad + 0.1), R - 15], [L * 0.985, R - h * 0.3],
      [L, R - h * 0.5], [L * 0.96, r + h * 0.26], [L * 0.86, r + h * 0.1], [L * 0.8, r + 4]
    ].map((p) => new T.Vector2(p[0], p[1])));
    const pts = curva.getSpacedPoints(120);
    const total = curva.getLength();
    const em = (t) => {
      const a = Math.min(Math.abs(t) / total, 1) * 120;
      const i = Math.min(Math.floor(a), 119);
      const p = pts[i], q = pts[i + 1], f = a - i;
      const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy);
      const s = t < 0 ? -1 : 1;
      return { z: s * (p.x + dx * f), r: p.y + dy * f, nz: (s * -dy) / d, nr: dx / d };
    };
    return { em, total, R, ombro: L * quad };
  }

  // Bloco da banda: grade 6 x n com chanfro, dobrada sobre o perfil do pneu
  function bloco(pos, P, passo, t0, t1, esq, dir, alt, fino, malha = 9) {
    if (t1 < t0) [t0, t1] = [t1, t0];
    const ch = Math.min(1.6, alt * 0.3), cl = fino === undefined ? ch : fino; // cl: chanfro nos cortes laterais
    const n = Math.max(2, Math.ceil((t1 - t0) / malha));
    const linhas = [[t0, 0], [t0, alt - ch]];
    for (let i = 0; i <= n; i++) linhas.push([t0 + ch + ((t1 - t0 - 2 * ch) * i) / n, alt]);
    linhas.push([t1, alt - ch], [t1, 0]);
    const grade = linhas.map(([t, hl]) => {
      const e = esq(t), d = dir(t), p = P.em(t);
      return [[e - 0.8, 0], [e, alt - cl], [e + cl, alt], [d - cl, alt], [d, alt - cl], [d + 0.8, 0]].map(([s, hc]) => {
        const k = Math.min(hl, hc);
        const r = p.r + p.nr * k, z = p.z + p.nz * k, a = s / P.R;
        return [r * Math.sin(a), r * Math.cos(a), z];
      });
    });
    for (let i = 0; i < grade.length - 1; i++)
      for (let j = 0; j < 5; j++) {
        const A = grade[i][j], B = grade[i][j + 1], C = grade[i + 1][j + 1], D = grade[i + 1][j];
        pos.push(...A, ...D, ...C, ...A, ...C, ...B);
      }
  }

  function banda(medida, tipo) {
    const P = perfil(medida, tipo);
    const { sulco } = TIPOS[tipo], tema = desenho(medida, tipo), { passos } = DESENHOS[tema];
    const p = (TAU * P.R) / passos;
    const O = P.ombro;
    const pos = [];
    // retângulo inclinado: s0..s1 em fração do passo; inc = deslocamento em mm por mm lateral
    const B = (t0, t1, s0, s1, folga, inc = 0, alt = sulco, zig = 0, fino) => {
      const m = (t0 + t1) / 2, w = Math.abs(t1 - t0) / 2;
      const f = (t) => (t - m) * inc + zig * (1 - Math.abs(t - m) / w);
      bloco(pos, P, p, t0, t1, (t) => s0 * p + folga / 2 + f(t), (t) => s1 * p - folga / 2 + f(t), alt, fino);
    };
    // Bloco com cortes finos em zigue-zague. o: inc, folga, cortes, hex (pontas), fEsq/fDir (inclinação própria de cada lado)
    const Z = (t0, t1, s0, s1, o = {}) => {
      if (t1 < t0) [t0, t1] = [t1, t0];
      const { inc = 0, folga = 2, cortes = 0, hex = 0, amp = 1.7, h = sulco } = o, m = (t0 + t1) / 2, w = (t1 - t0) / 2;
      const onda = (t) => amp * (Math.abs((((t - t0) / 4.5) % 2 + 2) % 2 - 1) * 2 - 1);
      const lado = (i) => (t) => {
        const k = i / (cortes + 1), ponta = hex * (1 - Math.abs(t - m) / w) * (2 * k - 1);
        const a = s0 * p + folga / 2 + (t - m) * (o.fEsq ?? inc), b = s1 * p - folga / 2 + (t - m) * (o.fDir ?? inc);
        return a + (b - a) * k + ponta + (i > 0 && i <= cortes ? onda(t) : 0);
      };
      for (let i = 0; i <= cortes; i++) {
        const e = lado(i), d = lado(i + 1);
        bloco(pos, P, p, t0, t1, (t) => e(t) + (i ? 0.55 : 0), (t) => d(t) - (i < cortes ? 0.55 : 0), h, cortes ? 0.4 : 1.2, cortes ? 4.5 : 9);
      }
    };
    if (tema === "ht2") {
      // Asfalto de uso misto leve: centro com cortes alternados, faixas em degrau e ombros com cortes retos
      const c = O * 0.14, m0 = O * 0.2, o0 = O * 0.66;
      Z(-c, c, 0, 0.5, { fEsq: 0, fDir: 0.55, folga: 1.8 }); Z(-c, c, 0.5, 1, { fEsq: 0.55, fDir: 0, folga: 1.8 });
      for (const s of [-1, 1]) {
        const d = s > 0 ? 0 : 0.5;
        Z(s * m0, s * O * 0.6, d, d + 0.5, { inc: 0.3, folga: 2.4, cortes: 1 });
        Z(s * m0, s * O * 0.53, d + 0.5, d + 1, { inc: 0.3, folga: 2.4, cortes: 1 });
        Z(s * o0, s * (O + 24), d, d + 0.5, { inc: 0.08 * s, folga: 2.2, cortes: 1, amp: 0.9 });
        Z(s * o0, s * (O + 24), d + 0.5, d + 1, { inc: 0.08 * s, folga: 2.2, cortes: 1, amp: 0.9 });
      }
    } else if (tema === "at1") {
      // Misto 1: centro em escada, blocos diagonais e canais sinuosos, ombros quadrados
      Z(-O * 0.25, O * 0.03, 0, 0.86, { inc: 0.12, folga: 3, cortes: 2 }); Z(-O * 0.03, O * 0.25, 0.3, 1.16, { inc: 0.12, folga: 3, cortes: 2 });
      for (const s of [-1, 1]) {
        const d = s > 0 ? 0.1 : 0.45;
        Z(s * O * 0.33, s * O * 0.63, d, d + 0.8, { inc: 0.85, folga: 3, cortes: 2 });
        Z(s * O * 0.71, s * (O + 27), d + 0.25, d + 1.1, { inc: 0.12 * s, folga: 3, cortes: 1, amp: 2.4 });
        Z(s * (O + 31), s * (O + 47), d + 0.4, d + 0.95, { h: 4 });
      }
    } else if (tema === "at2") {
      // Misto 2: centro em blocos de seis lados, faixas bem inclinadas e garras que descem pelo ombro
      Z(-O * 0.17, O * 0.17, 0, 0.9, { folga: 2, cortes: 2, hex: 5 });
      for (const s of [-1, 1]) {
        const d = s > 0 ? 0.2 : 0.6;
        Z(s * O * 0.24, s * O * 0.6, d, d + 0.76, { inc: 0.7, folga: 2, cortes: 2 });
        Z(s * O * 0.68, s * (O + 38), d + 0.3, d + 1.04, { inc: 0.2 * s, folga: 2, cortes: 2 });
        Z(s * (O + 44), s * (O + 56), d + 0.35, d + 0.62, { h: 3, inc: 0.6 }); Z(s * (O + 44), s * (O + 56), d + 0.85, d + 1.12, { h: 3, inc: -0.6 });
      }
    } else if (tema === "ht1") {
      // Asfalto: 4 canais retos, faixa central contínua, faixas do meio e ombros com cortes finos
      const c = O * 0.13, m0 = O * 0.23, m1 = O * 0.52, o0 = O * 0.63, o1 = O * 0.78;
      B(-c, c, 0, 1, 0, 0, sulco, 0, 0);
      for (const s of [-1, 1]) {
        const d = s > 0 ? 0 : 0.5;
        B(s * m0, s * m1, d, d + 1, 1.3, 0.22 * s, sulco, 0, 0.35);
        B(s * o0, s * (o1 - 0.8), 0, 1, 0, 0, sulco, 0, 0);
        B(s * (o1 + 0.8), s * (O + 24), d, d + 0.5, 1.1, 0.1 * s, sulco, 0, 0.3);
        B(s * (o1 + 0.8), s * (O + 24), d + 0.5, d + 1, 1.9, 0.1 * s, sulco, 0, 0.3);
      }
    } else {
      // Lama: blocos centrais grandes e travados entre si, garras alternadas (lisa e em degraus) que descem pela lateral
      for (const [t0, t1, d] of [[-0.51, -0.03, 0], [0.03, 0.51, 0.27]]) {
        Z(O * t0, O * t1, d, d + 0.5, { fEsq: -0.3, fDir: 0.42, folga: 8, cortes: 1, amp: 2.6 });
        Z(O * (t0 + (d ? 0 : 0.06)), O * (t1 - (d ? 0.06 : 0)), d + 0.5, d + 1, { fEsq: 0.42, fDir: -0.3, folga: 8, cortes: 1, amp: 2.6 });
      }
      for (const s of [-1, 1]) {
        const d = s > 0 ? 0 : 0.27, i = 0.16 * s;
        Z(s * O * 0.6, s * (O + 42), d, d + 0.4, { inc: i, folga: 3 });
        Z(s * O * 0.66, s * (O + 30), d + 0.5, d + 0.63, { inc: i, folga: 1.5, h: sulco * 0.72 });
        Z(s * O * 0.58, s * (O + 36), d + 0.62, d + 0.78, { inc: i, folga: 1.5 });
        Z(s * O * 0.66, s * (O + 30), d + 0.77, d + 0.9, { inc: i, folga: 1.5, h: sulco * 0.72 });
        // pontas das garras na lateral
        Z(s * (O + 40), s * (O + 58), d + 0.06, d + 0.24, { h: 9, inc: 0.9 }); Z(s * (O + 34), s * (O + 54), d + 0.6, d + 0.76, { h: 8, inc: -0.9 });
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return { g, P };
  }

  // Superfície de revolução em torno de Z a partir de pontos [r, z]
  function torno(pts, seg = 128) {
    const g = new T.LatheGeometry(pts.map(([r, z]) => new T.Vector2(r, z)), seg);
    g.rotateX(Math.PI / 2);
    g.computeVertexNormals();
    return g;
  }

  // Letreiro em relevo na lateral
  function letreiro(P, tipo, medida) {
    const c = document.createElement("canvas");
    c.width = 4096; c.height = 128;
    const x = c.getContext("2d");
    x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle";
    x.font = "900 104px 'Arial Black', Arial, sans-serif";
    x.fillText(TIPOS[tipo].texto, 1024, 68, 1500);
    x.fillText(medida + " R16", 3072, 68, 1200);
    const tex = new T.CanvasTexture(c);
    tex.anisotropy = 8;
    const a0 = P.total * 0.64, a1 = P.total * 0.8, N = 160, M = 6;
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= N; i++)
      for (let j = 0; j <= M; j++) {
        const q = P.em(a1 + ((a0 - a1) * j) / M), a = (i / N) * TAU;
        const r = q.r + q.nr * 0.9, z = q.z + q.nz * 0.9;
        pos.push(r * Math.sin(a), r * Math.cos(a), z);
        uv.push(i / N, j / M);
        if (i < N && j < M) { const k = i * (M + 1) + j; idx.push(k, k + M + 1, k + M + 2, k, k + M + 2, k + 1); }
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return { g, tex };
  }

  // ---------- Rodas (modelos em js/rodas3d.js) ----------
  const geoRodas = window.RODAS3D.criar(T);

  // ---------- Cena com luz de estúdio ----------
  function criarCena(canvas) {
    const ren = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
    ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    ren.outputEncoding = T.sRGBEncoding;
    ren.toneMapping = T.NoToneMapping;
    const cena = new T.Scene();
    const sol = new T.DirectionalLight(0xffffff, 1.2); cena.add(sol);
    const pm = new T.PMREMGenerator(ren);
    const mats = {
      borracha: new T.MeshStandardMaterial({ color: 0x1c1d1e, roughness: 0.78, metalness: 0, envMapIntensity: 0.5, side: T.DoubleSide }),
      bloco: new T.MeshStandardMaterial({ color: 0x212324, roughness: 0.66, metalness: 0, envMapIntensity: 0.5, flatShading: true, side: T.DoubleSide }),
      liga: new T.MeshStandardMaterial({ color: 0xcdcfd0, roughness: 0.42, metalness: 0.75, envMapIntensity: 0.9, side: T.DoubleSide }),
      grafite: new T.MeshStandardMaterial({ color: 0x63686c, roughness: 0.32, metalness: 0.9, envMapIntensity: 1.1, side: T.DoubleSide }),
      preta: new T.MeshStandardMaterial({ color: 0x26282a, roughness: 0.3, metalness: 0.35, envMapIntensity: 1.3, side: T.DoubleSide }),
      fundo: new T.MeshStandardMaterial({ color: 0x141516, roughness: 0.8, metalness: 0.2, envMapIntensity: 0.25, side: T.DoubleSide }),
      disco: new T.MeshStandardMaterial({ color: 0x3f4244, roughness: 0.55, metalness: 0.6, envMapIntensity: 0.3, side: T.DoubleSide }),
      escuro: new T.MeshStandardMaterial({ color: 0x4a4d4f, roughness: 0.45, metalness: 0.85, side: T.DoubleSide }),
      furo: new T.MeshBasicMaterial({ color: 0x0b0c0c })
    };
    Object.values(mats).forEach((m) => m.color.convertSRGBToLinear());
    return { ren, cena, mats, canvas, sol, pm };
  }

  function criarRoda(c) {
    const g = new T.Group(), aro = new T.Group(); g.add(aro); g.userData.aro = aro;
    const pneu = new T.Group(); g.add(pneu); g.userData.pneu = pneu;
    return g;
  }

  function montarAro(c, roda, tipo) {
    const aro = roda.userData.aro;
    while (aro.children.length) aro.remove(aro.children[0]);
    for (const [geo, mat, lugares] of geoRodas[tipo])
      for (const [x, y, z] of lugares || [[0, 0, 0]]) { const m = new T.Mesh(geo, c.mats[mat]); m.position.set(x, y, z); aro.add(m); }
  }

  const cache = {};
  function modelo(medida, tipo) {
    const k = medida + tipo;
    if (cache[k]) return cache[k];
    const { g, P } = banda(medida, tipo);
    const pts = [];
    for (let i = -72; i <= 72; i++) { const q = P.em((i / 72) * P.total); pts.push([q.r, q.z]); }
    const friso = [0.52, 0.86].map((f) => {
      const q = P.em(P.total * f), t = new T.TorusGeometry(q.r, 1.6, 6, 128); t.translate(0, 0, q.z); return t;
    });
    // fundo dos sulcos: faixa preta fosca logo acima da carcaça
    const sulcos = [];
    for (let i = -40; i <= 40; i++) { const q = P.em((i / 40) * (P.ombro + 6)); sulcos.push([q.r + q.nr * 0.5, q.z + q.nz * 0.5]); }
    return (cache[k] = { g, carcaca: torno(pts, 160), sulcos: torno(sulcos, 160), friso, letra: letreiro(P, tipo, medida) });
  }

  function calcar(c, roda, medida, tipo) {
    const m = modelo(medida, tipo), pneu = roda.userData.pneu, n = DESENHOS[desenho(medida, tipo)].passos;
    while (pneu.children.length) pneu.remove(pneu.children[0]);
    pneu.add(new T.Mesh(m.carcaca, c.mats.borracha), new T.Mesh(m.sulcos, c.mats.furo));
    m.friso.forEach((f) => pneu.add(new T.Mesh(f, c.mats.borracha)));
    const inst = new T.InstancedMesh(m.g, c.mats.bloco, n), mt = new T.Matrix4();
    for (let i = 0; i < n; i++) inst.setMatrixAt(i, mt.makeRotationZ((i / n) * TAU));
    inst.frustumCulled = false;
    pneu.add(inst);
    pneu.add(new T.Mesh(m.letra.g, new T.MeshStandardMaterial({ map: m.letra.tex, transparent: true, roughness: 0.75, color: tipo === "ht" ? 0x2a2c2e : 0xd8d6d0, side: T.DoubleSide })));
  }

  // ---------- Vista do carro ----------
  // Carroceria = foto real de cada lado, sem deformar. Rodas = 3D, na posição e na escala de fábrica.
  // Medidas: entre-eixos 2480, bitola 1500, altura 1740 mm. A frente aponta para -X.
  const EIXO = 1240, BITOLA = 1500, TETO = 1738;
  const carro = criarCena($("cena-carro"));
  carro.cam = new T.PerspectiveCamera(7, 2, 1000, 90000);
  const corpo = new T.Group(); carro.cena.add(corpo);

  // esc: mm por pixel da foto original; cx: centro do carro na foto; solo: linha do chão na foto
  const FOTOS = {
    lado: { w: 1024, h: 506, esc: 4.25, cx: 549.75, solo: 455, pos: 905, giro: 0 },
    frente: { w: 625, h: 469, esc: 4.11, cx: 305.5, solo: 434, pos: -1700, giro: -Math.PI / 2 },
    traseira: { w: 547, h: 365, esc: 5.0, cx: 277, solo: 362, pos: 1700, giro: Math.PI / 2 }
  };
  const planos = {};
  for (const [nome, f] of Object.entries(FOTOS)) {
    const t = new T.TextureLoader().load(window.SIMULADOR_FOTOS[nome], () => pedir());
    t.encoding = T.sRGBEncoding; t.anisotropy = 8; t.generateMipmaps = false; t.minFilter = T.LinearFilter;
    const m = new T.Mesh(new T.PlaneGeometry(f.w * f.esc, f.h * f.esc), new T.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.04 }));
    m.geometry.translate((f.w / 2 - f.cx) * f.esc, 0, 0);
    m.rotation.y = f.giro; m.position.y = (f.solo - f.h / 2) * f.esc;
    if (nome === "lado") m.position.z = f.pos; else m.position.x = f.pos;
    m.renderOrder = 2; corpo.add(m); planos[nome] = m;
  }
  // Interior da caixa de roda: sempre maior que a abertura da foto, que faz o recorte.
  // Termina junto com a borda de baixo da carroceria: [centro, meia largura, base à esquerda, base à direita]
  const pintura = (w, h, desenho) => {
    const c = document.createElement("canvas"); c.width = w; c.height = h; desenho(c.getContext("2d"));
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t;
  };
  const fundos = new T.Group(); corpo.add(fundos);
  const degrade = pintura(256, 256, (x) => {
    const g = x.createRadialGradient(128, 150, 40, 128, 150, 128);
    g.addColorStop(0, "#060707"); g.addColorStop(0.7, "#0b0c0d"); g.addColorStop(1, "#191b1c"); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  });
  const matFundo = new T.MeshBasicMaterial({ map: degrade, side: T.DoubleSide });
  // sombra que o para-lama faz em cima do pneu
  const matSombraPneu = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: pintura(8, 128, (x) => {
    const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, "rgba(0,0,0,.8)"); g.addColorStop(0.35, "rgba(0,0,0,.5)"); g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g; x.fillRect(0, 0, 8, 128);
  }) });
  [[-EIXO, 520, 282, 214], [EIXO - 10, 480, 214, 282]].forEach(([cx, w, e, d]) => {
    const s = new T.Shape(); s.moveTo(-w, e); s.lineTo(0, e); s.lineTo(0, d); s.lineTo(w, d); s.lineTo(w, 850); s.lineTo(-w, 850);
    const g = new T.ShapeGeometry(s), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * w) + 0.5, (p.getY(i) - 214) / 636);
    const f = new T.Mesh(g, matFundo); f.position.set(cx, 0, 520); fundos.add(f);
    const m = new T.Mesh(new T.PlaneGeometry(2 * w, 330), matSombraPneu); m.position.set(cx, 640, 895); m.renderOrder = 1; fundos.add(m);
  });
  // Por baixo do carro, visto de frente e de trás
  const baixo = new T.Mesh(new T.PlaneGeometry(1240, 190), new T.MeshBasicMaterial({ transparent: true, map: pintura(512, 80, (x) => {
    x.filter = "blur(3px)"; x.fillStyle = "#0a0b0b"; x.beginPath(); x.moveTo(6, 0); x.lineTo(506, 0); x.quadraticCurveTo(480, 46, 400, 50); x.quadraticCurveTo(256, 72, 112, 50); x.quadraticCurveTo(32, 46, 6, 0); x.fill();
  }), side: T.DoubleSide }));
  baixo.rotation.y = Math.PI / 2; baixo.position.y = 300; corpo.add(baixo);
  // Eixo rígido traseiro com o diferencial (fica na altura do cubo, não sobe com o lift)
  const eixoTras = new T.Group(); carro.cena.add(eixoTras);
  {
    const tubo = new T.Mesh(new T.CylinderGeometry(38, 38, 1300, 24), carro.mats.fundo); tubo.rotation.x = Math.PI / 2; eixoTras.add(tubo);
    const dif = new T.Mesh(new T.SphereGeometry(149, 32, 24), carro.mats.fundo); dif.scale.set(0.8, 1, 0.95); eixoTras.add(dif); eixoTras.position.x = EIXO;
  }

  const rodas = [];
  for (const x of [-EIXO, EIXO]) for (const s of [1, -1]) {
    const r = criarRoda(carro); r.position.set(x, R0, (s * BITOLA) / 2); r.userData.base = s > 0 ? 0 : Math.PI; r.rotation.y = r.userData.base;
    carro.cena.add(r); rodas.push(r);
  }

  // ---------- Cenários ----------
  // sol: direção (o sol fica nas costas de quem olha o carro de lado); chao: [largura, profundidade] do ladrilho em mm
  const CENAS = {
    campo: { sol: [-0.25, 0.42, 0.88], forca: 1.25, cor: 0xffecd2, chao: [1500, 7600], horizonte: 181, brilho: 1, grama: 1, perto: "linear-gradient(#a9c3e2, #d6e2ee 46%, #7d9a4a 54%, #5f7a35)" },
    praia: { sol: [-0.25, 0.85, 0.5], forca: 1.5, cor: 0xfff1dc, chao: [1500, 1500], horizonte: 183, brilho: 0.88, grama: 0, perto: "linear-gradient(#7193b5, #b4c4d0 46%, #c4b591 54%, #aa9871)" }
  };
  const RECUO = 4000;
  const uni = { fundo: { value: null }, chao: { value: null }, centro: { value: 0.25 }, escala: { value: 1 }, lad: { value: new T.Vector2(1500, 1500) }, hor: { value: 183 }, brilho: { value: 1 }, grama: { value: 0 }, apoio: { value: new T.Vector2(1240, 260) }, area: { value: new T.Vector4(2150, -80, 1750, 0) } };
  const VERT = "varying vec2 q; void main(){ q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }";
  const CHAO = `
    uniform sampler2D fundo, chao; uniform float centro, escala, hor, brilho, grama; uniform vec2 lad, apoio; uniform vec4 area; varying vec2 q;
    // grama: fileiras em pé, cada uma na escala da sua distância, misturadas entre si
    vec3 fileira(vec2 p, float i){
      float k = 1000. / pow(1.28, i);
      k /= 1250.;
      return texture2DGradEXT(chao, p * k + vec2(i * .37, i * .61), dFdx(p) * k, dFdy(p) * k).rgb;
    }
    // câmera virtual a 6 m do carro e 1 m de altura; h = mm abaixo da linha do horizonte
    vec3 solo(vec2 p, float h){
      vec3 s;
      if (grama > .5) { float l = log(h) / log(1.28), i = floor(l); s = mix(fileira(p, i), fileira(p, i + 1.), smoothstep(.15, .85, l - i)); }
      else { vec2 a = vec2(p.x * 1000. / h, 6000. * 1000. / h) / lad; s = texture2D(chao, a).rgb * .6 + texture2D(chao, a * .29 + .37).rgb * .4; }
      s *= mix(1., .9, smoothstep(900., 1600., h));
      // sombra do carro no chão (x e profundidade z em mm) e contato dos pneus
      float x = p.x * 1000. / h, z = 6.e6 / h - 6000.;
      float dentro = smoothstep(area.x + 260., area.x - 260., abs(x)) * smoothstep(area.y - 170., area.y + 200., z) * smoothstep(area.z + 700., area.z - 300., z);
      float d = (abs(p.x) - apoio.x) / apoio.y, pe = exp(-d * d * d * d) * exp(-abs(h - 990.) / 34.);
      return s * (1. - .74 * dentro) * (1. - .7 * pe);
    }`;
  const plano = (frag, ordem, opc) => {
    const m = new T.Mesh(new T.PlaneGeometry(40000, 20000), new T.ShaderMaterial(Object.assign({ depthTest: false, depthWrite: false, uniforms: uni, vertexShader: VERT, fragmentShader: CHAO + frag, extensions: { derivatives: true, shaderTextureLOD: true } }, opc)));
    m.renderOrder = ordem; m.frustumCulled = false; m.visible = false; carro.cena.add(m); return m;
  };
  const cenario = plano(`
    void main(){
      vec2 p = q * escala; float h = max(-p.y, 1.);
      // a foto tem 1520 px na volta completa; a faixa guarda 200 px de altura
      vec3 c = texture2D(fundo, vec2(centro + p.x * .105 / 1520., 1. - clamp(hor - p.y * .105, .5, 199.5) / 200.)).rgb;
      gl_FragColor = vec4(mix(c, solo(p, h), smoothstep(40., 330., h)) * brilho, 1.);
    }`, -10);
  // pontas de grama na frente da base do pneu
  const grama = plano(`
    void main(){
      vec2 p = q * escala; float h = max(-p.y, 1.); vec3 s = solo(p, h);
      float alto = 38. * smoothstep(.22, .62, dot(s, vec3(.3, .6, .1)) + .12 * sin(p.x * .043) * sin(p.x * .117));
      gl_FragColor = vec4(s * brilho, grama * smoothstep(1004. - alto, 1012. - alto * .6, h) * (1. - smoothstep(1012., 1060., h)));
    }`, 6, { transparent: true });

  const cenasProntas = {};
  function prepararCena(nome) {
    const d = window.CENARIOS[nome], img = (src) => new Promise((ok, erro) => new T.TextureLoader().load(src, ok, undefined, erro));
    return Promise.all([img(d.luz), img(d.fundo), img(d.chao)]).then(([luz, fundo, chao]) => {
      luz.encoding = T.sRGBEncoding; luz.mapping = T.EquirectangularReflectionMapping;
      fundo.wrapS = T.RepeatWrapping; fundo.generateMipmaps = false; fundo.minFilter = T.LinearFilter;
      chao.wrapS = chao.wrapT = T.RepeatWrapping; chao.anisotropy = 16;
      const amb = [carro, perto].map((c) => c.pm.fromEquirectangular(luz).texture);
      luz.dispose();
      return (cenasProntas[nome] = { fundo, chao, amb });
    });
  }
  let cenaAtual = "";
  function trocarCena(nome) {
    if (cenaAtual === nome) return;
    cenaAtual = nome;
    const pronta = cenasProntas[nome] || (window.CENARIOS && window.CENARIOS[nome] ? prepararCena(nome) : carregar(comVersao("js/cenario-" + nome + ".js")).then(() => prepararCena(nome)));
    Promise.resolve(pronta).then((t) => {
      if (cenaAtual !== nome) return;
      const c = CENAS[nome];
      uni.fundo.value = t.fundo; uni.chao.value = t.chao; uni.lad.value.set(c.chao[0], c.chao[1]); uni.hor.value = c.horizonte; uni.brilho.value = c.brilho; uni.grama.value = c.grama;
      cenario.visible = true; grama.visible = !!c.grama;
      [carro, perto].forEach((k, i) => { k.cena.environment = t.amb[i]; k.sol.color.set(c.cor); k.sol.intensity = c.forca; k.sol.position.set(...c.sol); });
      $("cena-pneu").style.background = c.perto;
      pedir();
    }).catch((e) => { console.error(e); cenaAtual = ""; });
  }

  const VISTAS = { lado: 0, frente: -Math.PI / 2, traseira: Math.PI / 2 };

  // ---------- Vista do pneu ----------
  const perto = criarCena($("cena-pneu"));
  perto.cam = new T.PerspectiveCamera(24, 1, 100, 9000);
  const rodaPerto = criarRoda(perto); perto.cena.add(rodaPerto);
  const giro = { x: 0.1, y: -0.82 };

  // ---------- Desenho sob demanda, com transição curta ----------
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const vis = { lift: null, raio: null, esterco: 0 };
  let quadro = 0;
  const pedir = () => { if (!quadro) quadro = requestAnimationFrame(desenhar); };

  function ajustar(c) {
    const w = c.canvas.clientWidth, h = c.canvas.clientHeight;
    if (!w || !h) return false;
    if (c.w !== w || c.h !== h) { c.w = w; c.h = h; c.ren.setSize(w, h, false); c.cam.aspect = w / h; c.cam.updateProjectionMatrix(); }
    return true;
  }

  function desenhar() {
    quadro = 0;
    const alvo = { lift: estado.lift * 25.4, raio: raioPneu(estado.medida), esterco: estado.esterco };
    let mexendo = false;
    for (const k in alvo) {
      const d = alvo[k] - (vis[k] === null ? alvo[k] : vis[k]);
      if (calmo || Math.abs(d) < 0.05) vis[k] = alvo[k]; else { vis[k] += d * 0.2; mexendo = true; }
      if (vis[k] === null) vis[k] = alvo[k];
    }
    const sobe = vis.lift + vis.raio - R0;
    if (ajustar(carro)) {
      corpo.position.y = sobe;
      rodas.forEach((r, i) => { r.position.y = alvo.raio; if (i < 2) r.rotation.y = r.userData.base + (vis.esterco * Math.PI) / 180; });
      const deLado = estado.vista === "lado", ang = VISTAS[estado.vista];
      for (const n in planos) planos[n].visible = n === estado.vista;
      fundos.visible = deLado; baixo.visible = !deLado; baixo.position.x = estado.vista === "frente" ? -1300 : 1050;
      eixoTras.visible = estado.vista === "traseira"; eixoTras.position.y = alvo.raio;
      matSombraPneu.opacity = 1 - Math.min(1, Math.abs(vis.esterco) / 12) * 0.6;
      // de lado, só as rodas do lado de cá; de frente e de trás, só o eixo daquele lado
      rodas.forEach((r, i) => { r.visible = deLado ? i % 2 === 0 : (estado.vista === "frente" ? i < 2 : i > 1); });
      const tg = Math.tan((carro.cam.fov * Math.PI) / 360);
      const dist = Math.max((deLado ? 2250 : 1250) / (tg * carro.cam.aspect), 1230 / tg) + 900;
      carro.cam.position.set(dist * Math.sin(ang), 1000, dist * Math.cos(ang)); carro.cam.lookAt(0, 730, 0);
      for (const m of [cenario, grama]) { m.position.set(-RECUO * Math.sin(ang), 1000, -RECUO * Math.cos(ang)); m.rotation.y = ang; }
      uni.centro.value = 0.25 - ang / TAU; uni.escala.value = dist / (dist + RECUO);
      if (deLado) { uni.apoio.value.set(EIXO, 250); uni.area.value.set(2150, -80, 1750, 0); } else { uni.apoio.value.set(BITOLA / 2, 150); uni.area.value.set(830, -560, 3600, 0); }
      carro.ren.render(carro.cena, carro.cam);
      const ref = deLado ? new T.Vector3(0, 0, 905) : new T.Vector3(Math.sign(ang) * 1700, 0, 0);
      const y = (mm) => ((1 - ref.clone().setY(mm).project(carro.cam).y) / 2) * carro.h;
      const topo = { lado: TETO, frente: 1575, traseira: 1740 }[estado.vista];
      $("linha-agora").hidden = sobe < 1;
      $("linha-antes").style.top = y(topo) + "px"; $("linha-agora").style.top = y(topo + sobe) + "px";
    }
    if (ajustar(perto)) {
      rodaPerto.rotation.set(giro.x, giro.y, 0);
      perto.cam.position.set(0, 0, 2050 / Math.min(1, perto.cam.aspect)); perto.cam.lookAt(0, 0, 0);
      perto.ren.render(perto.cena, perto.cam);
    }
    if (mexendo) pedir();
  }

  // ---------- Painel ----------
  const cm = (mm) => (mm > 0.5 ? "+" : mm < -0.5 ? "−" : "") + (Math.abs(mm) / 10).toFixed(1).replace(".", ",") + " cm";
  let rodaAtual = "";
  function atualizar(trocouPneu) {
    const { medida, tipo, lift } = estado, R = raioPneu(medida), dr = R - R0, dl = lift * 25.4;
    if (trocouPneu) { rodas.forEach((r) => calcar(carro, r, medida, tipo)); calcar(perto, rodaPerto, medida, tipo); }
    trocarCena(estado.cena);
    if (rodaAtual !== estado.roda) { rodaAtual = estado.roda; rodas.forEach((r) => montarAro(carro, r, rodaAtual)); montarAro(perto, rodaPerto, rodaAtual); }
    document.querySelectorAll(".sim3d [data-op]").forEach((b) => b.setAttribute("aria-pressed", String(estado[b.dataset.op]) === b.dataset.v));
    const [nivel, titulo, texto] = veredito(medida, lift);
    $("veredito").dataset.nivel = nivel; $("v-titulo").textContent = titulo; $("v-texto").textContent = texto;
    $("m-altura").textContent = cm(dl + dr);
    $("m-vao").textContent = ((VAO_ORIGINAL + dr) / 10).toFixed(1).replace(".", ",") + " cm";
    // margem de segurança: sempre arredonda para baixo, de meio em meio centímetro
    const v = (mm) => (Math.floor(mm / 5 + 1e-6) / 2).toFixed(1).replace(".", ","), cima = dl - MEDIDO.lift - dr;
    $("m-frente").textContent = v(MEDIDO.frente + cima) + " cm";
    $("m-tras").textContent = v(MEDIDO.tras + cima) + " cm";
    $("m-lat").textContent = v(MEDIDO.latFrente - dr) + " cm";
    $("m-ar").textContent = v(MEDIDO.latTras - dr) + " cm";
    $("m-vel").textContent = ((100 * R) / R0).toFixed(0) + " km/h";
    $("linha-agora").firstElementChild.textContent = cm(dl + dr);
    const l = ((window.SPECS_DATA && window.SPECS_DATA.suspension.lifts) || []).find((x) => x.liftInches === lift);
    $("pede").hidden = !l || lift === 0;
    if (l) {
      $("pede-titulo").textContent = "O que o lift de " + lift + (lift === 1 ? " polegada pede" : " polegadas pede");
      const item = (nome, txt) => (/^Obrigatório: /.test(txt) ? nome + " (obrigatório): " : nome + ": ") + txt.replace(/^Obrigatório: /, "") + ".";
      $("pede-lista").replaceChildren(...["Calço dianteiro de " + l.frontSpacerMm + " mm e traseiro de " + l.rearSpacerMm + " mm.", item("Cambagem", l.camberSolution), item("Amortecedor traseiro", l.rearShockReq)].map((t) => {
        const li = document.createElement("li"); li.textContent = t; return li;
      }));
    }
    $("p-nome").textContent = TIPOS[tipo].nome + ", " + medida + " R16"; $("p-desc").textContent = TIPOS[tipo].desc;
    pedir();
  }

  document.querySelectorAll(".sim3d [data-op]").forEach((b) => b.addEventListener("click", () => {
    const op = b.dataset.op;
    estado[op] = op === "lift" ? +b.dataset.v : b.dataset.v;
    atualizar(op === "medida" || op === "tipo");
  }));
  $("esterco").addEventListener("input", (e) => { estado.esterco = +e.target.value; pedir(); });

  // Girar com dedo, mouse ou setas
  function girar(cv, o, min, max, sinal) {
    let ult = null;
    const soma = (dy, dx) => { o.y += dy * sinal; o.x = Math.max(min, Math.min(max, o.x + dx)); pedir(); };
    cv.addEventListener("pointerdown", (e) => { ult = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener("pointermove", (e) => {
      if (!ult) return;
      soma((e.clientX - ult[0]) * 0.009, (e.clientY - ult[1]) * 0.007); ult = [e.clientX, e.clientY];
    });
    ["pointerup", "pointercancel"].forEach((n) => cv.addEventListener(n, () => (ult = null)));
    cv.addEventListener("keydown", (e) => {
      const d = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key];
      if (d) { e.preventDefault(); soma(d[0], d[1]); }
    });
  }
  const cv = $("cena-pneu");
  girar(cv, giro, -1, 1, 1);
  const obs = new ResizeObserver(pedir); obs.observe($("cena-carro")); obs.observe(cv);
  atualizar(true);
  }

  const palco = document.getElementById("cena-carro");
  if (!palco) return;
  const falhou = () => { document.getElementById("sim-falha").hidden = false; };
  const olho = new IntersectionObserver((v) => {
    if (!v.some((e) => e.isIntersecting)) return;
    olho.disconnect();
    Promise.all([carregar(THREE_URL), carregar(comVersao("js/simulador-fotos.js")), carregar(comVersao("js/cenario-campo.js")), carregar(comVersao("js/rodas3d.js"))]).then(iniciar).catch((e) => { console.error(e); falhou(); });
  });
  olho.observe(palco);
})();
