import pool, { initDb } from './db.js';

await initDb();

const users = await pool.query('SELECT id, name, email, role, is_active FROM users ORDER BY id');
const pockets = await pool.query('SELECT id, name, color, budget_limit FROM pockets ORDER BY id');

console.log('\n=== Users บน Neon PostgreSQL ===');
console.table(users.rows);

console.log('\n=== Pockets บน Neon PostgreSQL ===');
console.table(pockets.rows);

await pool.end();
