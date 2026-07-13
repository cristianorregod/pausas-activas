async function query(db, text, params = []) {
  return db.query(text, params);
}

module.exports = { query };
