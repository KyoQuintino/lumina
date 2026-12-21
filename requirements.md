# Lumina — requisitos do MVP

## Produto

Lumina é um aplicativo mobile para vender e-books individualmente, com experiência escura e sofisticada de livraria premium.

## Catálogo

- O catálogo inicial deve ser cadastrado e gerenciado pelo administrador.
- Cada item exibe capa, título, autor, descrição, categoria e preço.
- A descoberta precisa ter uma obra em destaque e trilhos de títulos para navegação confortável no celular.

## Acesso

- O app deve oferecer entrada com Google.
- O app deve oferecer entrada por código enviado via SMS.
- A experiência de autenticação precisa deixar claro o estado da sessão e evitar confundir demonstração de interface com login concluído.

## Compra

- Cada e-book pode ser comprado individualmente dentro do app.
- Depois da confirmação, o item é liberado na biblioteca do leitor.
- A primeira entrega inclui o fluxo de compra demonstrativo e o estado de biblioteca; pagamento externo real fica como integração posterior, pois Mobile Dev não habilita Stripe nativamente.

## Leitura

- A biblioteca mostra capa, título, detalhes e estado de leitura.
- O leitor deve abrir dentro do app.
- O MVP deve manter página atual, percentual e retomada automática.
- O produto deve preparar a ação de download para o arquivo protegido, sem expor um arquivo privado em URL pública nesta primeira versão.

## Administração

- O Perfil deve conter uma entrada de gestão do catálogo para representar a origem administrativa do acervo.
- A gestão completa de CRUD e permissões fica preparada para conexão ao banco Manus.

## Qualidade

- Layout mobile-first em orientação retrato.
- Texto em português do Brasil.
- Contraste alto e alvos de toque confortáveis.
- Implementação compatível com Expo Web e Expo Go dentro do starter fixo.
