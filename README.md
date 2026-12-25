# DGDSoftware — Site Institucional

Site desenvolvido com direção editorial guiada pela **Taste Skill 2.6**, ritmo de superfície **Misto** (`#F4F5F7`, `#E7EAF0`, `#11151B` e azul cobalto `#1557B0` extraído da logo oficial) e monograma **3D interativo em Three.js/WebGL** gerado a partir dos contornos reais de `assets/dgd-logo.png`.

## Como executar localmente

Como o projeto utiliza módulos ES (`<script type="module">`) e WebGL local, abra através de um servidor HTTP simples:

```powershell
python -m http.server 8000
```

Depois acesse `http://localhost:8000` no navegador.

> **Observação:** o Three.js está salvo localmente em `vendor/three.module.min.js` (~691 KB, sem `node_modules`). Funciona totalmente offline, exceto as fontes `Archivo` e `Onest` (que usam Google Fonts com fallback seguro do sistema).

## Página experimental AXON

A experiência AXON é independente da landing da DGDSoftware. Com o mesmo servidor local, acesse `http://localhost:8000/axon.html`. Ela usa Three.js 0.150.1 via jsDelivr e os vídeos de estudo hospedados no R2, portanto esses recursos precisam de conexão com a internet.

## Como personalizar com os dados reais do DGD

Edite apenas o arquivo [content.js](content.js):

- **`brand`**: subtítulo de abertura e ano.
- **`projects`**: nome, resumo, categoria, status, contexto, entregas, stack, `imageUrl` (captura real), `repoUrl` e `liveUrl`.
- **`techLayers`**: tecnologias oficiais em cada uma das 4 camadas (`Interface`, `Servidor & APIs`, `Dados & IA`, `Infraestrutura`).
- **`members`**: nome, função, bio, `photoUrl` (retrato real) e link de perfil (`github`).
- **`rituals`**: como funciona a comunidade do grupo.
- **`channels`**: e-mail, GitHub, Instagram e Discord oficiais.

## Estrutura dos arquivos

- `index.html` — Estrutura semântica e acessível das 8 seções + gaveta de projetos.
- `styles.css` — Sistema visual, paleta derivada da logo, tipografia e responsividade.
- `app.js` — Hidratação via `content.js`, marca SVG positiva/negativa, animações de scroll e interações.
- `dgd-geometry.js` — Polígonos vetoriais limpos das 4 peças (`d_left`, `g_top`, `g_bottom`, `d_right`) extraídos da logo oficial.
- `dgd-scene.js` — Motor WebGL/Three.js com estúdio procedural (`PMREMGenerator`), alumínio anodizado escovado, sombra de contato, órbita por arraste, separação no scroll e modo malha aramada.
- `content.js` — Único ponto de edição de conteúdo.
- `axon.html`, `axon.css` e `axon.js` — Experiência AXON independente, com interface em tela cheia e campo de partículas interativo.
- `assets/dgd-logo.png` — Logomarca oficial fornecida.
- `vendor/three.module.min.js` — Biblioteca Three.js v0.170.0 local.
