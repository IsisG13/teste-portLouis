import express from 'express';
import { contatoRoutes } from './contatos/contato.routes';
import { rotaNaoEncontrada, tratarErros } from './middlewares/tratar-erros';

export const app = express();

app.disable('x-powered-by');
app.use(express.json());
app.use('/contatos', contatoRoutes);
app.use(rotaNaoEncontrada);
app.use(tratarErros);
