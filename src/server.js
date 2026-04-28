import express from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import exifr from 'exifr';
import { initDb, saveDb, getDb } from './db/database.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = 3001;

// 中间件
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(join(__dirname, '../public/uploads')));

// 配置文件上传
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, join(__dirname, '../public/uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1E9)}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const upload = multer({ 
  storage,
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/tiff', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('只支持 JPG/PNG/TIFF/WEBP 格式'));
    }
  },
  limits: { fileSize: 50 * 1024 * 1024 }
});

// 解析EXIF
async function parseExif(filepath) {
  try {
    const exif = await exifr.parse(filepath, {
      pick: ['Make', 'Model', 'ExposureTime', 'FNumber', 'ISO', 'FocalLength',
             'DateTimeOriginal', 'GPSLatitude', 'GPSLongitude', 'ImageWidth', 'ImageHeight']
    });
    return exif || {};
  } catch (error) {
    console.error('EXIF解析失败:', error);
    return {};
  }
}

// 获取照片列表
app.get('/api/photos', (req, res) => {
  try {
    const db = getDb();
    const { category, year, month, search } = req.query;
    let query = 'SELECT * FROM photos WHERE 1=1';
    const params = [];
    
    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }
    if (year) {
      query += ' AND year = ?';
      params.push(parseInt(year));
    }
    if (month) {
      query += ' AND month = ?';
      params.push(parseInt(month));
    }
    if (search) {
      query += ' AND (original_name LIKE ? OR tags LIKE ? OR location_name LIKE ?)';
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm);
    }
    
    query += ' ORDER BY date_taken DESC';
    
    const stmt = db.prepare(query);
    if (params.length > 0) {
      stmt.bind(params);
    }
    
    const photos = [];
    while (stmt.step()) {
      photos.push(stmt.getAsObject());
    }
    stmt.free();
    
    res.json(photos);
  } catch (error) {
    console.error('查询失败:', error);
    res.status(500).json({ error: error.message });
  }
});

// 获取单个照片
app.get('/api/photos/:id', (req, res) => {
  try {
    const db = getDb();
    const stmt = db.prepare('SELECT * FROM photos WHERE id = ?');
    stmt.bind([parseInt(req.params.id)]);
    
    if (stmt.step()) {
      res.json(stmt.getAsObject());
    } else {
      res.status(404).json({ error: '照片不存在' });
    }
    stmt.free();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 上传照片
app.post('/api/photos', upload.array('photos', 20), async (req, res) => {
  try {
    const db = getDb();
    const results = [];
    
    for (const file of req.files) {
      const exif = await parseExif(file.path);
      
      const dateTaken = exif.DateTimeOriginal ? new Date(exif.DateTimeOriginal) : new Date();
      const year = dateTaken.getFullYear();
      const month = dateTaken.getMonth() + 1;
      
      const photoData = {
        filename: file.filename,
        original_name: file.originalname,
        filepath: `/uploads/${file.filename}`,
        make: exif.Make || null,
        model: exif.Model || null,
        exposure_time: exif.ExposureTime ? `1/${Math.round(1/exif.ExposureTime)}` : null,
        f_number: exif.FNumber ? `f/${exif.FNumber}` : null,
        iso: exif.ISO || null,
        focal_length: exif.FocalLength ? `${exif.FocalLength}mm` : null,
        date_taken: dateTaken.toISOString(),
        year,
        month,
        latitude: exif.GPSLatitude || null,
        longitude: exif.GPSLongitude || null,
        width: exif.ImageWidth || null,
        height: exif.ImageHeight || null,
        file_size: file.size
      };
      
      db.run(`
        INSERT INTO photos (filename, original_name, filepath, make, model, exposure_time,
          f_number, iso, focal_length, date_taken, year, month, latitude, longitude, width, height, file_size)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [photoData.filename, photoData.original_name, photoData.filepath, photoData.make, photoData.model,
          photoData.exposure_time, photoData.f_number, photoData.iso, photoData.focal_length, photoData.date_taken,
          photoData.year, photoData.month, photoData.latitude, photoData.longitude, photoData.width,
          photoData.height, photoData.file_size]);
      
      // 获取插入的ID
      const lastId = db.exec('SELECT last_insert_rowid()')[0].values[0][0];
      results.push({ id: lastId, ...photoData });
    }
    
    saveDb();
    res.json({ success: true, photos: results });
  } catch (error) {
    console.error('上传失败:', error);
    res.status(500).json({ error: error.message });
  }
});

// 更新照片分类/标签
app.patch('/api/photos/:id', (req, res) => {
  try {
    const db = getDb();
    const { category, tags, location_name } = req.body;
    const updates = [];
    const params = [];
    
    if (category !== undefined) {
      updates.push('category = ?');
      params.push(category);
    }
    if (tags !== undefined) {
      updates.push('tags = ?');
      params.push(tags);
    }
    if (location_name !== undefined) {
      updates.push('location_name = ?');
      params.push(location_name);
    }
    
    if (updates.length === 0) {
      return res.status(400).json({ error: '没有要更新的字段' });
    }
    
    params.push(parseInt(req.params.id));
    db.run(`UPDATE photos SET ${updates.join(', ')} WHERE id = ?`, params);
    saveDb();
    
    // 返回更新后的数据
    const stmt = db.prepare('SELECT * FROM photos WHERE id = ?');
    stmt.bind([parseInt(req.params.id)]);
    
    if (stmt.step()) {
      res.json(stmt.getAsObject());
    } else {
      res.status(404).json({ error: '照片不存在' });
    }
    stmt.free();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 删除照片
app.delete('/api/photos/:id', (req, res) => {
  try {
    const db = getDb();
    const stmt = db.prepare('SELECT * FROM photos WHERE id = ?');
    stmt.bind([parseInt(req.params.id)]);
    
    if (!stmt.step()) {
      stmt.free();
      return res.status(404).json({ error: '照片不存在' });
    }
    
    const photo = stmt.getAsObject();
    stmt.free();
    
    // 删除文件
    const filepath = join(__dirname, '../public', photo.filepath);
    if (fs.existsSync(filepath)) {
      fs.unlinkSync(filepath);
    }
    
    db.run('DELETE FROM photos WHERE id = ?', [parseInt(req.params.id)]);
    saveDb();
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 统计数据
app.get('/api/stats', (req, res) => {
  try {
    const db = getDb();
    
    const totalResult = db.exec('SELECT COUNT(*) as count FROM photos');
    const totalPhotos = totalResult[0]?.values[0][0] || 0;
    
    const byYearResult = db.exec('SELECT year, COUNT(*) as count FROM photos GROUP BY year ORDER BY year DESC');
    const byYear = byYearResult.map(row => ({ year: row.values[0][0], count: row.values[0][1] }));
    
    const byCategoryResult = db.exec("SELECT category, COUNT(*) as count FROM photos WHERE category IS NOT NULL GROUP BY category");
    const byCategory = byCategoryResult.map(row => ({ category: row.values[0][0], count: row.values[0][1] }));
    
    const byMonthResult = db.exec('SELECT year, month, COUNT(*) as count FROM photos GROUP BY year, month ORDER BY year DESC, month DESC');
    const byMonth = byMonthResult.map(row => ({ year: row.values[0][0], month: row.values[0][1], count: row.values[0][2] }));
    
    res.json({ totalPhotos, byYear, byCategory, byMonth });
  } catch (error) {
    console.error('统计失败:', error);
    res.status(500).json({ error: error.message });
  }
});

// 获取有GPS的照片（用于地图）
app.get('/api/photos/geo', (req, res) => {
  try {
    const db = getDb();
    const stmt = db.prepare('SELECT * FROM photos WHERE latitude IS NOT NULL AND longitude IS NOT NULL');
    
    const photos = [];
    while (stmt.step()) {
      photos.push(stmt.getAsObject());
    }
    stmt.free();
    
    res.json(photos);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 初始化并启动
async function start() {
  await initDb();
  app.listen(PORT, () => {
    console.log(`🚀 服务器运行在 http://localhost:${PORT}`);
  });
}

start().catch(console.error);