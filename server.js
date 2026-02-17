import 'dotenv/config';
import express from 'express';
import OpenAI from 'openai';
import { getHistory, saveHistory } from './db.js';

// Inicializa o app Express.
const app = express();

// Porta padrão (permite sobrescrever por variável de ambiente).
const PORT = process.env.PORT || 3000;

// Middleware para aceitar JSON no corpo das requisições.
app.use(express.json());

// Garante que a chave da OpenAI exista antes de iniciar as rotas.
if (!process.env.OPENAI_API_KEY) {
  console.error('Erro: defina OPENAI_API_KEY no arquivo .env');
  process.exit(1);
}

// Cliente da OpenAI configurado com chave via variável de ambiente.
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

/**
 * POST /generate
 * Recebe: { prompt }
 * Fluxo:
 * 1) Valida o prompt
 * 2) Chama a OpenAI Chat Completion
 * 3) Salva prompt e resposta no SQLite
 * 4) Retorna a resposta ao cliente
 */
app.post('/generate', async (req, res) => {
  const { prompt } = req.body;

  // Validação básica de entrada.
  if (!prompt || typeof prompt !== 'string') {
    return res.status(400).json({
      error: 'O campo "prompt" é obrigatório e deve ser uma string.'
    });
  }

  try {
    // Chamada ao endpoint de Chat Completion.
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content:
            'Você é o assistente do sistema Luvable AI. Responda de forma clara e útil.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      temperature: 0.7
    });

    // Extrai o texto da primeira resposta retornada pelo modelo.
    const responseText = completion.choices?.[0]?.message?.content?.trim() || '';

    // Salva prompt e resposta no banco.
    saveHistory(prompt, responseText);

    // Retorna para o cliente.
    return res.status(200).json({
      prompt,
      response: responseText
    });
  } catch (error) {
    console.error('Erro ao gerar resposta:', error);

    return res.status(500).json({
      error: 'Falha ao gerar resposta com a OpenAI.'
    });
  }
});

/**
 * GET /history
 * Retorna todo histórico salvo no SQLite.
 */
app.get('/history', (req, res) => {
  try {
    const history = getHistory();
    return res.status(200).json(history);
  } catch (error) {
    console.error('Erro ao buscar histórico:', error);
    return res.status(500).json({
      error: 'Falha ao buscar histórico.'
    });
  }
});

// Rota simples para health check da API.
app.get('/', (req, res) => {
  res.json({ message: 'Luvable AI backend online.' });
});

// Inicializa servidor.
app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
