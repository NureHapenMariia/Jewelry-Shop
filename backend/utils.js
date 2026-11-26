function handleError(res, err) {
  if (err.number === 50000) {
    return res.status(400).json({ message: err.message, source: 'database' });
  }
  console.error(err);
  res.status(500).json({ message: 'Помилка сервера' });
}

module.exports = { handleError };