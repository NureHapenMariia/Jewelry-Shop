const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { poolPromise, sql } = require('./db');

const router = express.Router();

router.post('/register', async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
        return res.status(400).json({ message: 'Username and password are required' });
    }

    const pool = await poolPromise;
    const exists = await pool.request()
        .input('email', sql.VarChar, email)
        .query('SELECT * FROM Users WHERE email = @email');

    if (exists.recordset.length > 0) {
        return res.status(400).json({ message: 'User already exists' });
    }

    const hash = await bcrypt.hash(password, 10);
    await pool.request()
        .input('username', sql.VarChar, username)
        .input('surname', sql.VarChar(50), surname)
        .input('email', sql.VarChar(100), email)
        .input('hash', sql.VarChar(255), hash)
        .query(`INSERT INTO Users (role, user_name, surname, email, password_hash)
                VALUES ('customer', @user_name, @surname, @email, @hash)`);
    res.status(201).json({ message: 'User registered successfully' });
});

router.post('/login', async (req, res) => {
    const { email, password } = req.body;
    const pool = await poolPromise;
    const result = await pool.request()
        .input('email', sql.VarChar, email)
        .query('SELECT * FROM Users WHERE email = @email');
    const user = result.recordset[0];

    if (!email || !password) {
        return res.status(400).json({ message: 'Email and password are required' });
    }

    if (!user) {
        return res.status(400).json({ message: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
        return res.status(400).json({ message: 'Invalid email or password' });
    }

    const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET, { expiresIn: '1h' });
    res.json({ token });
});

function authRequired(req, res, next) {
    const header = req.headers.authorization || ''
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
        const result = await pool.request().input('id', sql.Int, req.user.id).query('SELECT id, email, role FROM Users WHERE id = @id');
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
    next()
}

module.exports = { router, authRequired, requireRole, optionalAuth };