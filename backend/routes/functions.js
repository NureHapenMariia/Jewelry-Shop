const express = require('express');
const { sql, poolPromise } = require('../db');
const { authRequired, requireRole } = require('../auth');
const { handleError } = require('../utils');

const router = express.Router();
router.get('/in-stock/:articul', async (req, res) => {
  try {
    const pool = await poolPromise;
    const r = await pool.request()
      .input('a', sql.Int, Number(req.params.articul))
      .query('SELECT dbo.CountInStockByArticul(@a) AS result');
    res.json(r.recordset[0]);
  } catch (err) { handleError(res, err); }
});

router.get('/top-orders/:articul', authRequired, requireRole('manager'), async (req, res) => {
  try {
    const pool = await poolPromise;
    const r = await pool.request()
      .input('a', sql.Int, Number(req.params.articul))
      .query('SELECT * FROM dbo.GetTopJewOrdersByArticul(@a)');
    res.json(r.recordset);
  } catch (err) { handleError(res, err); }
});

module.exports = router;