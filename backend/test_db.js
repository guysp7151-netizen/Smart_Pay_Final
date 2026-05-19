const sqlite3 = require('sqlite3');
const { open } = require('sqlite');

async function checkDB() {
  const db = await open({
    filename: './database.sqlite',
    driver: sqlite3.Database
  });
  
  const users = await db.all('SELECT id, phone, name FROM users');
  console.log('USERS:', users);
  
  const txns = await db.all('SELECT * FROM transactions');
  console.log('TXNS:', txns);
}

checkDB().catch(console.error);
