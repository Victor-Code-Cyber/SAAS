import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import csv from 'csv-parser';
import xlsx from 'xlsx';
import { authenticateToken } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { getDatabase } from '../database/init.js';
import { cleanData, generateQualityReport } from '../services/aiService.js';

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = process.env.UPLOAD_PATH || './uploads';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024 // 10MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.csv', '.xlsx', '.xls'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only CSV and Excel files are allowed.'));
    }
  }
});

// Helper function to parse CSV file
const parseCSV = (filePath) => {
  return new Promise((resolve, reject) => {
    const results = [];
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('end', () => resolve(results))
      .on('error', reject);
  });
};

// Helper function to parse Excel file
const parseExcel = (filePath) => {
  const workbook = xlsx.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  return xlsx.utils.sheet_to_json(worksheet);
};

// Helper function to save data to CSV
const saveToCSV = (data, filePath) => {
  const csvContent = data.map(row => 
    Object.values(row).map(value => `"${value}"`).join(',')
  ).join('\n');
  
  const headers = Object.keys(data[0]).join(',');
  const fullContent = `${headers}\n${csvContent}`;
  
  fs.writeFileSync(filePath, fullContent);
};

// Upload and process dataset
router.post('/upload', authenticateToken, upload.single('file'), asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  const { originalname, filename, path: filePath } = req.file;
  const db = getDatabase();

  try {
    // Parse file based on extension
    let data;
    const ext = path.extname(originalname).toLowerCase();
    
    if (ext === '.csv') {
      data = await parseCSV(filePath);
    } else if (ext === '.xlsx' || ext === '.xls') {
      data = await parseExcel(filePath);
    } else {
      throw new Error('Unsupported file type');
    }

    if (!data || data.length === 0) {
      throw new Error('No data found in file');
    }

    // Save dataset to database
    const result = await db.run(`
      INSERT INTO datasets (user_id, name, original_filename, processed_filename, 
                          row_count, column_count, file_size, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    `, [
      req.user.id,
      req.body.name || originalname,
      originalname,
      filename,
      data.length,
      Object.keys(data[0]).length,
      req.file.size,
      'uploaded'
    ]);

    const datasetId = result.lastID;

    // Save data to JSON file for processing
    const dataFilePath = path.join(process.env.UPLOAD_PATH || './uploads', `${datasetId}-data.json`);
    fs.writeFileSync(dataFilePath, JSON.stringify(data, null, 2));

    res.status(201).json({
      message: 'Dataset uploaded successfully',
      dataset: {
        id: datasetId,
        name: req.body.name || originalname,
        rowCount: data.length,
        columnCount: Object.keys(data[0]).length,
        status: 'uploaded'
      }
    });
  } catch (error) {
    // Clean up uploaded file on error
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    throw error;
  }
}));

// List user datasets
router.get('/datasets', authenticateToken, asyncHandler(async (req, res) => {
  const db = getDatabase();
  const datasets = await db.all(`
    SELECT id, name, original_filename, row_count, column_count, 
           file_size, status, created_at, updated_at
    FROM datasets 
    WHERE user_id = ? 
    ORDER BY created_at DESC
  `, [req.user.id]);

  res.json({ datasets });
}));

// Get dataset details
router.get('/datasets/:id', authenticateToken, asyncHandler(async (req, res) => {
  const { id } = req.params;
  const db = getDatabase();
  
  const dataset = await db.get(`
    SELECT id, name, original_filename, row_count, column_count, 
           file_size, status, created_at, updated_at
    FROM datasets 
    WHERE id = ? AND user_id = ?
  `, [id, req.user.id]);

  if (!dataset) {
    return res.status(404).json({ error: 'Dataset not found' });
  }

  res.json({ dataset });
}));

// Start data cleaning job
router.post('/clean', authenticateToken, asyncHandler(async (req, res) => {
  const { datasetId, options = {} } = req.body;
  const db = getDatabase();

  // Get dataset
  const dataset = await db.get('SELECT * FROM datasets WHERE id = ? AND user_id = ?', [datasetId, req.user.id]);
  if (!dataset) {
    return res.status(404).json({ error: 'Dataset not found' });
  }

  // Load dataset data
  const dataFilePath = path.join(process.env.UPLOAD_PATH || './uploads', `${datasetId}-data.json`);
  if (!fs.existsSync(dataFilePath)) {
    return res.status(404).json({ error: 'Dataset data not found' });
  }

  let data;
  try {
    data = JSON.parse(fs.readFileSync(dataFilePath, 'utf8'));
  } catch (error) {
    console.error('Erreur lors du parsing du fichier de données JSON:', error);
    return res.status(500).json({ error: 'Erreur lors de la lecture des données du dataset' });
  }

  // Create processing job
  const jobResult = await db.run(`
    INSERT INTO processing_jobs (user_id, dataset_id, job_type, status, options, created_at)
    VALUES (?, ?, ?, ?, ?, datetime('now'))
  `, [req.user.id, datasetId, 'cleaning', 'processing', JSON.stringify(options)]);

  const jobId = jobResult.lastID;

  // Process data with AI (async)
  processDataCleaning(jobId, data, options, db).catch(console.error);

  res.status(202).json({
    message: 'Data cleaning job started',
    jobId,
    status: 'processing'
  });
}));

// Check job status
router.get('/jobs/:jobId', authenticateToken, asyncHandler(async (req, res) => {
  const { jobId } = req.params;
  const db = getDatabase();

  const job = await db.get(`
    SELECT j.*, d.name as dataset_name
    FROM processing_jobs j
    JOIN datasets d ON j.dataset_id = d.id
    WHERE j.id = ? AND j.user_id = ?
  `, [jobId, req.user.id]);

  if (!job) {
    return res.status(404).json({ error: 'Job not found' });
  }

  res.json({ job });
}));

// Download cleaned data
router.get('/download/:jobId', authenticateToken, asyncHandler(async (req, res) => {
  const { jobId } = req.params;
  const db = getDatabase();

  const job = await db.get(`
    SELECT j.*, d.name as dataset_name
    FROM processing_jobs j
    JOIN datasets d ON j.dataset_id = d.id
    WHERE j.id = ? AND j.user_id = ?
  `, [jobId, req.user.id]);

  if (!job) {
    return res.status(404).json({ error: 'Job not found' });
  }

  if (job.status !== 'completed') {
    return res.status(400).json({ error: 'Job not completed yet' });
  }

  const resultFilePath = path.join(process.env.UPLOAD_PATH || './uploads', `${jobId}-result.csv`);
  if (!fs.existsSync(resultFilePath)) {
    return res.status(404).json({ error: 'Result file not found' });
  }

  res.download(resultFilePath, `${job.dataset_name}-cleaned.csv`);
}));

// Async function to process data cleaning
async function processDataCleaning(jobId, data, options, db) {
  try {
    // Update job status to processing
    await db.run('UPDATE processing_jobs SET status = ? WHERE id = ?', ['processing', jobId]);

    // Clean data using AI
    const cleaningResult = await cleanData(data, options);

    // Generate quality report
    const qualityReport = await generateQualityReport(cleaningResult.cleanedData);

    // Save cleaned data to CSV
    const resultFilePath = path.join(process.env.UPLOAD_PATH || './uploads', `${jobId}-result.csv`);
    saveToCSV(cleaningResult.cleanedData, resultFilePath);

    // Save processing results
    await db.run(`
      INSERT INTO processing_results (job_id, cleaned_row_count, quality_score, 
                                   duplicates_removed, errors_fixed, processing_time)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [
      jobId,
      cleaningResult.cleanedData.length,
      cleaningResult.qualityScore,
      data.length - cleaningResult.cleanedData.length,
      0, // errors_fixed would be calculated from AI response
      Date.now() // processing_time would be calculated properly
    ]);

    // Update job status to completed
    await db.run(`
      UPDATE processing_jobs 
      SET status = ?, completed_at = datetime('now'), 
          result_summary = ?
      WHERE id = ?
    `, ['completed', JSON.stringify(cleaningResult.summary), jobId]);

  } catch (error) {
    console.error('Data cleaning error:', error);
    
    // Update job status to failed
    await db.run(`
      UPDATE processing_jobs 
      SET status = ?, error_message = ?, completed_at = datetime('now')
      WHERE id = ?
    `, ['failed', error.message, jobId]);
  }
}

export default router; 