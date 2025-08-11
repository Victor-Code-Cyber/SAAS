import express from 'express';
import { body, validationResult } from 'express-validator';
import { authenticateToken } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { getDatabase } from '../database/init.js';
import { enrichData, scoreProspects, validateEmail, extractCompanyInfo } from '../services/aiService.js';
import enrichmentService from '../services/enrichmentService.js';
import fs from 'fs';
import path from 'path';
import multer from 'multer';

const router = express.Router();

// Configuration multer pour l'upload de fichiers
const upload = multer({
  dest: 'uploads/',
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB max
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Seuls les fichiers CSV sont acceptés'), false);
    }
  }
});

// ===== NOUVELLES ROUTES POUR L'API ENTREPRISE =====

// Valider un fichier CSV avant enrichissement (sans auth pour les tests)
router.post('/validate-csv', upload.single('file'), asyncHandler(async (req, res) => {
  console.log('🔍 Validation CSV - Fichier reçu:', req.file);
  
  if (!req.file) {
    return res.status(400).json({ error: 'Aucun fichier fourni' });
  }

  try {
    // Validation simplifiée - juste vérifier que le fichier existe
    const fs = await import('fs');
    if (!fs.existsSync(req.file.path)) {
      return res.status(400).json({ error: 'Fichier non trouvé sur le serveur' });
    }

    // Lire le contenu du fichier pour vérifier qu'il s'agit d'un CSV
    const content = fs.readFileSync(req.file.path, 'utf8');
    const lines = content.split('\n');
    const headers = lines[0].split(',');

    console.log('📋 Headers détectés:', headers);

    res.json({
      valid: true,
      rowCount: lines.length - 1,
      headers: headers,
      message: 'Fichier CSV valide'
    });
  } catch (error) {
    console.error('❌ Erreur de validation:', error);
    res.status(500).json({ error: 'Erreur lors de la validation du fichier', details: error.message });
  }
}));

// Démarrer un job d'enrichissement avec l'API Entreprise (sans auth pour les tests)
router.post('/start-entreprise', upload.single('file'), [
  body('companyColumn').optional().isString(),
  body('sirenColumn').optional().isString(),
  body('batchSize').optional().isInt({ min: 1, max: 50 }),
  body('delayBetweenBatches').optional().isInt({ min: 1000, max: 10000 })
], asyncHandler(async (req, res) => {
  console.log('🚀 Démarrage enrichissement - Fichier reçu:', req.file);
  console.log('📋 Body reçu:', req.body);
  
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.log('❌ Erreurs de validation:', errors.array());
    return res.status(400).json({ error: 'Validation failed', details: errors.array() });
  }

  if (!req.file) {
    console.log('❌ Aucun fichier reçu');
    return res.status(400).json({ error: 'Aucun fichier CSV fourni' });
  }

  const {
    companyColumn = 'nom_entreprise',
    sirenColumn = 'siren',
    batchSize = 10,
    delayBetweenBatches = 2000
  } = req.body;

  const db = await getDatabase();

  // Créer un job d'enrichissement (sans user_id pour les tests)
  const jobResult = await db.run(`
    INSERT INTO enrichment_jobs (user_id, dataset_id, enrichment_type, status, 
                                fields, options, created_at)
    VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
  `, [
    1, // User ID temporaire pour les tests
    null, // Pas de dataset_id pour l'enrichissement direct
    'entreprise_api',
    'processing',
    JSON.stringify({ companyColumn, sirenColumn }),
    JSON.stringify({ batchSize, delayBetweenBatches })
  ]);

  const jobId = jobResult.lastID;

  // Générer le nom du fichier de sortie
  const outputFileName = `enriched_${jobId}_${Date.now()}.csv`;
  const outputFilePath = path.join(process.env.UPLOAD_PATH || './uploads', outputFileName);

  // Mettre à jour le job avec le nom du fichier de sortie
  await db.run(`
    UPDATE enrichment_jobs 
    SET options = ? 
    WHERE id = ?
  `, [JSON.stringify({ 
    batchSize, 
    delayBetweenBatches,
    outputFileName,
    outputFilePath
  }), jobId]);

  // Traiter l'enrichissement en arrière-plan
  processEntrepriseEnrichment(jobId, req.file.path, outputFilePath, {
    companyColumn,
    sirenColumn,
    batchSize,
    delayBetweenBatches
  }, db).catch(console.error);

  res.status(202).json({
    message: 'Job d\'enrichissement démarré',
    jobId,
    status: 'processing',
    outputFileName
  });
}));

// Tester l'API Entreprise avec une recherche simple (sans auth pour les tests)
router.post('/test-entreprise', [
  body('searchTerm').notEmpty().isString()
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: 'Validation failed', details: errors.array() });
  }

  const { searchTerm } = req.body;

  try {
    const companyData = await enrichmentService.searchCompany(searchTerm);
    res.json({
      success: true,
      data: companyData,
      searchTerm
    });
  } catch (error) {
    res.status(500).json({ 
      error: 'Erreur lors de la recherche',
      message: error.message 
    });
  }
}));

// Obtenir les statistiques d'un job d'enrichissement (sans auth pour les tests)
router.get('/job/:jobId/stats', asyncHandler(async (req, res) => {
  const { jobId } = req.params;
  const db = await getDatabase();

  const job = await db.get(`
    SELECT * FROM enrichment_jobs 
    WHERE id = ?
  `, [jobId]);

  if (!job) {
    return res.status(404).json({ error: 'Job non trouvé' });
  }

  // Si le job est terminé, lire les statistiques du fichier de sortie
  if (job.status === 'completed' && job.results) {
    try {
      const results = JSON.parse(job.results);
      res.json({
        jobId,
        status: job.status,
        stats: results,
        completedAt: job.completed_at
      });
    } catch (error) {
      console.error('Erreur lors du parsing des résultats JSON:', error);
      // Si le parsing JSON échoue, retourner les résultats bruts
      res.json({
        jobId,
        status: job.status,
        stats: { rawResults: job.results },
        completedAt: job.completed_at,
        error: 'Erreur lors du parsing des résultats JSON'
      });
    }
  } else {
    res.json({
      jobId,
      status: job.status,
      createdAt: job.created_at
    });
  }
}));

// Obtenir les détails d'un job d'enrichissement (sans auth pour les tests)
router.get('/job/:jobId/details', asyncHandler(async (req, res) => {
  const { jobId } = req.params;
  const db = await getDatabase();

  const job = await db.get(`
    SELECT * FROM enrichment_jobs 
    WHERE id = ?
  `, [jobId]);

  if (!job) {
    return res.status(404).json({ error: 'Job non trouvé' });
  }

  // Récupérer les options parsées
  let options = {};
  if (job.options) {
    try {
      options = JSON.parse(job.options);
    } catch (error) {
      console.error('Erreur lors du parsing des options:', error);
    }
  }

  // Récupérer les résultats parsés
  let results = null;
  if (job.results) {
    try {
      results = JSON.parse(job.results);
    } catch (error) {
      console.error('Erreur lors du parsing des résultats:', error);
      results = { rawResults: job.results };
    }
  }

  res.json({
    jobId: job.id,
    userId: job.user_id,
    datasetId: job.dataset_id,
    enrichmentType: job.enrichment_type,
    status: job.status,
    fields: job.fields ? (() => {
      try {
        return JSON.parse(job.fields);
      } catch (error) {
        return [];
      }
    })() : [],
    options: options,
    results: results,
    errorMessage: job.error_message,
    createdAt: job.created_at,
    completedAt: job.completed_at
  });
}));

// Télécharger le fichier enrichi (sans auth pour les tests)
router.get('/download-enriched/:jobId', asyncHandler(async (req, res) => {
  const { jobId } = req.params;
  const db = await getDatabase();

  const job = await db.get(`
    SELECT * FROM enrichment_jobs 
    WHERE id = ?
  `, [jobId]);

  if (!job) {
    return res.status(404).json({ error: 'Job non trouvé' });
  }

  if (job.status !== 'completed') {
    return res.status(400).json({ error: 'Le job n\'est pas encore terminé' });
  }

  console.log(`🔍 Recherche du fichier enrichi pour le job ${jobId}`);
  console.log(`📅 Date de création du job: ${job.created_at}`);
  
  // Récupérer le nom du fichier de sortie depuis les options
  let outputFileName = null;
  let outputFilePath = null;
  
  if (job.options) {
    try {
      const options = JSON.parse(job.options);
      outputFileName = options.outputFileName;
      outputFilePath = options.outputFilePath;
      console.log(`📁 Fichier de sortie trouvé dans les options: ${outputFileName}`);
    } catch (error) {
      console.error('Erreur lors du parsing des options:', error);
    }
  }

  // Si le nom du fichier n'est pas stocké, chercher par pattern
  if (!outputFileName || !outputFilePath) {
    console.log(`🔍 Recherche du fichier enrichi par pattern...`);
    
    const uploadsDir = process.env.UPLOAD_PATH || './uploads';
    const files = fs.readdirSync(uploadsDir);
    
    // Chercher tous les fichiers enrichis
    const enrichedFiles = files.filter(file => 
      file.includes(`enriched_`) && file.endsWith('.csv')
    );
    
    if (enrichedFiles.length === 0) {
      return res.status(404).json({ error: 'Aucun fichier enrichi trouvé' });
    }
    
    console.log(`📁 Fichiers enrichis disponibles:`, enrichedFiles);
    
    // Trier les fichiers par date de modification (le plus récent en premier)
    enrichedFiles.sort((a, b) => {
      const statA = fs.statSync(path.join(uploadsDir, a));
      const statB = fs.statSync(path.join(uploadsDir, b));
      return statB.mtime.getTime() - statA.mtime.getTime();
    });
    
    outputFileName = enrichedFiles[0];
    outputFilePath = path.join(uploadsDir, outputFileName);
  }

  console.log(`✅ Fichier enrichi sélectionné: ${outputFileName}`);
  
  // Vérifier que le fichier existe
  if (!fs.existsSync(outputFilePath)) {
    return res.status(404).json({ error: 'Fichier enrichi non trouvé sur le disque' });
  }
  
  // Vérifier le contenu du fichier pour s'assurer qu'il contient des données
  const fileStats = fs.statSync(outputFilePath);
  if (fileStats.size === 0) {
    return res.status(404).json({ error: 'Fichier enrichi vide' });
  }

  // Vérifier le nombre de lignes dans le fichier
  const fileContent = fs.readFileSync(outputFilePath, 'utf8');
  const lines = fileContent.split('\n').filter(line => line.trim() !== '');
  const rowCount = lines.length - 1; // Exclure l'en-tête
  
  console.log(`📊 Nombre de lignes dans le fichier: ${rowCount}`);
  
  // Si le fichier contient très peu de lignes (moins de 50), c'est probablement un fichier de test
  if (rowCount < 50) {
    console.log(`⚠️ Attention: Le fichier ne contient que ${rowCount} lignes, ce qui semble être un fichier de test`);
  }

  res.download(outputFilePath, `enriched_${jobId}.csv`);
}));

// ===== ROUTES EXISTANTES =====

// Start enrichment job
router.post('/start', authenticateToken, [
  body('datasetId').isInt(),
  body('enrichmentType').isIn(['company', 'contact', 'geographic', 'custom']),
  body('fields').optional().isArray()
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: 'Validation failed', details: errors.array() });
  }

  const { datasetId, enrichmentType, fields = [], options = {} } = req.body;
  const db = await getDatabase();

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

  // Create enrichment job
  const jobResult = await db.run(`
    INSERT INTO enrichment_jobs (user_id, dataset_id, enrichment_type, status, 
                                fields, options, created_at)
    VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
  `, [
    req.user.id,
    datasetId,
    enrichmentType,
    'processing',
    JSON.stringify(fields),
    JSON.stringify(options)
  ]);

  const jobId = jobResult.lastID;

  // Process enrichment (async)
  processEnrichment(jobId, data, enrichmentType, fields, options, db).catch(console.error);

  res.status(202).json({
    message: 'Enrichment job started',
    jobId,
    status: 'processing'
  });
}));

// Check enrichment job status
router.get('/jobs/:jobId', authenticateToken, asyncHandler(async (req, res) => {
  const { jobId } = req.params;
  const db = await getDatabase();

  const job = await db.get(`
    SELECT ej.*, d.name as dataset_name
    FROM enrichment_jobs ej
    LEFT JOIN datasets d ON ej.dataset_id = d.id
    WHERE ej.id = ? AND ej.user_id = ?
  `, [jobId, req.user.id]);

  if (!job) {
    return res.status(404).json({ error: 'Job not found' });
  }

  res.json({ job });
}));

// Score prospects
router.post('/score-prospects', authenticateToken, [
  body('data').isArray(),
  body('criteria').optional().isObject()
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: 'Validation failed', details: errors.array() });
  }

  const { data, criteria = {} } = req.body;

  try {
    const result = await scoreProspects(data, criteria);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Failed to score prospects' });
  }
}));

// Enrich company data
router.post('/enrich-company', authenticateToken, [
  body('companyName').notEmpty()
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: 'Validation failed', details: errors.array() });
  }

  const { companyName } = req.body;

  try {
    const result = await extractCompanyInfo(companyName);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Failed to enrich company data' });
  }
}));

// Validate email
router.post('/validate-email', authenticateToken, [
  body('email').isEmail()
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: 'Validation failed', details: errors.array() });
  }

  const { email } = req.body;

  try {
    const result = await validateEmail(email);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Failed to validate email' });
  }
}));

// Get enrichment history (sans auth pour les tests)
router.get('/history', asyncHandler(async (req, res) => {
  const db = await getDatabase();
  const { page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  const jobs = await db.all(`
    SELECT ej.*, d.name as dataset_name
    FROM enrichment_jobs ej
    LEFT JOIN datasets d ON ej.dataset_id = d.id
    ORDER BY ej.created_at DESC
    LIMIT ? OFFSET ?
  `, [limit, offset]);

  const totalCount = await db.get(`
    SELECT COUNT(*) as count FROM enrichment_jobs
  `);

  res.json({
    jobs: jobs.map(job => ({
      ...job,
      fields: job.fields ? (() => {
        try {
          return JSON.parse(job.fields);
        } catch (error) {
          console.error('Erreur lors du parsing des fields JSON:', error);
          return [];
        }
      })() : [],
      options: job.options ? (() => {
        try {
          return JSON.parse(job.options);
        } catch (error) {
          console.error('Erreur lors du parsing des options JSON:', error);
          return {};
        }
      })() : {},
      results: job.results ? (() => {
        try {
          return JSON.parse(job.results);
        } catch (error) {
          console.error('Erreur lors du parsing des results JSON:', error);
          return { rawResults: job.results };
        }
      })() : null
    })),
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total: totalCount.count,
      totalPages: Math.ceil(totalCount.count / limit)
    }
  });
}));

// Download enriched data (sans auth pour les tests)
router.get('/download/:jobId', asyncHandler(async (req, res) => {
  const { jobId } = req.params;
  const db = await getDatabase();

  const job = await db.get(`
    SELECT ej.*, d.name as dataset_name
    FROM enrichment_jobs ej
    LEFT JOIN datasets d ON ej.dataset_id = d.id
    WHERE ej.id = ?
  `, [jobId]);

  if (!job) {
    return res.status(404).json({ error: 'Job not found' });
  }

  if (job.status !== 'completed') {
    return res.status(400).json({ error: 'Job not completed yet' });
  }

  const resultFilePath = path.join(process.env.UPLOAD_PATH || './uploads', `${jobId}-enriched.csv`);
  if (!fs.existsSync(resultFilePath)) {
    return res.status(404).json({ error: 'Result file not found' });
  }

  res.download(resultFilePath, `${job.dataset_name || 'enriched'}-enriched.csv`);
}));

// Async function to process enrichment
async function processEnrichment(jobId, data, enrichmentType, fields, options, db) {
  try {
    // Update job status to processing
    await db.run('UPDATE enrichment_jobs SET status = ? WHERE id = ?', ['processing', jobId]);

    // Enrich data using AI
    const enrichmentResult = await enrichData(data, fields);

    // Save enriched data to CSV
    const resultFilePath = path.join(process.env.UPLOAD_PATH || './uploads', `${jobId}-enriched.csv`);
    saveToCSV(enrichmentResult.enrichedData, resultFilePath);

    // Save enrichment results
    await db.run(`
      INSERT INTO enrichment_results (job_id, original_row_count, enriched_row_count, 
                                   confidence_score, enrichment_summary)
      VALUES (?, ?, ?, ?, ?)
    `, [
      jobId,
      data.length,
      enrichmentResult.enrichedData.length,
      enrichmentResult.confidenceScores?.average || 0,
      JSON.stringify(enrichmentResult.summary)
    ]);

    // Update job status to completed
    await db.run(`
      UPDATE enrichment_jobs 
      SET status = ?, completed_at = datetime('now'), 
          results = ?
      WHERE id = ?
    `, ['completed', JSON.stringify(enrichmentResult), jobId]);

  } catch (error) {
    console.error('Enrichment error:', error);
    
    // Update job status to failed
    await db.run(`
      UPDATE enrichment_jobs 
      SET status = ?, error_message = ?, completed_at = datetime('now')
      WHERE id = ?
    `, ['failed', error.message, jobId]);
  }
}

// Async function to process entreprise enrichment
async function processEntrepriseEnrichment(jobId, inputFilePath, outputFilePath, options, db) {
  try {
    console.log(`🚀 Début du traitement du job ${jobId}`);
    console.log(`📁 Fichier d'entrée: ${inputFilePath}`);
    console.log(`📁 Fichier de sortie: ${outputFilePath}`);
    console.log(`⚙️ Options:`, options);

    // Update job status to processing
    await db.run('UPDATE enrichment_jobs SET status = ? WHERE id = ?', ['processing', jobId]);

    // Process enrichment with API Entreprise
    console.log(`🔍 Début de l'enrichissement avec l'API Entreprise...`);
    const results = await enrichmentService.enrichCSV(inputFilePath, outputFilePath, options);
    console.log(`✅ Enrichissement terminé avec succès`);

    // Extraire le nom du fichier de sortie
    const outputFileName = path.basename(outputFilePath);
    
    // Mettre à jour les options avec le nom du fichier de sortie
    const currentOptions = options || {};
    const updatedOptions = {
      ...currentOptions,
      outputFileName: outputFileName,
      outputFilePath: outputFilePath
    };

    // Update job status to completed with file information
    await db.run(`
      UPDATE enrichment_jobs 
      SET status = ?, completed_at = datetime('now'), 
          results = ?, options = ?
      WHERE id = ?
    `, ['completed', JSON.stringify(results), JSON.stringify(updatedOptions), jobId]);

    console.log(`✅ Job ${jobId} completed successfully`);
    console.log(`📁 Fichier de sortie enregistré: ${outputFileName}`);

  } catch (error) {
    console.error('❌ Entreprise enrichment error:', error);
    
    // Update job status to failed
    await db.run(`
      UPDATE enrichment_jobs 
      SET status = ?, error_message = ?, completed_at = datetime('now')
      WHERE id = ?
    `, ['failed', error.message, jobId]);
  }
}

// Helper function to save data to CSV
function saveToCSV(data, filePath) {
  const csvContent = data.map(row => 
    Object.values(row).map(value => `"${value}"`).join(',')
  ).join('\n');
  
  const headers = Object.keys(data[0]).join(',');
  const fullContent = `${headers}\n${csvContent}`;
  
  fs.writeFileSync(filePath, fullContent);
}

export default router; 