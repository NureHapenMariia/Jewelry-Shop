const express = require('express');
const { poolPromise, sql } = require('../db');
const {authRequired, requireRole, optionalAuth } = require('../auth');
const {handleError} = require('../utils.js');

const router = express.Router();

router.post('/', optionalAuth, async (req, res) => {
  try {
    if (req.user && req.user.role !== 'customer')
      return res.status(403).json({ message: 'Менеджер не може створювати замовлення' });
    const { unit_ids, delivery_city, np_branch, contact_name, contact_email, contact_phone } = req.body;
    if (!Array.isArray(unit_ids) || unit_ids.some(id => !Number.isInteger(id)))
      return res.status(400).json({ message: 'Некоректний кошик' });

    const pool = await poolPromise;
    const r = await pool.request()
      .input('unit_ids', sql.VarChar(500), unit_ids.join(','))
      .input('delivery_city', sql.NVarChar(100), delivery_city || null)
      .input('np_branch', sql.NVarChar(20), np_branch || null)
      .input('contact_name', sql.NVarChar(100), contact_name || null)
      .input('contact_email', sql.NVarChar(100), contact_email || null)
      .input('contact_phone', sql.NVarChar(20), contact_phone || null)
      .input('user_id', sql.Int, req.user ? req.user.user_id : null)
      .execute('CreateOrder');
    res.status(201).json(r.recordset[0]);
  } catch (err) { handleError(res, err); }
});

// пошук замовлення гостя: потрібні номер І email
router.post('/track', async (req, res) => {
  try {
    const { order_id, email } = req.body;
    if (!Number.isInteger(Number(order_id)) || !email)
      return res.status(400).json({ message: 'Вкажіть номер замовлення та email' });

    const pool = await poolPromise;
    const o = await pool.request()
      .input('id', sql.Int, Number(order_id))
      .input('email', sql.NVarChar(100), String(email).trim())
      .query(`SELECT order_id, order_date, order_status, total_sum, delivery_city, np_branch,
                     contact_name, contact_email, contact_phone
              FROM Orders WHERE order_id = @id AND contact_email = @email`);
    if (!o.recordset.length)
      return res.status(404).json({ message: 'Замовлення з таким номером і email не знайдено' });

    const items = await pool.request().input('id', sql.Int, Number(order_id)).query(`
      SELECT oi.unit_id, ju.size, j.articul, j.name, oi.price_at_order
      FROM Order_items oi
      JOIN Jewelry_units ju ON oi.unit_id = ju.unit_id
      JOIN Jewelry j ON ju.articul = j.articul
      WHERE oi.order_id = @id`);
    res.json({ ...o.recordset[0], items: items.recordset });
  } catch (err) { handleError(res, err); }
});

// скасування замовлення гостем
router.post('/track/cancel', async (req, res) => {
  try {
    const pool = await poolPromise;
    await pool.request()
      .input('order_id', sql.Int, Number(req.body.order_id))
      .input('email', sql.NVarChar(100), String(req.body.email || '').trim())
      .execute('CancelOrder');
    res.json({ message: 'Замовлення скасовано' });
  } catch (err) { handleError(res, err); }
});

router.use(authRequired);

router.get('/my', requireRole('customer'), async (req, res) => {
  try {
    const pool = await poolPromise;
    const r = await pool.request().input('uid', sql.Int, req.user.user_id).query(`
      SELECT order_id, order_date, order_status, total_sum, delivery_city, np_branch
      FROM Orders WHERE user_id = @uid ORDER BY order_date DESC, order_id DESC`);
    res.json(r.recordset);
  } catch (err) { handleError(res, err); }
});

router.get('/stats', requireRole('manager'), async (req, res) => {
  try {
    const pool = await poolPromise;
    const totals = await pool.request().query(`
      SELECT
        (SELECT COUNT(*) FROM Orders) AS orders_total,
        (SELECT COUNT(*) FROM Jewelry_units WHERE status = 'in_stock') AS in_stock,
        (SELECT COUNT(*) FROM Orders WHERE order_status = 'new') AS new_orders,
        (SELECT ISNULL(SUM(total_sum), 0) FROM Orders
          WHERE order_status NOT IN ('cancelled')) AS turnover`);
    const byCat = await pool.request().query(`
      SELECT c.catalog_name, COUNT(ju.unit_id) AS cnt
      FROM Catalog c
      LEFT JOIN Jewelry j ON j.catalog_id = c.catalog_id
      LEFT JOIN Jewelry_units ju ON ju.articul = j.articul AND ju.status = 'in_stock'
      GROUP BY c.catalog_id, c.catalog_name ORDER BY c.catalog_name`);
    res.json({ ...totals.recordset[0], by_category: byCat.recordset });
  } catch (err) { handleError(res, err); }
});

router.get('/', requireRole('manager'), async (req, res) => {
  try {
    const pool = await poolPromise;
    const r = await pool.request()
        .input('status', sql.NVarChar(20), req.query.status || null)
        .query(`
            SELECT o.order_id, o.order_date, o.order_status, o.total_sum,
                   o.delivery_city, o.np_branch,
                   COALESCE(o.contact_name, u.user_name + ' ' + u.surname) AS customer,
                   COALESCE(o.contact_email, u.email) AS email,
                   COALESCE(o.contact_phone, u.phone) AS phone,
                   CASE WHEN o.user_id IS NULL THEN 1 ELSE 0 END AS is_guest,
                   (SELECT COUNT(*) FROM Order_items WHERE order_id = o.order_id) AS items_count
            FROM Orders o LEFT JOIN Users u ON o.user_id = u.user_id
            WHERE (@status IS NULL OR o.order_status = @status)
            ORDER BY o.order_date DESC, o.order_id DESC`);
    res.json(r.recordset);
    } catch (err) { handleError(res, err); }    
})

router.get('/:id', async (req, res) => {
    try {
        const id = Number(req.params.id);
        const pool = await poolPromise;
        const r = await pool.request().input('id', sql.Int, id).query(`
            SELECT o.*,
                   COALESCE(o.contact_name, u.user_name + ' ' + u.surname) AS customer,
                   COALESCE(o.contact_email, u.email) AS email,
                   COALESCE(o.contact_phone, u.phone) AS phone
            FROM Orders o LEFT JOIN Users u ON o.user_id = u.user_id WHERE o.order_id = @id`);
        
        const order = r.recordset[0];
        if (!order) return res.status(404).json({ message: 'Замовлення не знайдено' });
        if (req.user.role === 'customer' && order.user_id !== req.user.user_id) 
            return res.status(403).json({ message: 'Доступ заборонено' });

        const items = await pool.request().input('id', sql.Int, id).query(` 
            SELECT oi.unit_id, ju.barcode, ju.size, ju.weight, j.articul, j.name,
                   c.catalog_name, a.alloy_name, oi.price_at_order
            FROM Order_items oi
            JOIN Jewelry_units ju ON oi.unit_id = ju.unit_id
            JOIN Jewelry j ON ju.articul = j.articul
            JOIN Catalog c ON j.catalog_id = c.catalog_id
            JOIN Alloys a ON j.alloy_id = a.alloy_id
            WHERE oi.order_id = @id`);
        res.json({ ...order, items: items.recordset });
    } catch (err) { handleError(res, err); }    
})

router.patch('/:id/status', requireRole('manager'), async (req, res) => {
  try {
    const pool = await poolPromise;
    await pool.request()
      .input('order_id', sql.Int, Number(req.params.id))
      .input('manager_id', sql.Int, req.user.user_id)
      .input('status', sql.VarChar(20), req.body.status)
      .execute('UpdateOrderStatus');
    res.json({ message: 'Статус оновлено' });
  } catch (err) { handleError(res, err); }
});

router.post('/:id/cancel', requireRole('customer'), async (req, res) => {
    try {
        const id = Number(req.params.id);
        const pool = await poolPromise;
        const r = await pool.request()
            .input('id', sql.Int, id)
            .input('uid', sql.Int, req.user.user_id)
            .query(`UPDATE Orders SET order_status = 'cancelled'
                    WHERE order_id = @id AND user_id = @uid AND order_status = 'new'`);
        if (r.rowsAffected[0] === 0)
            return res.status(400).json({ message: 'Не вдалося скасувати замовлення' });
        res.json({ message: 'Скасовано' });
    } catch (err) { handleError(res, err); }
});

module.exports = router;