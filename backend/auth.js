const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { poolPromise, sql } = require('./db');

const router = express.Router();

router.post('/register', async (req, res) => {
    try {
        const { user_name, surname, phone, email, password } = req.body;
        if (!email || !password || !user_name || !surname)
            return res.status(400).json({ message: 'Заповніть усі обовʼязкові поля' });

        const pool = await poolPromise;
        const exists = await pool.request()
            .input('email', sql.VarChar(100), email)
            .query('SELECT user_id FROM Users WHERE email = @email');
        if (exists.recordset.length > 0)
            return res.status(400).json({ message: 'Користувач з таким email вже існує' });

        const hash = await bcrypt.hash(password, 10);
        await pool.request()
            .input('user_name', sql.NVarChar(50), user_name)
            .input('surname', sql.NVarChar(50), surname)
            .input('email', sql.VarChar(100), email)
            .input('phone', sql.VarChar(20), phone || null)
            .input('hash', sql.VarChar(255), hash)
            .query(`INSERT INTO Users (role, user_name, surname, email, phone, password_hash)
                    VALUES ('customer', @user_name, @surname, @email, @phone, @hash)`);

        const linked = await pool.request()
            .input('email', sql.NVarChar(100), email.trim())
            .query(`UPDATE Orders
                    SET user_id = (SELECT user_id FROM Users WHERE email = @email)
                    WHERE user_id IS NULL AND contact_email = @email`);

        res.status(201).json({ message: 'Акаунт створено', linked: linked.rowsAffected[0] });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: err.message });
    }
});

router.post('/login', async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password)
        return res.status(400).json({ message: 'Email and password are required' });

    const pool = await poolPromise;
    const result = await pool.request()
        .input('email', sql.VarChar, email)
        .query('SELECT * FROM Users WHERE email = @email');
    const user = result.recordset[0];

    if (!user)
        return res.status(400).json({ message: 'Невірний email або пароль' });

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch)
        return res.status(400).json({ message: 'Невірний email або пароль' });

    const token = jwt.sign(
        { user_id: user.user_id, email: user.email, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: '8h' }
    );
    res.json({ token, role: user.role, name: user.user_name + ' ' + user.surname });
});

function authRequired(req, res, next) {
    const header = req.headers.authorization || '';
    const token = header.replace('Bearer ', '');
    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        next();
    } catch(err) {
        res.status(401).json({ message: 'Unauthorized' });
    }
}

router.get('/me', authRequired, async (req, res) => {
    try {
        const pool = await poolPromise;
        const result = await pool.request()
            .input('id', sql.Int, req.user.user_id)
            .query('SELECT user_id, user_name, surname, email, role, phone FROM Users WHERE user_id = @id');
        res.json(result.recordset[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: err.message });
    }
});

function requireRole(role) {
    return (req, res, next) => {
        if (req.user.role != role) {
            return res.status(403).json({ message: 'Forbidden' });
        }
        next();
    };
}

function optionalAuth(req, res, next) {
    const token = (req.headers.authorization || '').replace('Bearer ', '');
    if (token) {
        try {
            req.user = jwt.verify(token, process.env.JWT_SECRET);
        } catch {
            return res.status(401).json({ message: 'Сесія завершилась, увійдіть знову' });
        }
    }
    next();
}

module.exports = { router, authRequired, requireRole, optionalAuth };
