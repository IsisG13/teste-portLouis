import request from 'supertest';
import { app } from '../src/app';
import { encerrarBanco, pool, prepararBanco } from '../src/config/database';
import { MENSAGEM_NOME, MENSAGEM_TELEFONE } from '../src/contatos/contato.schema';

const ISIS = { nome: 'Isis Guimarães', telefone: '(75) 99999-8888' };
const ANA = { nome: 'Ana Luz', telefone: '7532218888' };

async function criarContato(dados: { nome: string; telefone: string }) {
  const resposta = await request(app).post('/contatos').send(dados);
  return resposta.body as { id: number; nome: string; telefone: string };
}

beforeAll(async () => {
  await prepararBanco();
});

beforeEach(async () => {
  await pool.query('TRUNCATE TABLE contatos');
});

afterAll(async () => {
  await encerrarBanco();
});

describe('POST /contatos', () => {
  it('CA-01.1 cria o contato e responde 201', async () => {
    const resposta = await request(app).post('/contatos').send(ISIS);
    expect(resposta.status).toBe(201);
    expect(resposta.body).toEqual({ id: expect.any(Number), nome: 'Isis Guimarães', telefone: '75999998888' });
  });

  it('CA-01.1 grava o nome normalizado', async () => {
    const resposta = await request(app).post('/contatos').send({ nome: '  Isis   Guimarães ', telefone: ISIS.telefone });
    expect(resposta.body.nome).toBe('Isis Guimarães');
  });

  it('CA-01.2 lista todos os campos inválidos', async () => {
    const resposta = await request(app).post('/contatos').send({ nome: 'Jo', telefone: '1' });
    expect(resposta.status).toBe(400);
    expect(resposta.body).toEqual({
      erro: 'Dados inválidos',
      detalhes: [
        { campo: 'nome', mensagem: MENSAGEM_NOME },
        { campo: 'telefone', mensagem: MENSAGEM_TELEFONE },
      ],
    });
  });

  it('CA-01.2 recusa campo ausente', async () => {
    const resposta = await request(app).post('/contatos').send({ nome: ISIS.nome });
    expect(resposta.status).toBe(400);
    expect(resposta.body.detalhes).toEqual([{ campo: 'telefone', mensagem: 'Telefone é obrigatório' }]);
  });

  it('CA-01.2 recusa tipo errado', async () => {
    const resposta = await request(app).post('/contatos').send({ nome: ISIS.nome, telefone: 75999998888 });
    expect(resposta.status).toBe(400);
    expect(resposta.body.detalhes).toEqual([{ campo: 'telefone', mensagem: 'Telefone deve ser texto' }]);
  });

  it('CA-01.3 recusa requisição sem corpo', async () => {
    const resposta = await request(app).post('/contatos');
    expect(resposta.status).toBe(400);
    expect(resposta.body.erro).toBe('Dados inválidos');
    expect(resposta.body.detalhes[0].campo).toBe('');
  });

  it('CA-01.4 responde 400 para JSON malformado', async () => {
    const resposta = await request(app)
      .post('/contatos')
      .set('Content-Type', 'application/json')
      .send('{"nome": "Isis",');
    expect(resposta.status).toBe(400);
    expect(resposta.body).toEqual({ erro: 'JSON malformado' });
  });

  it('não grava nada quando a validação falha', async () => {
    await request(app).post('/contatos').send({ nome: 'Jo', telefone: '1' });
    const lista = await request(app).get('/contatos');
    expect(lista.body).toEqual([]);
  });
});

describe('GET /contatos', () => {
  it('CA-02.1 lista os contatos ordenados por id', async () => {
    const primeiro = await criarContato(ISIS);
    const segundo = await criarContato(ANA);
    const resposta = await request(app).get('/contatos');
    expect(resposta.status).toBe(200);
    expect(resposta.body).toEqual([primeiro, segundo]);
  });

  it('CA-02.2 responde 200 com lista vazia', async () => {
    const resposta = await request(app).get('/contatos');
    expect(resposta.status).toBe(200);
    expect(resposta.body).toEqual([]);
  });
});

describe('PATCH /contatos/:id', () => {
  it('CA-03.1 atualiza e devolve o contato completo', async () => {
    const contato = await criarContato(ISIS);
    const resposta = await request(app).patch(`/contatos/${contato.id}`).send({ nome: 'Ana Luz', telefone: '(75) 3221-8888' });
    expect(resposta.status).toBe(200);
    expect(resposta.body).toEqual({ id: contato.id, nome: 'Ana Luz', telefone: '7532218888' });
  });

  it('CA-03.2 mantém o campo não enviado', async () => {
    const contato = await criarContato(ISIS);
    const resposta = await request(app).patch(`/contatos/${contato.id}`).send({ telefone: '(75) 3221-8888' });
    expect(resposta.status).toBe(200);
    expect(resposta.body).toEqual({ id: contato.id, nome: 'Isis Guimarães', telefone: '7532218888' });
    const lista = await request(app).get('/contatos');
    expect(lista.body).toEqual([resposta.body]);
  });

  it('CA-03.2 mantém o telefone quando só o nome é enviado', async () => {
    const contato = await criarContato(ISIS);
    const resposta = await request(app).patch(`/contatos/${contato.id}`).send({ nome: 'Ana Luz' });
    expect(resposta.body).toEqual({ id: contato.id, nome: 'Ana Luz', telefone: '75999998888' });
  });

  it('CA-03.3 responde 200 com dados idênticos', async () => {
    const contato = await criarContato(ISIS);
    const resposta = await request(app).patch(`/contatos/${contato.id}`).send(ISIS);
    expect(resposta.status).toBe(200);
    expect(resposta.body).toEqual(contato);
  });

  it.each([
    ['corpo vazio', {}],
    ['nome nulo', { nome: null }],
    ['telefone nulo', { telefone: null }],
    ['nome inválido', { nome: 'Maria da Silva' }],
    ['telefone inválido', { telefone: '99999-8888' }],
  ])('CA-03.4 recusa %s', async (_caso, corpo) => {
    const contato = await criarContato(ISIS);
    const resposta = await request(app).patch(`/contatos/${contato.id}`).send(corpo);
    expect(resposta.status).toBe(400);
    expect(resposta.body.erro).toBe('Dados inválidos');
  });

  it('CA-03.4 recusa requisição sem corpo', async () => {
    const contato = await criarContato(ISIS);
    const resposta = await request(app).patch(`/contatos/${contato.id}`);
    expect(resposta.status).toBe(400);
  });

  it('CA-03.5 responde 404 para id inexistente', async () => {
    const resposta = await request(app).patch('/contatos/999').send({ nome: 'Ana Luz' });
    expect(resposta.status).toBe(404);
    expect(resposta.body).toEqual({ erro: 'Contato não encontrado' });
  });

  it.each(['abc', '0', '-1', '1.5'])('CA-03.6 responde 400 para id %p', async (id) => {
    const resposta = await request(app).patch(`/contatos/${id}`).send({ nome: 'Ana Luz' });
    expect(resposta.status).toBe(400);
    expect(resposta.body.detalhes[0].campo).toBe('id');
  });
});

describe('DELETE /contatos/:id', () => {
  it('CA-04.1 exclui e responde 204 sem corpo', async () => {
    const contato = await criarContato(ISIS);
    const resposta = await request(app).delete(`/contatos/${contato.id}`);
    expect(resposta.status).toBe(204);
    expect(resposta.text).toBe('');
    const lista = await request(app).get('/contatos');
    expect(lista.body).toEqual([]);
  });

  it('CA-04.2 responde 404 para id inexistente', async () => {
    const resposta = await request(app).delete('/contatos/999');
    expect(resposta.status).toBe(404);
    expect(resposta.body).toEqual({ erro: 'Contato não encontrado' });
  });

  it('CA-04.2 responde 404 para contato já excluído', async () => {
    const contato = await criarContato(ISIS);
    await request(app).delete(`/contatos/${contato.id}`);
    const resposta = await request(app).delete(`/contatos/${contato.id}`);
    expect(resposta.status).toBe(404);
  });

  it.each(['abc', '0', '-1', '1.5'])('CA-04.3 responde 400 para id %p', async (id) => {
    const resposta = await request(app).delete(`/contatos/${id}`);
    expect(resposta.status).toBe(400);
  });
});

describe('rotas inexistentes', () => {
  it.each([
    ['get', '/'],
    ['get', '/contatos/1'],
    ['put', '/contatos/1'],
    ['post', '/outra'],
  ] as const)('responde 404 em JSON para %s %s', async (metodo, caminho) => {
    const resposta = await request(app)[metodo](caminho);
    expect(resposta.status).toBe(404);
    expect(resposta.body).toEqual({ erro: 'Rota não encontrada' });
  });
});

describe('requisições que o Express recusa', () => {
  it('responde 413 para corpo acima do limite', async () => {
    const resposta = await request(app).post('/contatos').send({ ...ISIS, nome: 'a'.repeat(110_000) });
    expect(resposta.status).toBe(413);
    expect(resposta.body).toEqual({ erro: 'Corpo da requisição muito grande' });
  });

  it.each([
    ['charset não suportado', 415, { 'Content-Type': 'application/json; charset=latin1' }],
    ['compressão não suportada', 415, { 'Content-Type': 'application/json', 'Content-Encoding': 'xyz' }],
    ['gzip inválido', 400, { 'Content-Type': 'application/json', 'Content-Encoding': 'gzip' }],
  ])('recusa %s com %i', async (_caso, status, cabecalhos) => {
    const resposta = await request(app).post('/contatos').set(cabecalhos).send(JSON.stringify(ISIS));
    expect(resposta.status).toBe(status);
    expect(resposta.body).toEqual({ erro: 'Requisição inválida' });
  });

  it('responde 400 para id com codificação de URL inválida', async () => {
    const resposta = await request(app).delete('/contatos/%');
    expect(resposta.status).toBe(400);
    expect(resposta.body).toEqual({ erro: 'Requisição inválida' });
  });
});

describe('falha inesperada', () => {
  it('responde 500 sem expor detalhes internos', async () => {
    const espiaoConsulta = jest.spyOn(pool, 'execute').mockRejectedValueOnce(new Error('SELECT secreto falhou'));
    const espiaoLog = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const resposta = await request(app).get('/contatos');
    expect(resposta.status).toBe(500);
    expect(resposta.body).toEqual({ erro: 'Erro interno do servidor' });
    expect(espiaoLog).toHaveBeenCalled();
    espiaoConsulta.mockRestore();
    espiaoLog.mockRestore();
  });
});
