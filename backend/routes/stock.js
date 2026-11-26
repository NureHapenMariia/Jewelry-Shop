const express = require('express');
const { sql, poolPromise } = require('../db');
const { authRequired, requireRole } = require('../auth');
const { handleError } = require('../utils');

const router = express.Router();
router.use(authRequired, requireRole('manager'));

router.get('/', async (req, res) => {
  try {
    const pool = await poolPromise;
    const r = await pool.request()
      .input('status', sql.VarChar(20), req.query.status || null)
      .query(`
        SELECT ju.unit_id, j.articul, j.name, c.catalog_name, a.alloy_name,
               ju.barcode, ju.size, ju.weight, ju.status,
               dbo.CalcUnitPrice(ju.unit_id) AS price
        FROM Jewelry_units ju
        JOIN Jewelry j ON ju.articul = j.articul
        JOIN Catalog c ON j.catalog_id = c.catalog_id
        JOIN Alloys a ON j.alloy_id = a.alloy_id
        WHERE (@status IS NULL OR ju.status = @status)
        ORDER BY j.articul, ju.size`);
    res.json(r.recordset);
  } catch (err) { handleError(res, err); }
});

router.get('/models', async (req, res) => {
  try {
    const pool = await poolPromise;
    const r = await pool.request().query(`
      SELECT j.articul, j.name, j.description, j.work_price, j.catalog_id, j.alloy_id,
             c.catalog_name, a.alloy_name,
             (SELECT COUNT(*) FROM Jewelry_units WHERE articul = j.articul AND status = 'in_stock') AS in_stock
      FROM Jewelry j
      JOIN Catalog c ON j.catalog_id = c.catalog_id
      JOIN Alloys a ON j.alloy_id = a.alloy_id
      ORDER BY j.articul`);
    res.json(r.recordset);
  } catch (err) { handleError(res, err); }
});

function jewelryInputs(request, b) {
  return request
    .input('name', sql.NVarChar(50), b.name)
    .input('catalog_id', sql.Int, b.catalog_id)
    .input('alloy_id', sql.Int, b.alloy_id)
    .input('work_price', sql.Decimal(10, 2), b.work_price)
    .input('description', sql.NVarChar(255), b.description || null);
}

router.post('/jewelry', async (req, res) => {
  try {
    const pool = await poolPromise;
    const r = await jewelryInputs(pool.request(), req.body).execute('AddJewelry');
    res.status(201).json(r.recordset[0]);
  } catch (err) { handleError(res, err); }
});

router.put('/jewelry/:articul', async (req, res) => {
  try {
    const pool = await poolPromise;
    await jewelryInputs(pool.request(), req.body)
      .input('articul', sql.Int, Number(req.params.articul))
      .execute('UpdateJewelry');
    res.json({ message: 'Збережено' });
  } catch (err) { handleError(res, err); }
});

router.delete('/jewelry/:articul', async (req, res) => {
  try {
    const pool = await poolPromise;
    await pool.request()
      .input('articul', sql.Int, Number(req.params.articul))
      .execute('DeleteJewelry');
    res.json({ message: 'Видалено' });
  } catch (err) { handleError(res, err); }
});

router.post('/units', async (req, res) => {
  try {
    const { articul, size, weight, barcode } = req.body;
    const pool = await poolPromise;
    const r = await pool.request()
      .input('articul', sql.Int, articul)
      .input('size', sql.Decimal(4, 1), size ?? null)
      .input('weight', sql.Decimal(6, 2), weight)
      .input('barcode', sql.VarChar(50), barcode || null)
      .execute('AddUnit');
    res.status(201).json(r.recordset[0]);
  } catch (err) { handleError(res, err); }
});


router.post('/discount', async (req, res) => {
  try {
    const pool = await poolPromise;
    const r = await pool.request()
      .input('catalog_id', sql.Int, req.body.catalog_id)
      .input('percent', sql.Decimal(5, 2), req.body.percent)
      .execute('DecreasePriceByCatalog');
    res.json({ message: 'Знижку застосовано', updated: r.recordset[0].updated });
  } catch (err) { handleError(res, err); }
});

module.exports = router;