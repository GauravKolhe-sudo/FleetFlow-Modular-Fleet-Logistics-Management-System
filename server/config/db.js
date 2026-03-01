const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, '../fleetflow.db');
const db = new sqlite3.Database(dbPath);

// Global state to manage transaction stacking (SQLite limitation)
let transactionActive = false;

const conn = {
  execute: (sql, params = []) => {
    return new Promise((resolve, reject) => {
      const trimmedSql = sql.trim();
      const lowerSql = trimmedSql.toLowerCase();

      // Minimal SQL Translation: MySQL NOW() -> SQLite CURRENT_TIMESTAMP
      const sqliteSql = trimmedSql.replace(/NOW\(\)/gi, "CURRENT_TIMESTAMP");

      if (lowerSql.startsWith('select')) {
        db.all(sqliteSql, params, (err, rows) => {
          if (err) {
            console.error('❌ SQLite SELECT Error:', err.message);
            reject(err);
          } else {
            // Return [rows, fields] to match mysql2/promise
            resolve([rows, []]);
          }
        });
      } else {
        db.run(sqliteSql, params, function (err) {
          if (err) {
            console.error('❌ SQLite EXECUTE Error:', err.message, '| SQL:', sqliteSql);
            // Normalize Dup Entry Error
            if (err.message.includes('UNIQUE constraint failed')) {
              err.code = 'ER_DUP_ENTRY';
            }
            reject(err);
          } else {
            // Return [result, fields]
            resolve([{ insertId: this.lastID, affectedRows: this.changes }, []]);
          }
        });
      }
    });
  },
  query: (sql, params = []) => conn.execute(sql, params),

  beginTransaction: async () => {
    if (transactionActive) {
      console.warn('⚠️ Transaction already active. SQLite permits only one. Waiting...');
      // Simple wait-and-retry for 500ms
      await new Promise(r => setTimeout(r, 500));
    }
    transactionActive = true;
    return conn.execute('BEGIN TRANSACTION');
  },
  commit: async () => {
    transactionActive = false;
    return conn.execute('COMMIT');
  },
  rollback: async () => {
    transactionActive = false;
    return conn.execute('ROLLBACK');
  },
  release: () => { } // No-op
};

const pool = {
  ...conn,
  getConnection: async () => conn,
  exec: (sql) => {
    return new Promise((resolve, reject) => {
      db.exec(sql, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }
};

console.log('📂 SQLite Database initialized & hardened at:', dbPath);

module.exports = pool;
