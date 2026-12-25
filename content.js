/**
 * DGDSoftware — Arquivo central de conteúdo editável.
 *
 * Para atualizar o site com dados reais do grupo, edite apenas este arquivo.
 * Campos marcados com "[Substituir]" ou sample: true não devem ser exibidos como conteúdo real.
 */

export const SITE_CONTENT = {
  brand: {
    name: "DGDSoftware",
    tagline: "Software feito em conjunto",
    heroLead:
      "O DGD reúne desenvolvedores para projetar, revisar e publicar soluções de software em comunidade.",
    year: 2026
  },

  // Fases do diagrama interativo D · G · D
  phases: {
    descoberta: {
      title: "Entender o problema",
      desc: "Mapeie objetivos, pessoas e restrições antes de decidir o que construir."
    },
    engenharia: {
      title: "Construir com critério",
      desc: "Transforme os requisitos em partes claras, revise decisões e teste o que precisa funcionar."
    },
    entrega: {
      title: "Publicar e evoluir",
      desc: "Entregue o software e acompanhe o que deve ser corrigido, documentado ou ampliado."
    }
  },

  // Projetos (adicione imageUrl quando tiver capturas reais)
  projects: [
    {
      id: "alfa",
      layout: "wide",
      title: "Plataforma web [Exemplo A]",
      category: "Aplicação web",
      year: "Proposta",
      sample: true,
      summary:
        "Espaço reservado para o projeto principal do DGD, destacando o problema resolvido, a arquitetura escolhida e o papel do grupo.",
      context:
        "Substituir pelo contexto real: motivação do projeto, público-alvo e desafio técnico principal.",
      deliverables: "Interface web, API, banco de dados e deploy [ajustar].",
      stack: ["TypeScript", "React / Vue", "Node.js", "PostgreSQL"],
      imageUrl: "",
      repoUrl: "",
      liveUrl: ""
    },
    {
      id: "beta",
      layout: "split",
      title: "Aplicativo ou ferramenta móvel [Exemplo B]",
      category: "Mobile e API",
      year: "Proposta",
      sample: true,
      summary:
        "Enquadramento vertical pensado para destacar um aplicativo, painel de campo ou fluxo com forte uso em telas menores.",
      context:
        "Substituir pelo contexto real do produto móvel ou ferramenta responsiva desenvolvida pela equipe.",
      deliverables: "Protótipo de interface, aplicativo e integrações [ajustar].",
      stack: ["Flutter / React Native", "REST API", "Firebase / Cloud"],
      imageUrl: "",
      repoUrl: "",
      liveUrl: ""
    },
    {
      id: "gamma",
      layout: "reversed",
      title: "Ferramenta interna ou open source [Exemplo C]",
      category: "Comunidade",
      year: "Proposta",
      sample: true,
      summary:
        "Área dedicada a bibliotecas, automações, experimentos técnicos ou utilitários abertos criados pelo próprio grupo.",
      context:
        "Substituir pela motivação técnica, problema recorrente eliminado ou link do repositório público.",
      deliverables: "Código-fonte, testes automatizados e documentação [ajustar].",
      stack: ["Python / Go", "Docker", "CI/CD"],
      imageUrl: "",
      repoUrl: "",
      liveUrl: ""
    }
  ],

  // Áreas de decisão técnica; não representam um stack oficial do grupo.
  techLayers: {
    frontend: {
      title: "Interface e experiência",
      desc: "Como as pessoas usam o produto: fluxo, legibilidade, acessibilidade e adaptação a diferentes telas.",
      items: [
        "Fluxo e hierarquia",
        "Acessibilidade",
        "Desempenho no dispositivo"
      ]
    },
    backend: {
      title: "Serviços e integrações",
      desc: "Regras e integrações que precisam ser compreensíveis e confiáveis entre diferentes partes do sistema.",
      items: [
        "Regras de negócio",
        "Contratos entre serviços",
        "Validação e testes"
      ]
    },
    dados: {
      title: "Dados e automação",
      desc: "Estrutura dos dados, rotinas automáticas e inteligência aplicada quando ela resolve um problema concreto.",
      items: [
        "Modelagem adequada ao domínio",
        "Qualidade e privacidade",
        "IA como ferramenta, não requisito"
      ]
    },
    infra: {
      title: "Entrega e operação",
      desc: "Como o software é executado, acompanhado e atualizado ao longo do tempo.",
      items: [
        "Configuração reprodutível",
        "Monitoramento útil",
        "Evolução sustentável"
      ]
    }
  },

  // Integrantes (preencha photoUrl para exibir retrato real; deixe vazio para monograma)
  members: [
    {
      initials: "A",
      name: "Integrante [Nome A]",
      role: "Front-end & Interação",
      bio: "Substituir por uma frase direta sobre o foco técnico, tipo de problema que gosta de resolver e link para GitHub.",
      photoUrl: "",
      github: "",
      sample: true
    },
    {
      initials: "B",
      name: "Integrante [Nome B]",
      role: "Back-end & Arquitetura",
      bio: "Substituir por foco em APIs, modelagem de dados, performance e decisões de arquitetura no grupo.",
      photoUrl: "",
      github: "",
      sample: true
    },
    {
      initials: "C",
      name: "Integrante [Nome C]",
      role: "Design de produto & UX",
      bio: "Substituir por atuação em pesquisa, prototipagem, sistemas de interface e coerência visual dos projetos.",
      photoUrl: "",
      github: "",
      sample: true
    },
    {
      initials: "D",
      name: "Integrante [Nome D]",
      role: "Dados, automação & IA",
      bio: "Substituir por experiência em pipelines de informação, automações e experimentos técnicos.",
      photoUrl: "",
      github: "",
      sample: true
    }
  ],

  // Canais oficiais ainda não confirmados.
  channels: []
};
