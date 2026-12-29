import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true });

const porta = z.coerce.number().int().min(1).max(65535);

const envSchema = z.object({
  PORT: porta.default(3000),
  DB_HOST: z.string().min(1).default('127.0.0.1'),
  DB_PORT: porta.default(3307),
  DB_USER: z.string().min(1).default('root'),
  DB_PASSWORD: z.string().default('root'),
  DB_NAME: z
    .string()
    .regex(/^[A-Za-z0-9_]{1,64}$/, 'DB_NAME deve conter apenas letras, números e _')
    .default('agenda'),
});

export type Env = z.infer<typeof envSchema>;

function carregarEnv(): Env {
  const resultado = envSchema.safeParse(process.env);
  if (resultado.success) return resultado.data;
  console.error(`Configuração inválida:\n${z.prettifyError(resultado.error)}`);
  process.exit(1);
}

export const env = carregarEnv();
