# 255Garage: Tracker & Grand Vitara 4x4 (J20A 2.0 16V)

Portal com design **estiloso, limpo e espaçoso**, inspirado no padrão estético da **TopoAK Overland**, focado em **Chevrolet Tracker 2.0 16V (2001-2009)** e **Suzuki Grand Vitara SQ420 (1998-2005)** com motor japonês **Suzuki J20A DOHC**.

---

## Simulador de pneu e lift

Rodas em 3D (Three.js) sobre fotos reais da Tracker, de lado, frente e traseira.

- **Medidas, aro 16:** 235/60 (original), 215/70, 225/70, 235/70 e 225/75
- **Tipos de pneu:** asfalto, misto AT e lama MUD
- **Rodas:** original 5 raios, aço preta e off-road (modelos em `js/rodas3d.js`)
- **Cenários:** campo e praia, que também iluminam rodas e pneus (`js/cenario-*.js`)
- **Lift:** sem lift, 1 polegada e 2 polegadas
- **Folgas:** calculadas a partir da medição feita numa Tracker com 235/60 R16 e lift de 1 polegada (constante `MEDIDO` em `js/simulador3d.js`), sempre arredondadas para baixo

Arquivos: `js/simulador3d.js`, `js/rodas3d.js`, `js/simulador-fotos.js` e `css/simulador3d.css`.

---

## 🧭 Separação por Assunto (Arquitetura Multi-View)

O site é organizado em vistas dedicadas sem aglomeração de conteúdo:

1. **Início (Home Overland):**
   - Hero banner cinemático editorial com alternador de fotos (Tracker na terra e GV estúdio).
   - Grade visual de 6 assuntos prioritários.
   - Comparativo ilustrado dos dois irmãos.
   - Vitrine de peças salva-vidas.

2. **Peças Compatíveis:**
   - Busca instantânea e filtros por sistema (`Motor J20A`, `Suspensão`, `Freios`, `Câmbio & 4x4`, `Elétrica`).
   - Cards limpos com preço médio, código nacional e botão direto para o Mercado Livre.

3. **Lift 2" & Adaptações:**
   - Passo a passo detalhado de suspensão (amortecedores de Omega Suprema) e solução da bombinha do 4x4.

4. **Simulador de Pneus & Fluidos:**
   - O simulador no topo + tabela oficial de óleos (câmbio manual exige GL-4) e torques.

5. **Onde Comprar:**
   - Fornecedores especializados com reputação da comunidade (Suzucar, Tração Offroad, ML).

6. **Garagem & FAQ:**
   - Viaturas reais com fotos e setups de membros, mais respostas às dúvidas frequentes.

---

## Como abrir

Abra o arquivo `index.html` no navegador. O site é estático e não precisa de instalação.
