import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import csv from 'csv-parser';
import XLSX from 'xlsx';
import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../database/init.js';
import { logActivity } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import * as aiService from '../services/aiService.js';

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'uploads');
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
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 100 * 1024 * 1024 // 100MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.csv', '.xlsx', '.xls'];
    const ext = path.extname(file.originalname).toLowerCase();
    
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Type de fichier non autorisé. Utilisez CSV ou Excel.'), false);
    }
  }
});

// Upload dataset
router.post('/upload', upload.single('file'), asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      error: true,
      message: 'Aucun fichier fourni'
    });
  }

  const { name, description } = req.body;
  const db = getDatabase();
  const userId = req.user.id;

  try {
    // Parse file to get row count and preview
    const filePath = req.file.path;
    const fileExt = path.extname(req.file.originalname).toLowerCase();
    let data = [];
    let rowCount = 0;

    if (fileExt === '.csv') {
      data = await parseCSV(filePath);
    } else {
      data = await parseExcel(filePath);
    }

    rowCount = data.length;
    const preview = data.slice(0, 5);

    // Save dataset to database
    const result = await db.run(`
      INSERT INTO datasets (user_id, name, description, file_path, original_filename, row_count, status)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [userId, name || req.file.originalname, description, filePath, req.file.originalname, rowCount, 'uploaded']);

    const datasetId = result.lastID;

    // Log activity
    await logActivity(userId, 'dataset_uploaded', {
      datasetId,
      filename: req.file.originalname,
      rowCount
    }, req);

    res.status(201).json({
      success: true,
      message: 'Fichier uploadé avec succès',
      dataset: {
        id: datasetId,
        name: name || req.file.originalname,
        description,
        rowCount,
        preview,
        status: 'uploaded'
      }
    });
  } catch (error) {
    // Clean up uploaded file if database operation fails
    if (fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    throw error;
  }
}));

// Get user datasets
router.get('/datasets', asyncHandler(async (req, res) => {
  const db = getDatabase();
  const userId = req.user.id;

  const datasets = await db.all(`
    SELECT id, name, description, original_filename, row_count, status, created_at
    FROM datasets 
    WHERE user_id = ?
    ORDER BY created_at DESC
  `, [userId]);

  res.json({
    success: true,
    datasets
  });
}));

// Get dataset details
router.get('/datasets/:id', asyncHandler(async (req, res) => {
  const db = getDatabase();
  const userId = req.user.id;
  const datasetId = req.params.id;

  const dataset = await db.get(`
    SELECT id, name, description, file_path, original_filename, row_count, status, created_at
    FROM datasets 
    WHERE id = ? AND user_id = ?
  `, [datasetId, userId]);

  if (!dataset) {
    return res.status(404).json({
      error: true,
      message: 'Dataset non trouvé'
    });
  }

  // Get preview data
  let preview = [];
  try {
    const fileExt = path.extname(dataset.original_filename).toLowerCase();
    if (fileExt === '.csv') {
      preview = await parseCSV(dataset.file_path, 10);
    } else {
      preview = await parseExcel(dataset.file_path, 10);
    }
  } catch (error) {
    console.error('Error reading dataset file:', error);
  }

  res.json({
    success: true,
    dataset: {
      ...dataset,
      preview
    }
  });
}));

// Start data cleaning job
router.post('/clean', asyncHandler(async (req, res) => {
  const { datasetId, options } = req.body;
  const db = getDatabase();
  const userId = req.user.id;

  // Verify dataset exists and belongs to user
  const dataset = await db.get(`
    SELECT id, name, file_path, original_filename, row_count
    FROM datasets 
    WHERE id = ? AND user_id = ?
  `, [datasetId, userId]);

  if (!dataset) {
    return res.status(404).json({
      error: true,
      message: 'Dataset non trouvé'
    });
  }

  // Create processing job
  const jobResult = await db.run(`
    INSERT INTO processing_jobs (user_id, dataset_id, job_type, status, options, started_at)
    VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
  `, [userId, datasetId, 'cleaning', 'processing', JSON.stringify(options)]);

  const jobId = jobResult.lastID;

  // Start async processing
  processCleaningJob(jobId, dataset, options, req).catch(error => {
    console.error('Processing job error:', error);
  });

  res.json({
    success: true,
    message: 'Traitement de nettoyage démarré',
    jobId
  });
}));

// Get job status
router.get('/jobs/:jobId', asyncHandler(async (req, res) => {
  const db = getDatabase();
  const userId = req.user.id;
  const jobId = req.params.jobId;

  const job = await db.get(`
    SELECT pj.*, d.name as dataset_name
    FROM processing_jobs pj
    JOIN datasets d ON pj.dataset_id = d.id
    WHERE pj.id = ? AND pj.user_id = ?
  `, [jobId, userId]);

  if (!job) {
    return res.status(404).json({
      error: true,
      message: 'Job non trouvé'
    });
  }

  // Get results if job is completed
  let results = null;
  if (job.status === 'completed') {
    results = await db.get(`
      SELECT * FROM processing_results WHERE job_id = ?
    `, [jobId]);
  }

  res.json({
    success: true,
    job: {
      ...job,
      options: (() => {
        try {
          return JSON.parse(job.options || '{}');
        } catch (error) {
          console.error('Erreur lors du parsing des options JSON:', error);
          return {};
        }
      })(),
      results
    }
  });
}));

// Download cleaned data
router.get('/download/:jobId', asyncHandler(async (req, res) => {
  const db = getDatabase();
  const userId = req.user.id;
  const jobId = req.params.jobId;

  const job = await db.get(`
    SELECT pj.*, d.name as dataset_name, pr.output_file_path
    FROM processing_jobs pj
    JOIN datasets d ON pj.dataset_id = d.id
    LEFT JOIN processing_results pr ON pj.id = pr.job_id
    WHERE pj.id = ? AND pj.user_id = ?
  `, [jobId, userId]);

  if (!job) {
    return res.status(404).json({
      error: true,
      message: 'Job non trouvé'
    });
  }

  if (job.status !== 'completed') {
    return res.status(400).json({
      error: true,
      message: 'Le traitement n\'est pas encore terminé'
    });
  }

  if (!job.output_file_path || !fs.existsSync(job.output_file_path)) {
    return res.status(404).json({
      error: true,
      message: 'Fichier de résultats non trouvé'
    });
  }

  const filename = `cleaned_${job.dataset_name}`;
  res.download(job.output_file_path, filename);
}));

// Helper functions
async function parseCSV(filePath, limit = null) {
  return new Promise((resolve, reject) => {
    const results = [];
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (data) => {
        results.push(data);
        if (limit && results.length >= limit) {
          this.destroy();
        }
      })
      .on('end', () => resolve(results))
      .on('error', reject);
  });
}

async function parseExcel(filePath, limit = null) {
  const workbook = XLSX.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(worksheet);
  
  return limit ? data.slice(0, limit) : data;
}

async function processCleaningJob(jobId, dataset, options, req) {
  const db = getDatabase();
  
  try {
    // Update job status
    await db.run(`
      UPDATE processing_jobs 
      SET status = 'processing', progress = 10
      WHERE id = ?
    `, [jobId]);

    // Read original data
    const fileExt = path.extname(dataset.original_filename).toLowerCase();
    let originalData = [];
    
    if (fileExt === '.csv') {
      originalData = await parseCSV(dataset.file_path);
    } else {
      originalData = await parseExcel(dataset.file_path);
    }

    // Update progress
    await db.run(`
      UPDATE processing_jobs 
      SET progress = 30
      WHERE id = ?
    `, [jobId]);

    // Process with AI
    const cleaningResults = await aiService.cleanData(originalData, options);

    // Update progress
    await db.run(`
      UPDATE processing_jobs 
      SET progress = 70
      WHERE id = ?
    `, [jobId]);

    // Save cleaned data to file
    const outputPath = path.join(process.cwd(), 'uploads', `cleaned_${uuidv4()}.csv`);
    await saveToCSV(cleaningResults.cleanedData, outputPath);

    // Generate quality report
    const qualityReport = await aiService.generateQualityReport(originalData, cleaningResults);

    // Save results to database
    await db.run(`
      INSERT INTO processing_results (
        job_id, original_count, cleaned_count, duplicates_removed, 
        errors_fixed, quality_score, output_file_path, report_data
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      jobId,
      cleaningResults.originalCount,
      cleaningResults.cleanedCount,
      cleaningResults.duplicatesRemoved,
      cleaningResults.errorsFixed,
      cleaningResults.qualityScore,
      outputPath,
      JSON.stringify(qualityReport)
    ]);

    // Update job status
    await db.run(`
      UPDATE processing_jobs 
      SET status = 'completed', progress = 100, completed_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `, [jobId]);

    // Log activity
    await logActivity(req.user.id, 'data_cleaned', {
      jobId,
      datasetId: dataset.id,
      originalCount: cleaningResults.originalCount,
      cleanedCount: cleaningResults.cleanedCount,
      qualityScore: cleaningResults.qualityScore
    }, req);

  } catch (error) {
    console.error('Processing job failed:', error);
    
    // Update job status to failed
    await db.run(`
      UPDATE processing_jobs 
      SET status = 'failed', progress = 0
      WHERE id = ?
    `, [jobId]);
  }
}

async function saveToCSV(data, filePath) {
  return new Promise((resolve, reject) => {
    if (data.length === 0) {
      reject(new Error('No data to save'));
      return;
    }

    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map(row => headers.map(header => `"${row[header] || ''}"`).join(','))
    ].join('\n');

    fs.writeFile(filePath, csvContent, (err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

export default router; 