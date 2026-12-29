import { NextFunction, Request, Response } from 'express';
import { ErroAplicacao } from '../erros/erro-aplicacao';

function jsonMalformado(erro: unknown): boolean {
  return erro instanceof SyntaxError && 'type' in erro && erro.type === 'entity.parse.failed';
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
  console.error(erro);
  res.status(500).json({ erro: 'Erro interno do servidor' });
}
