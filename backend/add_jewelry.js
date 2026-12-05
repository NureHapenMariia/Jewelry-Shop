const { poolPromise, sql } = require('./db');
const bcrypt = require('bcryptjs');

// Масив прикрас для додавання
const jewelry = [
  // Каблучки (catalog_id=1)
  { name: 'Каблучка Серце', catalog_id: 1, alloy_id: 1, work_price: 420, description: 'Елегантна каблучка у формі серця з жовтого золота' },
  { name: 'Каблучка Вічність', catalog_id: 1, alloy_id: 2, work_price: 380, description: 'Класична обручка з білого золота з рядом діамантів' },
  { name: 'Каблучка Флорал', catalog_id: 1, alloy_id: 3, work_price: 510, description: 'Квіткові візерунки із платини з дрібними сапфірами' },
  { name: 'Каблучка Мінімал', catalog_id: 1, alloy_id: 1, work_price: 290, description: 'Тонка золота каблучка в мінімалістичному стилі' },
  { name: 'Каблучка Зірка', catalog_id: 1, alloy_id: 2, work_price: 460, description: 'Зіркоподібний дизайн з гравіюванням з білого золота' },

  // Сережки (catalog_id=2)
  { name: 'Сережки Коло', catalog_id: 2, alloy_id: 1, work_price: 350, description: 'Округлі сережки-підвіски з жовтого золота' },
  { name: 'Сережки Метелик', catalog_id: 2, alloy_id: 2, work_price: 490, description: 'Сережки у формі метелика з білого золота та емалі' },
  { name: 'Сережки Лист', catalog_id: 2, alloy_id: 3, work_price: 530, description: 'Платинові сережки у формі листка папороті' },
  { name: 'Сережки Гвоздики', catalog_id: 2, alloy_id: 1, work_price: 240, description: 'Класичні золоті гвоздики з фіанітами' },
  { name: 'Сережки Дощ', catalog_id: 2, alloy_id: 2, work_price: 410, description: 'Довгі підвісні сережки з білого золота у вигляді дощових крапель' },

  // Ланцюжки (catalog_id=3)
  { name: 'Ланцюжок Серпантин', catalog_id: 3, alloy_id: 1, work_price: 320, description: 'Плетіння серпантин з жовтого золота 50 см' },
  { name: 'Ланцюжок Анкер', catalog_id: 3, alloy_id: 2, work_price: 280, description: 'Класичне анкерне плетіння з білого золота 45 см' },
  { name: 'Ланцюжок Снігівниця', catalog_id: 3, alloy_id: 3, work_price: 650, description: 'Платиновий ланцюжок плетіння снігівниця 55 см' },
  { name: 'Ланцюжок Біжутерний', catalog_id: 3, alloy_id: 1, work_price: 210, description: 'Тонкий золотий ланцюжок із замочком-карабіном' },

  // Браслети (catalog_id=4 або 1 якщо 4 нема — перевіримо)
  { name: 'Браслет Фіґаро', catalog_id: 1, alloy_id: 1, work_price: 480, description: 'Масивний браслет плетіння фіґаро з жовтого золота' },
  { name: 'Браслет Теніс', catalog_id: 1, alloy_id: 2, work_price: 720, description: 'Теннісний браслет з білого золота з фіанітами' },
];

(async () => {
  try {
    const pool = await poolPromise;

    // Перевіримо категорії
    const cats = await pool.request().query('SELECT catalog_id, catalog_name FROM Catalog');
    console.log('Categories:', JSON.stringify(cats.recordset));
    const catIds = cats.recordset.map(c => c.catalog_id);
    const maxCat = Math.max(...catIds);

    // Перевіримо сплави
    const alloys = await pool.request().query('SELECT alloy_id, alloy_name FROM Alloys');
    console.log('Alloys:', JSON.stringify(alloys.recordset));
    const alloyIds = alloys.recordset.map(a => a.alloy_id);
    const maxAlloy = Math.max(...alloyIds);

    // Перевіримо поточну кількість
    const cnt = await pool.request().query('SELECT COUNT(*) AS cnt FROM Jewelry');
    console.log('Jewelry before:', cnt.recordset[0].cnt);

    let added = 0;
    for (const j of jewelry) {
      // Нормалізуємо catalog_id та alloy_id під доступні значення
      const catalogId = catIds.includes(j.catalog_id) ? j.catalog_id : catIds[0];
      const alloyId = alloyIds.includes(j.alloy_id) ? j.alloy_id : alloyIds[0];

      // Перевіримо чи вже існує
      const ex = await pool.request()
        .input('name', sql.NVarChar(50), j.name)
        .query('SELECT articul FROM Jewelry WHERE name=@name');
      if (ex.recordset.length) {
        console.log(`  Skip (exists): ${j.name}`);
        continue;
      }

      await pool.request()
        .input('name', sql.NVarChar(50), j.name)
        .input('catalog_id', sql.Int, catalogId)
        .input('alloy_id', sql.Int, alloyId)
        .input('work_price', sql.Decimal(10, 2), j.work_price)
        .input('description', sql.NVarChar(255), j.description)
        .query('INSERT INTO Jewelry (name, catalog_id, alloy_id, work_price, description) VALUES (@name, @catalog_id, @alloy_id, @work_price, @description)');
      console.log(`  Added: ${j.name} (cat=${catalogId}, alloy=${alloyId})`);
      added++;

      // Додамо 2-3 одиниці для кожної прикраси
      const newArticul = await pool.request()
        .input('name', sql.NVarChar(50), j.name)
        .query('SELECT articul FROM Jewelry WHERE name=@name');
      const articul = newArticul.recordset[0].articul;

      const units = [
        { size: 16.5, weight: 3.2 + Math.random() * 2 },
        { size: 17.0, weight: 3.5 + Math.random() * 2 },
        { size: 17.5, weight: 3.8 + Math.random() * 2 },
      ];
      for (const u of units) {
        await pool.request()
          .input('articul', sql.Int, articul)
          .input('size', sql.Decimal(4, 1), u.size)
          .input('weight', sql.Decimal(6, 2), parseFloat(u.weight.toFixed(2)))
          .input('barcode', sql.VarChar(50), `JW${articul}${Math.floor(Math.random()*10000).toString().padStart(4,'0')}`)
          .query("INSERT INTO Jewelry_units (articul, size, weight, barcode, status) VALUES (@articul, @size, @weight, @barcode, 'in_stock')");
      }
      console.log(`    Added 3 units for articul=${articul}`);
    }

    const cnt2 = await pool.request().query('SELECT COUNT(*) AS cnt FROM Jewelry');
    console.log(`\nDone! Added ${added} jewelry. Total now: ${cnt2.recordset[0].cnt}`);

  } catch (e) {
    console.error('ERROR:', e.message);
  }
  process.exit(0);
})();
