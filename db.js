import Database from 'better-sqlite3';

// Cria/abre automaticamente o arquivo de banco SQLite.
// Se ele não existir, será criado na primeira execução.
const db = new Database('luvable_ai.db');

// Cria a tabela de histórico caso ela ainda não exista.
// A tabela guarda: prompt, resposta e data/hora da criação.
db.exec(`
  CREATE TABLE IF NOT EXISTS history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prompt TEXT NOT NULL,
    response TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Prepara instruções SQL para melhorar performance e organização.
const insertHistoryStmt = db.prepare(`
  INSERT INTO history (prompt, response)
  VALUES (?, ?)
`);

const getHistoryStmt = db.prepare(`
  SELECT id, prompt, response, created_at
  FROM history
  ORDER BY id DESC
`);

/**
 * Salva um item de histórico no banco.
 * @param {string} prompt - Prompt enviado pelo usuário.
 * @param {string} response - Resposta gerada pela IA.
 */
export function saveHistory(prompt, response) {
  insertHistoryStmt.run(prompt, response);
}

/**
 * Retorna todo o histórico salvo, do mais recente para o mais antigo.
 * @returns {Array<{id:number,prompt:string,response:string,created_at:string}>}
 */
export function getHistory() {
  return getHistoryStmt.all();
}
