import {
  MENSAGEM_ATUALIZACAO_VAZIA,
  MENSAGEM_CORPO,
  MENSAGEM_NOME,
  MENSAGEM_NOME_TAMANHO,
  MENSAGEM_TELEFONE,
  validarAtualizacao,
  validarCriacao,
  validarId,
} from '../src/contatos/contato.schema';
import { DetalheErro, ErroAplicacao } from '../src/erros/erro-aplicacao';

const TELEFONE_VALIDO = '75999998888';
const NOME_VALIDO = 'Isis Guimarães';

function detalhesDoErro(validacao: () => unknown): DetalheErro[] {
  try {
    validacao();
  } catch (erro) {
    if (erro instanceof ErroAplicacao) return erro.detalhes ?? [];
    throw erro;
  }
  throw new Error('Validação deveria ter falhado');
}

describe('validação do nome', () => {
  it.each(['Isis Guimarães', 'Ana Luz', "Maria D'Ávila", 'Ana-Lu Souza'])('aceita %p', (nome) => {
    expect(validarCriacao({ nome, telefone: TELEFONE_VALIDO }).nome).toBe(nome);
  });

  it('normaliza espaços e grava o nome limpo', () => {
    expect(validarCriacao({ nome: '  Isis   Guimarães ', telefone: TELEFONE_VALIDO }).nome).toBe('Isis Guimarães');
  });

  it('normaliza para Unicode NFC', () => {
    const decomposto = 'Isis Guimara\u0303es';
    expect(validarCriacao({ nome: decomposto, telefone: TELEFONE_VALIDO }).nome).toBe('Isis Guimarães');
  });

  it.each([
    ['Isis', 'uma palavra'],
    ['Jo Silva', 'palavra com menos de 3 letras'],
    ['Ana Li', 'palavra com menos de 3 letras'],
    ['Maria da Silva', 'palavra com menos de 3 letras'],
    ['Ana 123', 'não são letras'],
    ['Ana S1lva', 'não são letras'],
    ['--- ---', 'não são letras'],
  ])('recusa %p (%s)', (nome) => {
    expect(detalhesDoErro(() => validarCriacao({ nome, telefone: TELEFONE_VALIDO }))).toEqual([
      { campo: 'nome', mensagem: MENSAGEM_NOME },
    ]);
  });

  it('recusa nome com mais de 120 caracteres', () => {
    const nome = `${'A'.repeat(60)} ${'B'.repeat(60)}`;
    expect(detalhesDoErro(() => validarCriacao({ nome, telefone: TELEFONE_VALIDO }))).toEqual([
      { campo: 'nome', mensagem: MENSAGEM_NOME_TAMANHO },
    ]);
  });

  it('aceita nome com exatamente 120 caracteres', () => {
    const nome = `${'A'.repeat(60)} ${'B'.repeat(59)}`;
    expect(validarCriacao({ nome, telefone: TELEFONE_VALIDO }).nome).toBe(nome);
  });
});

describe('validação do telefone', () => {
  it.each([
    ['(75) 99999-8888', '75999998888'],
    ['7532218888', '7532218888'],
  ])('aceita %p e grava %p', (telefone, gravado) => {
    expect(validarCriacao({ nome: NOME_VALIDO, telefone }).telefone).toBe(gravado);
  });

  it.each(['99999-8888', '0599998888', 'abc75999998888'])('recusa %p', (telefone) => {
    expect(detalhesDoErro(() => validarCriacao({ nome: NOME_VALIDO, telefone }))).toEqual([
      { campo: 'telefone', mensagem: MENSAGEM_TELEFONE },
    ]);
  });

  it('recusa telefone enviado como número JSON', () => {
    const detalhes = detalhesDoErro(() => validarCriacao({ nome: NOME_VALIDO, telefone: 75999998888 }));
    expect(detalhes).toEqual([{ campo: 'telefone', mensagem: 'Telefone deve ser texto' }]);
  });
});

describe('validação da criação', () => {
  it('lista todos os campos com problema', () => {
    expect(detalhesDoErro(() => validarCriacao({ nome: 'Jo', telefone: '1' }))).toEqual([
      { campo: 'nome', mensagem: MENSAGEM_NOME },
      { campo: 'telefone', mensagem: MENSAGEM_TELEFONE },
    ]);
  });

  it('informa campos ausentes', () => {
    expect(detalhesDoErro(() => validarCriacao({}))).toEqual([
      { campo: 'nome', mensagem: 'Nome é obrigatório' },
      { campo: 'telefone', mensagem: 'Telefone é obrigatório' },
    ]);
  });

  it.each([undefined, null, [], 'texto'])('recusa corpo %p', (corpo) => {
    expect(detalhesDoErro(() => validarCriacao(corpo))).toEqual([{ campo: '', mensagem: MENSAGEM_CORPO }]);
  });
});

describe('validação da atualização', () => {
  it('aceita só o nome', () => {
    expect(validarAtualizacao({ nome: NOME_VALIDO })).toEqual({ nome: NOME_VALIDO });
  });

  it('aceita só o telefone', () => {
    expect(validarAtualizacao({ telefone: '(75) 3221-8888' })).toEqual({ telefone: '7532218888' });
  });

  it('recusa corpo sem campos', () => {
    expect(detalhesDoErro(() => validarAtualizacao({}))).toEqual([
      { campo: '', mensagem: MENSAGEM_ATUALIZACAO_VAZIA },
    ]);
  });

  it('recusa corpo ausente', () => {
    expect(detalhesDoErro(() => validarAtualizacao(undefined))).toEqual([{ campo: '', mensagem: MENSAGEM_CORPO }]);
  });

  it('recusa campo nulo', () => {
    expect(detalhesDoErro(() => validarAtualizacao({ nome: null }))).toEqual([
      { campo: 'nome', mensagem: 'Nome deve ser texto' },
    ]);
  });
});

describe('validação do id', () => {
  it.each([['1', 1], ['42', 42], ['4294967295', 4294967295]])('aceita %p', (id, esperado) => {
    expect(validarId(id)).toBe(esperado);
  });

  it.each(['abc', '0', '-1', '1.5', '01', '4294967296', ''])('recusa %p', (id) => {
    expect(detalhesDoErro(() => validarId(id))[0]?.campo).toBe('id');
  });
});
