const { poolPromise, sql } = require('./db');
const bcrypt = require('bcryptjs');

(async () => {
  try {
    const pool = await poolPromise;

    // Перевіримо менеджерів
    const managers = await pool.request().query("SELECT user_id, email, role FROM Users WHERE role='manager'");
    console.log('Managers:', JSON.stringify(managers.recordset));

    // Колонки таблиці Users
    const cols = await pool.request().query("SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME='Users' ORDER BY ORDINAL_POSITION");
    console.log('Columns:', cols.recordset.map(r => r.COLUMN_NAME).join(', '));

    // Зразок даних
    const sample = await pool.request().query('SELECT TOP 3 user_id, user_name, surname, email, role FROM Users');
    console.log('Sample users:', JSON.stringify(sample.recordset));

    // Перевіримо Jewelry
    const jew = await pool.request().query('SELECT TOP 5 articul, name, catalog_id, alloy_id FROM Jewelry ORDER BY articul');
    console.log('Jewelry sample:', JSON.stringify(jew.recordset));

    // Кількість прикрас
    const cnt = await pool.request().query('SELECT COUNT(*) AS cnt FROM Jewelry');
    console.log('Total jewelry:', cnt.recordset[0].cnt);

  } catch (e) {
    console.error('ERROR:', e.message);
  }
  process.exit(0);
})();
