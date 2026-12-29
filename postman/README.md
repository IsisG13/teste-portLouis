# Como subir a API e testar pelo Postman

Este guia leva do zero até a API rodando e testada pelo Postman, passo a passo.

## 1. O que você precisa ter instalado

- **Git**, para baixar o projeto: https://git-scm.com/downloads
- **Docker Desktop** (Windows/macOS) ou **Docker Engine com Docker Compose** (Linux): https://docs.docker.com/get-docker/
- **Postman**: https://www.postman.com/downloads/

Para conferir o Docker, rode no terminal:

```bash
docker --version
docker compose version
```

Os dois comandos precisam mostrar uma versão. No Windows e no macOS, o Docker Desktop precisa estar aberto.

Não é preciso instalar Node.js nem MySQL: o Docker cuida dos dois.

## 2. Baixar o projeto

```bash
git clone https://github.com/IsisG13/teste-portLouis.git
cd teste-portLouis
```

## 3. Subir a API

Dentro da pasta do projeto:

```bash
docker compose up --build
```

Na primeira vez, o Docker baixa as imagens do Node.js e do MySQL, o que pode levar alguns minutos. O comando:

1. sobe o MySQL e espera o banco aceitar conexões;
2. cria o banco `agenda` e a tabela `contatos`;
3. inicia a API em `http://localhost:3000`.

A API está pronta quando aparecer no terminal:

```
api-1  | API ouvindo na porta 3000
```

Deixe esse terminal aberto. Para conferir, abra `http://localhost:3000/contatos` no navegador: deve aparecer `[]`, a lista ainda vazia.

> Não é preciso criar o arquivo `.env`: o `docker-compose.yml` já traz valores padrão. Se quiser personalizar, rode `cp .env.example .env` e edite o `.env` antes do `docker compose up`.

## 4. Importar a coleção no Postman

1. Abra o Postman.
2. Clique em **Import**, no canto superior esquerdo.
3. Arraste o arquivo `postman/api-contatos.postman_collection.json` para a janela, ou clique em **files** e selecione-o.
4. Confirme em **Import**.

> A pasta `postman/API de Contatos/` traz as mesmas requisições em YAML, no formato de arquivos locais do Postman. Para seguir este guia, basta o arquivo `.json`.

A coleção **API de Contatos** aparece na barra lateral, em **Collections**, com três pastas:

| Pasta | O que testa |
|---|---|
| **1. Fluxo principal** | Criar, listar, atualizar e excluir um contato |
| **2. Erros de validação (400)** | Nome inválido, telefone inválido, corpo vazio, JSON malformado, id inválido |
| **3. Não encontrado (404)** | Contato inexistente e rota inexistente |

## 5. Testar uma requisição por vez

1. Abra a pasta **1. Fluxo principal** e clique em **Criar contato**.
2. Veja na aba **Body** o JSON que será enviado:
   ```json
   { "nome": "Isis Guimarães", "telefone": "(75) 99999-8888" }
   ```
3. Clique em **Send**.
4. A resposta aparece embaixo, com status **201 Created**:
   ```json
   { "id": 1, "nome": "Isis Guimarães", "telefone": "75999998888" }
   ```
5. Na aba **Test Results** da resposta, todas as verificações devem estar em verde (**PASS**).

Siga as requisições da pasta **1. Fluxo principal** na ordem em que aparecem. A requisição **Criar contato** guarda o `id` criado na variável `contatoId`, e as requisições seguintes usam esse valor automaticamente na URL (`/contatos/{{contatoId}}`).

Resultados esperados no fluxo principal:

| Requisição | Status esperado |
|---|---|
| Criar contato | 201 Created |
| Listar contatos | 200 OK |
| Atualizar telefone | 200 OK |
| Atualizar nome e telefone | 200 OK |
| Excluir contato | 204 No Content, sem corpo |
| Excluir de novo (404) | 404 Not Found |

Cada requisição tem uma descrição explicando o que faz. Para vê-la, clique na requisição e abra o ícone de documentação (📄), à direita.

## 6. Testar tudo de uma vez (Collection Runner)

1. Passe o mouse sobre a coleção **API de Contatos**, clique nos três pontos (**⋯**) e escolha **Run collection**.
2. Mantenha todas as requisições marcadas, na ordem em que aparecem.
3. Clique em **Run API de Contatos**.

Ao final, o Postman mostra quantas verificações passaram. O esperado é que todas passem (**22 requisições, 43 verificações**).

## 7. Testar pela linha de comando (opcional)

Com Node.js instalado, dá para rodar a mesma coleção sem abrir o Postman:

```bash
npx newman run postman/api-contatos.postman_collection.json
```

## 8. Criar seus próprios testes

Para testar outros dados, duplique uma requisição (botão direito → **Duplicate**) e altere o **Body**. As regras são:

- **nome**: ao menos duas palavras, cada uma com pelo menos 3 letras. Acentos contam; apóstrofo e hífen são permitidos. Exemplos válidos: `Ana Luz`, `Maria D'Ávila`, `Ana-Lu Souza`. Exemplos inválidos: `Isis`, `Jo Silva`, `Maria da Silva`, `Ana S1lva`.
- **telefone**: texto com DDD e 8 ou 9 dígitos, com ou sem máscara. Exemplos válidos: `(75) 99999-8888`, `7532218888`. Exemplos inválidos: `99999-8888` (sem DDD) e `75999998888` enviado como número, sem aspas.
- No **PATCH**, envie só o campo que quer alterar; o outro mantém o valor anterior.

Em requisições com corpo, mantenha **Body → raw → JSON** selecionado, para o Postman enviar o cabeçalho `Content-Type: application/json`.

## 9. Mudar o endereço da API

O endereço fica na variável `baseUrl`, com padrão `http://localhost:3000`. Para trocar:

1. Clique na coleção **API de Contatos**.
2. Abra a aba **Variables**.
3. Altere o valor de `baseUrl` (por exemplo, `http://localhost:3001`) e salve com **Ctrl+S**.

## 10. Problemas comuns

| Problema | Solução |
|---|---|
| Postman mostra **Could not send request** ou **ECONNREFUSED** | A API não está rodando. Confira se o terminal do `docker compose up` mostrou `API ouvindo na porta 3000` |
| Porta 3000 já está em uso | Rode `PORT=3001 docker compose up` e mude `baseUrl` para `http://localhost:3001` |
| Porta 3307 já está em uso | Rode `DB_PORT=3308 docker compose up` |
| Erro de acesso negado ao MySQL depois de mudar a senha no `.env` | O volume guarda a senha antiga. Rode `docker compose down -v` (apaga os dados) e suba de novo |
| A pasta **1. Fluxo principal** dá 404 em **Atualizar** | Rode **Criar contato** antes, para preencher a variável `contatoId` |
| Mudou o código e nada mudou | Suba com `docker compose up --build` |

## 11. Parar a API

No terminal do `docker compose up`, aperte **Ctrl+C**. Ou, em outro terminal:

```bash
docker compose down
```

Os contatos continuam salvos para a próxima vez. Para começar com o banco vazio:

```bash
docker compose down -v
```
