
import 'dotenv/config';
import bcrypt from 'bcrypt';
import database from './database';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

const SALT_ROUNDS = 10;

// Solicita uma senha sem exibi-la no terminal.
function askPassword(): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!input.isTTY) {
      reject(new Error('Execute pelo terminal interativo do VS Code.'));
      return;
    }

    output.write('Senha (mínimo 8 caracteres): ');
    input.setRawMode(true);
    input.resume();
    input.setEncoding('utf8');

    let password = '';

    const onData = (key: string) => {
      if (key === '\u0003') {
        input.setRawMode(false);
        input.pause();
        input.removeListener('data', onData);
        output.write('\n');
        reject(new Error('Operação cancelada.'));
        return;
      }

      if (key === '\r' || key === '\n') {
        input.setRawMode(false);
        input.pause();
        input.removeListener('data', onData);
        output.write('\n');
        resolve(password);
        return;
      }

      if (key === '\u007f' || key === '\b') {
        password = password.slice(0, -1);
        return;
      }

      if (key >= ' ') {
        password += key;
      }
    };

    input.on('data', onData);
  });
}

async function createAdmin() {
  let terminal: ReturnType<typeof readline.createInterface> | undefined;

  try {
    terminal = readline.createInterface({ input, output });

    console.log('\n=== CRIAR ADMINISTRADOR DO AQUIETAR ===\n');

    const firstName = (await terminal.question('Nome: ')).trim();
    const lastName = (await terminal.question('Sobrenome: ')).trim();
    const username = (await terminal.question('Username: '))
      .trim()
      .toLowerCase();
    const email = (await terminal.question('E-mail: '))
      .trim()
      .toLowerCase();

    terminal.close();
    terminal = undefined;

    const password = await askPassword();

    if (!firstName || !lastName || !username || !email) {
      console.error('Todos os campos são obrigatórios.');
      process.exitCode = 1;
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      console.error('E-mail inválido.');
      process.exitCode = 1;
      return;
    }

    if (password.length < 8) {
      console.error('A senha deve ter pelo menos 8 caracteres.');
      process.exitCode = 1;
      return;
    }

    const existingUser = database.prepare(`
      SELECT id FROM users
      WHERE username = ? COLLATE NOCASE
         OR email = ? COLLATE NOCASE
    `).get(username, email);

    if (existingUser) {
      console.error('Username ou e-mail já cadastrado. Nenhuma alteração foi feita.');
      process.exitCode = 1;
      return;
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    database.prepare(`
      INSERT INTO users (
        first_name,
        last_name,
        username,
        email,
        password_hash,
        role
      )
      VALUES (?, ?, ?, ?, ?, 'admin')
    `).run(firstName, lastName, username, email, passwordHash);

    console.log('\nAdministrador criado com sucesso!');
    console.log(`Nome: ${firstName} ${lastName}`);
    console.log(`Username: ${username}`);
    console.log(`E-mail: ${email}`);
    console.log('Permissão: admin');

  } catch (error) {
    console.error('\nErro ao criar administrador:', error);
    process.exitCode = 1;
  } finally {
    terminal?.close();
    await database.close();
  }
}

createAdmin();
