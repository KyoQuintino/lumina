# Lumina — arquitetura e direção visual

## Arquitetura do MVP

Lumina é um aplicativo Expo Router / React Native / TypeScript com duas superfícies: catálogo e biblioteca no cliente, e um backend Manus já provisionado pelo starter para autenticação, dados e armazenamento quando as integrações reais forem conectadas. Nesta primeira entrega, o catálogo e as compras demonstrativas vivem em módulos locais tipados para permitir validação da experiência sem simular uma transação externa como se ela estivesse concluída.

A navegação usa abas para Explorar, Biblioteca e Perfil, uma rota de autenticação e uma rota de leitor. O estado da biblioteca fica em `lib/library-context.tsx`, compartilhado entre as abas para que uma compra demonstrativa libere o título imediatamente e o progresso do leitor seja retomado na biblioteca. O leitor usa uma representação de PDF otimizada para mobile como superfície de MVP; a camada de arquivo protegido e o renderer PDF nativo entram na etapa de integração de Storage.

## Design

### Design Movement

**Livraria noturna editorial**: um encontro entre capas de livros de arte, interiores de bibliotecas antigas e interfaces digitais de assinatura.

### Core Principles

- O conteúdo é o herói: as capas ganham contraste, profundidade e espaço respirado.
- Escuro, mas não preto puro: ameixa e carvão criam conforto para leitura prolongada.
- Ouro fosco somente para orientar decisões importantes, nunca para decorar tudo.
- Cada ação primária cabe no alcance do polegar e explica o próximo passo.

### Color Philosophy

A base em carvão ameixa (#110F12) reduz o ruído visual e faz capas quentes parecerem impressas. Creme (#F8F3EC) reproduz papel e sustenta a leitura. O dourado fosco (#D6B273) é a assinatura editorial: reservado para progresso, preço, seleção e CTAs. Bordas vinho-cinza separam superfícies sem criar caixas pesadas.

### Layout Paradigm

A home funciona como uma estante vertical: uma entrada editorial curta, uma obra em destaque, uma faixa de continuidade e trilhos horizontais de catálogo. O conteúdo não é centralizado em um grid rígido; ele alterna ritmos de leitura, respiros laterais e cards com capas em primeiro plano.

### Signature Elements

1. Marca “L” em uma lombada dourada, usada no avatar e no header.
2. Cards de capa com cantos suaves, filete de lombada e pequeno selo de coleção.
3. Barras de progresso finas em dourado, como marcadores de leitura.

### Interaction Philosophy

Toda ação importante tem uma confirmação visível: comprar muda o estado para “Na sua biblioteca”, abrir muda para “Continuar lendo” e avançar no leitor atualiza percentual e página. Pressões recebem feedback sutil de opacidade; nada depende apenas de cor.

### Animation

Usar transições curtas e calmas, entre 180 e 260 ms, com deslocamento vertical pequeno. Modais sobem como uma folha de catálogo. O MVP evita animações contínuas para preservar concentração e conforto visual durante a leitura.

### Typography System

Títulos editoriais usam Georgia/serif em peso regular ou semibold. Labels, metadados e ações usam a família sans do sistema, em caixa alta apenas para pequenos rótulos. Escala: display 30–36, título 22–26, card 15–17, corpo 14–16, microcopy 11–12.

### Brand Essence

A biblioteca premium para quem quer ler melhor, não apenas acumular arquivos. **Curada, íntima, inteligente.**

### Brand Voice

Títulos e CTAs soam como uma recomendação de livreiro, não como uma vitrine agressiva.

- “Uma boa leitura começa com a próxima página.”
- “Guardar na biblioteca”

### Wordmark & Logo

O símbolo é uma lombada vertical dourada com um recorte em forma de “L”, acompanhado do wordmark Lumina em serif discreta. O ícone não usa cantos arredondados baked-in; a forma precisa funcionar em launcher, avatar e favicon.

### Signature Brand Color

**Ouro de papel envelhecido — #D6B273.**
