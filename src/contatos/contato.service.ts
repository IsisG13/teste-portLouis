import { ErroAplicacao } from '../erros/erro-aplicacao';
import {
  Contato,
  atualizarContato,
  buscarContatoPorId,
  excluirContato,
  inserirContato,
  listarContatos,
} from './contato.repository';
import { DadosAtualizacao, DadosCriacao } from './contato.schema';

export function listar(): Promise<Contato[]> {
  return listarContatos();
}

export function criar(dados: DadosCriacao): Promise<Contato> {
  return inserirContato(dados);
}

export async function atualizar(id: number, dados: DadosAtualizacao): Promise<Contato> {
  await atualizarContato(id, dados);
  const contato = await buscarContatoPorId(id);
  if (!contato) throw ErroAplicacao.contatoNaoEncontrado();
  return contato;
}

export async function excluir(id: number): Promise<void> {
  const excluido = await excluirContato(id);
  if (!excluido) throw ErroAplicacao.contatoNaoEncontrado();
}
