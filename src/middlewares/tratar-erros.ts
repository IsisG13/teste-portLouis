import { NextFunction, Request, Response } from 'express';
import { ErroAplicacao } from '../erros/erro-aplicacao';

function jsonMalformado(erro: unknown): boolean {
  return erro instanceof SyntaxError && 'type' in erro && erro.type === 'entity.parse.failed';
}

// Erros 4xx que o Express gera antes do controller: corpo grande demais, charset ou compressão não suportados, URL inválida.
function statusDeRequisicaoInvalida(erro: unknown): number | undefined {
  if (!(erro instanceof Error) || !('status' in erro)) return undefined;
  const { status } = erro;
  return typeof status === 'number' && status >= 400 && status < 500 ? status : undefined;
}

export function rotaNaoEncontrada(_req: Request, res: Response): void {
  res.status(404).json({ erro: 'Rota não encontrada' });
}

export function tratarErros(erro: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (erro instanceof ErroAplicacao) {
    res.status(erro.status).json(erro.detalhes ? { erro: erro.message, detalhes: erro.detalhes } : { erro: erro.message });
    return;
  }
  if (jsonMalformado(erro)) {
    res.status(400).json({ erro: 'JSON malformado' });
    return;
  }
  const status = statusDeRequisicaoInvalida(erro);
  if (status !== undefined) {
    res.status(status).json({ erro: status === 413 ? 'Corpo da requisição muito grande' : 'Requisição inválida' });
    return;
  }
  console.error(erro);
  res.status(500).json({ erro: 'Erro interno do servidor' });
}
