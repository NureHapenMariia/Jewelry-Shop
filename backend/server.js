const express = require('express');
const cors = require('cors');
const app = express();
app.use(cors());
app.use(express.json());

const { router: authRouter } = require('./auth');
app.use('/api/auth', authRouter);
app.use('/api/catalog', require('./routes/catalog'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/stock', require('./routes/stock'));
app.use('/api/functions', require('./routes/functions'));

app.listen(3000, () => console.log('API: http://localhost:3000'));
