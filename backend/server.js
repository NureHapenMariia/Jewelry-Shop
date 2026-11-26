const express = require('express');
const cors = require('cors');
const { poolPromise } = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

const {router: authRouter} = require('./auth');
app.use('/api/auth', authRouter);

app.get('/api/catalog', async (req, res) => {
try {
const pool = await poolPromise;
const result = await pool.request().query('SELECT * FROM Catalog');
res.json(result.recordset);
} catch (err) {
res.status(500).json({ message: err.message });
}
});

app.listen(3000, () => console.log('API: http://localhost:3000'));

app.use('/api/catalog', require('./routes/catalog'));