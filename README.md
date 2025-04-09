# FormCanvas

FormCanvas é um editor visual de formulários executado no navegador. Monte campos, ajuste regras, reorganize a estrutura e teste o preenchimento com dados fictícios. Não é necessário criar conta.

## Começar

Instale Node.js e pnpm nas versões indicadas por `.nvmrc` e `packageManager`. Na pasta do projeto, execute:

```bash
nvm use
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

Abra o endereço local exibido no terminal. O servidor de desenvolvimento é acessível apenas pelo próprio computador. Para servir o build de produção localmente, execute `pnpm build` e depois `pnpm preview`. O conteúdo de `dist/` também pode ser servido por um servidor estático.

## Usar o editor

O exemplo inicial é editável. Use **Novo em branco** para começar do zero. A paleta adiciona campos por botão ou por arraste. Selecione um campo para alterar suas propriedades. Botões permitem mover, duplicar e excluir sem arrastar. A alça também pode ser usada com ponteiro, toque ou teclado. Pressione espaço para iniciar ou soltar o arraste e Escape para cancelar.

Em telas menores, abra os painéis **Campos** e **Propriedades** pelos botões no topo. O botão **Prévia** abre o formulário de teste. Use dados fictícios. **Testar envio** valida os valores localmente e **Limpar respostas** apaga apenas os valores da prévia.

Desfaça ou refaça pelo cabeçalho. Fora de campos de texto, use Ctrl+Z ou Cmd+Z para desfazer, Ctrl+Shift+Z ou Cmd+Shift+Z para refazer e Ctrl+Y no Windows ou Linux para refazer. Dentro de campos de texto, o navegador mantém seus atalhos de edição.

## Arquivos e privacidade

O rascunho da estrutura é salvo automaticamente no armazenamento local do navegador. Ele permanece naquele navegador e pode ser perdido ao limpar seus dados. Uma mensagem informa o estado da gravação. Se o rascunho não puder ser lido, o conteúdo anterior é preservado até que você escolha substituí-lo.

**Exportar JSON** baixa a definição do formulário. **Importar JSON** valida o arquivo e pede confirmação antes de substituir a estrutura atual. A importação pode ser desfeita. O formato contém `schemaVersion`, `id`, `title`, `description`, `submitLabel` e a lista ordenada `fields`. Campos e opções têm identificadores estáveis. O importador aceita arquivos de até 1 MiB, com até 100 campos e 50 opções por campo.

As respostas da prévia existem apenas na memória da página. Elas não são incluídas no rascunho nem no JSON, e o teste não transmite respostas. Não use o editor para coletar respostas reais.

## Organização

O modelo e as operações puras ficam em `src/model`. O editor mantém a definição e um histórico limitado a 50 mudanças. Edições contínuas no mesmo controle são agrupadas até a saída do campo. A prévia usa React Hook Form para respostas e deriva um schema Zod por identificador de campo. Mudanças de rótulo e ordem mantêm respostas compatíveis. Campos e opções removidos deixam de manter seus valores.

## Verificações

```bash
pnpm lint
pnpm check
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
pnpm exec lhci autorun
```

Os testes de navegador usam um servidor local do build de produção. Lighthouse requer uma instalação do Chrome ou Chromium disponível para a ferramenta. Os testes automatizados de acessibilidade não substituem a revisão manual com teclado, zoom e leitor de tela.
