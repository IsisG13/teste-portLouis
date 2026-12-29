import { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { pool } from '../config/database';
import { DadosAtualizacao, DadosCriacao } from './contato.schema';

export interface Contato {
  id: number;
  nome: string;
  telefone: string;
}

type LinhaContato = Contato & RowDataPacket;

export async function listarContatos(): Promise<Contato[]> {
  const [linhas] = await pool.execute<LinhaContato[]>('SELECT id, nome, telefone FROM contatos ORDER BY id');
  return linhas.map(paraContato);
}

export async function buscarContatoPorId(id: number): Promise<Contato | undefined> {
  const [linhas] = await pool.execute<LinhaContato[]>('SELECT id, nome, telefone FROM contatos WHERE id = ?', [id]);
  const linha = linhas[0];
  if (!linha) return undefined;
  return paraContato(linha);
}

export async function inserirContato(dados: DadosCriacao): Promise<Contato> {
  const [resultado] = await pool.execute<ResultSetHeader>(
    'INSERT INTO contatos (nome, telefone) VALUES (?, ?)',
    [dados.nome, dados.telefone],
  );
  return { id: resultado.insertId, nome: dados.nome, telefone: dados.telefone };
}

export async function atualizarContato(id: number, dados: DadosAtualizacao): Promise<void> {
  await pool.execute(
    'UPDATE contatos SET nome = COALESCE(?, nome), telefone = COALESCE(?, telefone) WHERE id = ?',
    [dados.nome ?? null, dados.telefone ?? null, id],
  );
}

export async function excluirContato(id: number): Promise<boolean> {
  const [resultado] = await pool.execute<ResultSetHeader>('DELETE FROM contatos WHERE id = ?', [id]);
  return resultado.affectedRows > 0;
}

function paraContato(linha: LinhaContato): Contato {
  return { id: linha.id, nome: linha.nome, telefone: linha.telefone };
}
