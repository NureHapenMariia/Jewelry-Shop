const express = require('express');
const { poolPromise, sql } = require('../db');
const { authRequired, requireRole } = require('../auth');
const { handleError } = require('../utils');

const router = express.Router();

router.get('/categories', async (req, res) => {
  try {
    const pool = await poolPromise;
    const r = await pool.request().query('SELECT catalog_id, catalog_name FROM Catalog ORDER BY catalog_name');
    res.json(r.recordset);
  } catch (err) { handleError(res, err); }
});

router.get('/alloys', async (req, res) => {
  try {
    const pool = await poolPromise;
    const r = await pool.request().query('SELECT alloy_id, alloy_name FROM Alloys ORDER BY alloy_name');
    res.json(r.recordset);
  } catch (err) { handleError(res, err); }
});

// каталог з фільтрами: 
router.get('/', async (req, res) => {
  try {
    const { catalog_id, alloy_id, q, sort, available } = req.query;
    const orderBy = {
      price_asc: 'CASE WHEN COUNT(ju.unit_id) = 0 THEN 1 ELSE 0 END, price_from ASC',
      price_desc: 'CASE WHEN COUNT(ju.unit_id) = 0 THEN 1 ELSE 0 END, price_from DESC',
      name: 'j.name ASC'
    }[sort] || 'j.articul ASC';

    const pool = await poolPromise;
    const r = await pool.request()
      .input('catalog_id', sql.Int, catalog_id ? Number(catalog_id) : null)
      .input('alloy_id', sql.Int, alloy_id ? Number(alloy_id) : null)
      .input('q', sql.NVarChar(100), q || null)
      .query(`
        SELECT j.articul, j.name, j.description, j.discount_percent,
               c.catalog_name, a.alloy_name,
               MIN(dbo.CalcUnitPrice(ju.unit_id)) AS price_from,
               MIN(dbo.CalcUnitBasePrice(ju.unit_id)) AS base_from,
               COUNT(ju.unit_id) AS in_stock,
               (SELECT TOP 1 url FROM Jewelry_img WHERE articul = j.articul ORDER BY img_id) AS image
        FROM Jewelry j
        JOIN Catalog c ON j.catalog_id = c.catalog_id
        JOIN Alloys a ON j.alloy_id = a.alloy_id
        LEFT JOIN Jewelry_units ju ON ju.articul = j.articul AND ju.status = 'in_stock'
        WHERE (@catalog_id IS NULL OR j.catalog_id = @catalog_id)
          AND (@alloy_id IS NULL OR j.alloy_id = @alloy_id)
          AND (@q IS NULL OR j.name LIKE N'%' + @q + N'%')
        GROUP BY j.articul, j.name, j.description, j.discount_percent, c.catalog_name, a.alloy_name
        ${available === '1' ? 'HAVING COUNT(ju.unit_id) > 0' : ''}
        ORDER BY ${orderBy}`);
    res.json(r.recordset);
  } catch (err) { handleError(res, err); }
});

// сторінка товару: модель, фото, розміри з кількістю, екземпляри в наявності
router.get('/:articul', async (req, res) => {
  try {
    const articul = Number(req.params.articul);
    const pool = await poolPromise;

    const model = await pool.request().input('a', sql.Int, articul).query(`
      SELECT j.articul, j.name, j.description, j.work_price, j.discount_percent,
             c.catalog_name, a.alloy_name, a.price_per_gram
      FROM Jewelry j
      JOIN Catalog c ON j.catalog_id = c.catalog_id
      JOIN Alloys a ON j.alloy_id = a.alloy_id
      WHERE j.articul = @a`);
    if (!model.recordset.length)
      return res.status(404).json({ message: 'Прикрасу не знайдено' });

    const images = await pool.request().input('a', sql.Int, articul)
      .query('SELECT img_id, url FROM Jewelry_img WHERE articul = @a ORDER BY img_id');

    const sizes = await pool.request().input('a', sql.Int, articul).query(`
      SELECT size, SUM(CASE WHEN status = 'in_stock' THEN 1 ELSE 0 END) AS available
      FROM Jewelry_units WHERE articul = @a
      GROUP BY size ORDER BY size`);

    const units = await pool.request().input('a', sql.Int, articul).query(`
      SELECT unit_id, size, weight, barcode,
             dbo.CalcUnitPrice(unit_id) AS price,
             dbo.CalcUnitBasePrice(unit_id) AS base_price
      FROM Jewelry_units WHERE articul = @a AND status = 'in_stock'
      ORDER BY size, unit_id`);

    res.json({ ...model.recordset[0], images: images.recordset,
               sizes: sizes.recordset, units: units.recordset });
  } catch (err) { handleError(res, err); }
});

// продажі моделі (менеджер)
router.get('/:articul/sales', authRequired, requireRole('manager'), async (req, res) => {
  try {
    const pool = await poolPromise;
    const r = await pool.request().input('a', sql.Int, Number(req.params.articul)).query(`
      SELECT o.order_id, o.order_date, o.order_status,
             COALESCE(o.contact_name, u.user_name + ' ' + u.surname) AS customer,
             ju.unit_id, ju.size, ju.barcode, oi.price_at_order
      FROM Order_items oi
      JOIN Jewelry_units ju ON oi.unit_id = ju.unit_id
      JOIN Orders o ON oi.order_id = o.order_id
      LEFT JOIN Users u ON o.user_id = u.user_id
      WHERE ju.articul = @a
      ORDER BY o.order_date DESC`);
    res.json(r.recordset);
  } catch (err) { handleError(res, err); }
});

module.exports = router;