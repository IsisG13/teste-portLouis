# API de Contatos

API REST em Node.js (TypeScript), Express e MySQL para criar, listar, atualizar e excluir contatos com nome e telefone.

## Requisitos

- Docker com Docker Compose, **ou**
- Node.js 20 ou superior e um MySQL 8

## Executar com Docker (recomendado)

```bash
docker compose up --build
```

Esse único comando sobe o MySQL, espera o banco aceitar conexões, cria o banco `agenda` e a tabela `contatos` e inicia a API em `http://localhost:3000`. Nenhum `.env` é necessário: o `docker-compose.yml` já traz valores padrão.

- Parar: `Ctrl+C` ou `docker compose down` (os dados continuam no volume `mysql_dados`).
- Apagar também os dados: `docker compose down -v`.
- Porta 3000 ocupada: `PORT=3001 docker compose up`.
- Depois de alterar o código: `docker compose up --build`.

As portas são publicadas só em `127.0.0.1`.

## Configuração (`.env`)

```bash
cp .env.example .env
```

| Variável | Padrão | Uso |
|---|---|---|
| `PORT` | `3000` | Porta da API |
| `DB_HOST` | `127.0.0.1` | Host do MySQL |
| `DB_PORT` | `3307` | Porta do MySQL na máquina (3307 para não conflitar com um MySQL local na 3306) |
| `DB_USER` | `root` | Usuário do MySQL |
| `DB_PASSWORD` | `root` | Senha do MySQL |
| `DB_NAME` | `agenda` | Nome do banco |

O `.env` é lido pela API (via `dotenv`) e pelo Docker Compose. Ele não é versionado; o `.env.example` traz valores locais que já funcionam. As credenciais são apenas para ambiente local.

Se a senha for alterada depois do primeiro `docker compose up`, o volume ainda guarda a senha antiga: rode `docker compose down -v` (isso apaga os dados).

Configuração inválida ou banco inacessível encerram a API com código 1 e a causa no log.

## Executar sem Docker

```bash
cp .env.example .env
npm ci
docker compose up -d mysql
npm run dev
```

Para usar um MySQL já instalado em vez do contêiner, ajuste `DB_HOST`, `DB_PORT`, `DB_USER` e `DB_PASSWORD` no `.env`. O banco e a tabela são criados automaticamente ao iniciar (o script está em `database/schema.sql`).

Build de produção:

```bash
npm run build
npm start
```

## Conectar ao MySQL

Com o Compose rodando:

```bash
mysql -h 127.0.0.1 -P 3307 -u root -proot agenda
```

ou, sem cliente instalado na máquina:

```bash
docker compose exec mysql mysql -uroot -proot agenda
```

Em clientes gráficos (DBeaver, MySQL Workbench), use host `127.0.0.1`, porta `3307`, usuário `root`, senha `root`. Se o cliente reclamar de "Public Key Retrieval", habilite `allowPublicKeyRetrieval=true` (aceitável só em ambiente local).

## Testes

```bash
docker compose up -d mysql
cp .env.example .env
npm ci
npm run typecheck
npm test
```

- `tests/contato.schema.test.ts`: testes unitários das regras de nome, telefone, id e corpo.
- `tests/contatos.api.test.ts`: testes de integração das rotas contra um MySQL real.

Os testes usam o banco `agenda_teste`, separado do banco de desenvolvimento, e o esvaziam antes de cada caso.

## Rotas

Base: `http://localhost:3000`. Corpo e respostas em JSON.

| Rota | Sucesso | Erros |
|---|---|---|
| `POST /contatos` | 201 com o contato criado | 400 |
| `GET /contatos` | 200 com a lista ordenada por id | |
| `PATCH /contatos/:id` | 200 com o contato completo | 400, 404 |
| `DELETE /contatos/:id` | 204 sem corpo | 400, 404 |
| qualquer outra | | 404 |

### Exemplos

```bash
curl -i -X POST localhost:3000/contatos -H "Content-Type: application/json" \
  -d '{"nome":"Isis Guimarães","telefone":"(75) 99999-8888"}'

curl -i localhost:3000/contatos

curl -i -X PATCH localhost:3000/contatos/1 -H "Content-Type: application/json" \
  -d '{"telefone":"(75) 3221-8888"}'

curl -i -X DELETE localhost:3000/contatos/1
```

Contato:

```json
{ "id": 1, "nome": "Isis Guimarães", "telefone": "75999998888" }
```

Erro de validação (400), listando todos os campos com problema:

```json
{
  "erro": "Dados inválidos",
  "detalhes": [
    { "campo": "nome", "mensagem": "Nome deve ter ao menos duas palavras, cada uma com pelo menos 3 letras" },
    { "campo": "telefone", "mensagem": "Telefone deve ter DDD e 8 ou 9 dígitos" }
  ]
}
```

Quando o problema é o corpo inteiro (corpo ausente ou PATCH vazio), `campo` vem como `""`. Outros erros: `{ "erro": "Contato não encontrado" }`, `{ "erro": "Rota não encontrada" }`, `{ "erro": "JSON malformado" }`, `{ "erro": "Corpo da requisição muito grande" }` (413, acima de 100 KB), `{ "erro": "Requisição inválida" }` (400 para URL ou compressão inválida, 415 para charset ou compressão não suportados) e `{ "erro": "Erro interno do servidor" }`. O 500 nunca expõe detalhes internos; eles vão só para o log.

## Testar pelo Postman

A coleção `postman/api-contatos.postman_collection.json` documenta e testa todas as rotas. O passo a passo completo, do zero, está em [postman/README.md](postman/README.md).

1. Suba a API com `docker compose up --build`.
2. No Postman, clique em **Import** e selecione o arquivo da coleção.
3. Rode a pasta **1. Fluxo principal** em ordem (criar, listar, atualizar, excluir), ou a coleção inteira pelo **Collection Runner**.

A variável `baseUrl` (padrão `http://localhost:3000`) define o endereço da API, e `contatoId` é preenchida automaticamente ao criar um contato. Cada requisição tem descrição e testes que conferem o status e o corpo da resposta. As pastas **2** e **3** mostram os erros 400 e 404.

Pela linha de comando: `npx newman run postman/api-contatos.postman_collection.json`.

## Regras de validação

**Nome**: espaços nas pontas são removidos e espaços repetidos viram um só. Exige ao menos duas palavras, cada uma com pelo menos 3 letras (acentos contam; apóstrofo e hífen são permitidos, mas não contam como letra). Máximo de 120 caracteres.

**Telefone**: aceita dígitos, espaços, parênteses e hífen. Sem a máscara, precisa ter DDD (dois dígitos de 1 a 9) e mais 8 ou 9 dígitos. É gravado só com os dígitos: `(75) 99999-8888` vira `75999998888`. Não confere se o DDD existe e não aceita código do país (`+55`).

**Id**: inteiro positivo. `abc`, `0`, `-1` e `1.5` respondem 400.

## Decisões sobre pontos ambíguos do enunciado

- **A1, DELETE com "mensagem de sucesso e status 204"**: pelo protocolo HTTP, uma resposta 204 não tem corpo, então uma mensagem nunca chegaria ao cliente. A API responde 204 sem corpo; o próprio status é a confirmação de sucesso.
- **A2, nome com "mínimo de duas palavras, cada uma com pelo menos 3 letras"**: foi adotada a leitura literal. Toda palavra precisa de 3 letras, então `Maria da Silva` é recusado por causa de `da`. A regra está isolada na função `nomeValido` em `src/contatos/contato.schema.ts`, e mudar para aceitar partículas curtas é uma alteração pequena.
- **A3, telefone sem regra definida**: DDD mais 8 ou 9 dígitos, com ou sem máscara, gravando só os dígitos.
- **A4, PATCH com `{nome, telefone}`**: o PATCH é parcial. Aceita um campo ou os dois, exige ao menos um, e o campo não enviado mantém o valor anterior.

## Estrutura

```
database/schema.sql            criação da tabela
src/config/env.ts              leitura e validação das variáveis de ambiente
src/config/database.ts         pool de conexões e preparo do banco
src/contatos/contato.routes.ts       verbos e caminhos
src/contatos/contato.controller.ts   HTTP: valida entrada e define status
src/contatos/contato.service.ts      regra: contato inexistente vira 404
src/contatos/contato.repository.ts   SQL parametrizado
src/contatos/contato.schema.ts       validação de nome, telefone e id
src/erros/erro-aplicacao.ts    erro com status HTTP
src/middlewares/tratar-erros.ts      respostas de erro padronizadas
src/app.ts                     monta a aplicação, sem abrir porta
src/server.ts                  prepara o banco e inicia o servidor
```
