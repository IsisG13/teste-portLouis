import { readFile } from 'node:fs/promises';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { env } from './env';

const CAMINHO_SCHEMA = path.resolve(__dirname, '..', '..', 'database', 'schema.sql');

const conexaoBase = {
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  charset: 'utf8mb4',
  allowPublicKeyRetrieval: true,
};

export const pool = mysql.createPool({
  ...conexaoBase,
  database: env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
});

export async function prepararBanco(): Promise<void> {
  const conexao = await mysql.createConnection(conexaoBase);
  try {
    await conexao.query(
      `CREATE DATABASE IF NOT EXISTS \`${env.DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci`,
    );
    await conexao.changeUser({ database: env.DB_NAME });
    await conexao.query(await readFile(CAMINHO_SCHEMA, 'utf8'));
  } finally {
    await conexao.end();
  }
}

export async function encerrarBanco(): Promise<void> {
  await pool.end();
}
