export interface DetalheErro {
  campo: string;
  mensagem: string;
}

export class ErroAplicacao extends Error {
  readonly status: number;
  readonly detalhes: DetalheErro[] | undefined;

  constructor(status: number, mensagem: string, detalhes?: DetalheErro[]) {
    super(mensagem);
    this.name = 'ErroAplicacao';
    this.status = status;
    this.detalhes = detalhes;
  }

  static dadosInvalidos(detalhes: DetalheErro[]): ErroAplicacao {
    return new ErroAplicacao(400, 'Dados inválidos', detalhes);
  }

  static contatoNaoEncontrado(): ErroAplicacao {
    return new ErroAplicacao(404, 'Contato não encontrado');
  }
}
