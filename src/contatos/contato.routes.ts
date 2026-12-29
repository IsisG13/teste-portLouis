import { Router } from 'express';
import * as contatoController from './contato.controller';

export const contatoRoutes = Router();

contatoRoutes.get('/', contatoController.listar);
contatoRoutes.post('/', contatoController.criar);
contatoRoutes.patch('/:id', contatoController.atualizar);
contatoRoutes.delete('/:id', contatoController.excluir);
