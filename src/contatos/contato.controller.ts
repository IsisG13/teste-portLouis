import { Request, Response } from 'express';
import * as contatoService from './contato.service';
import { validarAtualizacao, validarCriacao, validarId } from './contato.schema';

export async function listar(_req: Request, res: Response): Promise<void> {
  res.status(200).json(await contatoService.listar());
}

export async function criar(req: Request, res: Response): Promise<void> {
  const dados = validarCriacao(req.body);
  res.status(201).json(await contatoService.criar(dados));
}

export async function atualizar(req: Request, res: Response): Promise<void> {
  const id = validarId(req.params.id);
  const dados = validarAtualizacao(req.body);
  res.status(200).json(await contatoService.atualizar(id, dados));
}

export async function excluir(req: Request, res: Response): Promise<void> {
  const id = validarId(req.params.id);
  await contatoService.excluir(id);
  res.status(204).end();
}
