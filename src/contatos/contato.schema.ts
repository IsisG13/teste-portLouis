import { z } from 'zod';
import { DetalheErro, ErroAplicacao } from '../erros/erro-aplicacao';

export const MENSAGEM_NOME = 'Nome deve ter ao menos duas palavras, cada uma com pelo menos 3 letras';
export const MENSAGEM_NOME_TAMANHO = 'Nome deve ter no máximo 120 caracteres';
export const MENSAGEM_TELEFONE = 'Telefone deve ter DDD e 8 ou 9 dígitos';
export const MENSAGEM_CORPO = 'Corpo da requisição deve ser um objeto JSON';
export const MENSAGEM_ATUALIZACAO_VAZIA = 'Informe ao menos nome ou telefone';
export const MENSAGEM_ID = 'Id deve ser um número inteiro positivo';

const TAMANHO_MAXIMO_NOME = 120;
const MINIMO_PALAVRAS = 2;
const MINIMO_LETRAS_POR_PALAVRA = 3;
const MAIOR_ID = 4294967295;

const CARACTERES_DE_PALAVRA = /^[\p{L}\p{M}'’-]+$/u;
const LETRA = /\p{L}/gu;
const CARACTERES_DE_TELEFONE = /^[\d\s()-]+$/;
const TELEFONE_COM_DDD = /^[1-9]{2}\d{8,9}$/;
const ID_POSITIVO = /^[1-9]\d*$/;

export function normalizarNome(nome: string): string {
  return nome.normalize('NFC').trim().replace(/\s+/g, ' ');
}

function palavraValida(palavra: string): boolean {
  if (!CARACTERES_DE_PALAVRA.test(palavra)) return false;
  const letras = palavra.match(LETRA) ?? [];
  return letras.length >= MINIMO_LETRAS_POR_PALAVRA;
}

export function nomeValido(nome: string): boolean {
  const palavras = nome.split(' ');
  if (palavras.length < MINIMO_PALAVRAS) return false;
  return palavras.every(palavraValida);
}

export function apenasDigitos(telefone: string): string {
  return telefone.replace(/\D/g, '');
}

export function telefoneValido(telefone: string): boolean {
  if (!CARACTERES_DE_TELEFONE.test(telefone)) return false;
  return TELEFONE_COM_DDD.test(apenasDigitos(telefone));
}

function mensagemDeTipo(campo: string) {
  return (issue: { input: unknown }) =>
    issue.input === undefined ? `${campo} é obrigatório` : `${campo} deve ser texto`;
}

const nomeSchema = z
  .string({ error: mensagemDeTipo('Nome') })
  .transform(normalizarNome)
  .pipe(
    z
      .string()
      .max(TAMANHO_MAXIMO_NOME, MENSAGEM_NOME_TAMANHO)
      .refine(nomeValido, MENSAGEM_NOME),
  );

const telefoneSchema = z
  .string({ error: mensagemDeTipo('Telefone') })
  .refine(telefoneValido, MENSAGEM_TELEFONE)
  .transform(apenasDigitos);

export const criarContatoSchema = z.object(
  { nome: nomeSchema, telefone: telefoneSchema },
  { error: MENSAGEM_CORPO },
);

export const atualizarContatoSchema = z
  .object(
    { nome: nomeSchema.optional(), telefone: telefoneSchema.optional() },
    { error: MENSAGEM_CORPO },
  )
  .refine((dados) => dados.nome !== undefined || dados.telefone !== undefined, {
    message: MENSAGEM_ATUALIZACAO_VAZIA,
  });

export const idSchema = z
  .string({ error: MENSAGEM_ID })
  .regex(ID_POSITIVO, MENSAGEM_ID)
  .transform(Number)
  .refine((id) => id <= MAIOR_ID, MENSAGEM_ID);

export type DadosCriacao = z.infer<typeof criarContatoSchema>;
export type DadosAtualizacao = z.infer<typeof atualizarContatoSchema>;

function paraDetalhes(erro: z.ZodError, campoPadrao: string): DetalheErro[] {
  return erro.issues.map((issue) => ({
    campo: issue.path.length > 0 ? issue.path.join('.') : campoPadrao,
    mensagem: issue.message,
  }));
}

function validar<T extends z.ZodType>(schema: T, dados: unknown, campoPadrao: string): z.output<T> {
  const resultado = schema.safeParse(dados);
  if (!resultado.success) throw ErroAplicacao.dadosInvalidos(paraDetalhes(resultado.error, campoPadrao));
  return resultado.data;
}

export function validarCriacao(dados: unknown): DadosCriacao {
  return validar(criarContatoSchema, dados, '');
}

export function validarAtualizacao(dados: unknown): DadosAtualizacao {
  return validar(atualizarContatoSchema, dados, '');
}

export function validarId(id: unknown): number {
  return validar(idSchema, id, 'id');
}
