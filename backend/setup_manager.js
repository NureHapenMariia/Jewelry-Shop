const { poolPromise, sql } = require('./db');
const bcrypt = require('bcryptjs');

(async () => {
  try {
    const pool = await poolPromise;

    // Перевіримо хеш менеджера
    const r = await pool.request()
      .input('email', sql.VarChar, 'olena.k@shop.com')
      .query('SELECT user_id, user_name, surname, email, role, password_hash FROM Users WHERE email=@email');
    
    const user = r.recordset[0];
    console.log('User:', { user_id: user.user_id, name: user.user_name, role: user.role });
    console.log('Hash:', user.password_hash ? user.password_hash.substring(0, 20) + '...' : 'NULL/EMPTY');
    
    // Спробуємо перевірити пароль
    if (user.password_hash) {
      const test = await bcrypt.compare('admin123', user.password_hash);
      console.log('Password "admin123" matches:', test);
      const test2 = await bcrypt.compare('password123', user.password_hash);
      console.log('Password "password123" matches:', test2);
      const test3 = await bcrypt.compare('1234', user.password_hash);
      console.log('Password "1234" matches:', test3);
    } else {
      console.log('No password hash — need to set one!');
    }

    // Скинемо пароль менеджера на "manager123"
    const newHash = await bcrypt.hash('manager123', 10);
    await pool.request()
      .input('hash', sql.VarChar(255), newHash)
      .input('email', sql.VarChar, 'olena.k@shop.com')
      .query('UPDATE Users SET password_hash=@hash WHERE email=@email');
    console.log('\nPassword reset to "manager123" for olena.k@shop.com ✓');

    // Також скинемо для lily@shop.com  
    await pool.request()
      .input('hash', sql.VarChar(255), newHash)
      .input('email', sql.VarChar, 'lily@shop.com')
      .query('UPDATE Users SET password_hash=@hash WHERE email=@email');
    console.log('Password reset to "manager123" for lily@shop.com ✓');

    // Також створимо нового менеджера
    const newManagerHash = await bcrypt.hash('admin123', 10);
    const exists = await pool.request()
      .input('email', sql.VarChar, 'admin@shop.com')
      .query('SELECT user_id FROM Users WHERE email=@email');
    
    if (!exists.recordset.length) {
      await pool.request()
        .input('user_name', sql.NVarChar(50), 'Адміністратор')
        .input('surname', sql.NVarChar(50), 'Менеджер')
        .input('email', sql.VarChar(100), 'admin@shop.com')
        .input('phone', sql.VarChar(20), '+380991234567')
        .input('hash', sql.VarChar(255), newManagerHash)
        .query("INSERT INTO Users (role, user_name, surname, email, phone, password_hash) VALUES ('manager', @user_name, @surname, @email, @phone, @hash)");
      console.log('New manager created: admin@shop.com / admin123 ✓');
    } else {
      await pool.request()
        .input('hash', sql.VarChar(255), newManagerHash)
        .input('email', sql.VarChar, 'admin@shop.com')
        .query('UPDATE Users SET password_hash=@hash, role=\'manager\' WHERE email=@email');
      console.log('Manager admin@shop.com updated ✓');
    }

  } catch (e) {
    console.error('ERROR:', e.message);
  }
  process.exit(0);
})();
