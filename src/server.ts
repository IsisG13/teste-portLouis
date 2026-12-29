import { app } from './app';
import { encerrarBanco, prepararBanco } from './config/database';
import { env } from './config/env';

function encerrarComFalha(mensagem: string, erro: unknown): never {
  console.error(mensagem, erro);
  process.exit(1);
}

async function iniciar(): Promise<void> {
  await prepararBanco();
  const servidor = app.listen(env.PORT, (erro) => {
    if (erro) encerrarComFalha('Não foi possível abrir a porta:', erro);
    console.log(`API ouvindo na porta ${env.PORT}`);
  });

  const desligar = () => {
    servidor.close(() => {
      encerrarBanco().finally(() => process.exit(0));
    });
  };
  process.on('SIGTERM', desligar);
  process.on('SIGINT', desligar);
}

iniciar().catch((erro: unknown) => encerrarComFalha('Falha ao iniciar a API:', erro));
