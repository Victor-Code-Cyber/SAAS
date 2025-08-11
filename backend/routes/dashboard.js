import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { getDatabase } from '../database/init.js';

const router = express.Router();

// Get user dashboard statistics
router.get('/dashboard-stats', authenticateToken, asyncHandler(async (req, res) => {
  const db = getDatabase();
  const userId = req.user.id;

  // Get datasets count
  const datasetsCount = await db.get(`
    SELECT COUNT(*) as count FROM datasets WHERE user_id = ?
  `, [userId]);

  // Get processing jobs count
  const processingJobsCount = await db.get(`
    SELECT COUNT(*) as count FROM processing_jobs WHERE user_id = ?
  `, [userId]);

  // Get enrichment jobs count
  const enrichmentJobsCount = await db.get(`
    SELECT COUNT(*) as count FROM enrichment_jobs WHERE user_id = ?
  `, [userId]);

  // Get recent activities
  const recentActivities = await db.all(`
    SELECT action, details, created_at
    FROM activity_logs 
    WHERE user_id = ?
    ORDER BY created_at DESC
    LIMIT 10
  `, [userId]);

  // Get processing statistics
  const processingStats = await db.get(`
    SELECT 
      COUNT(*) as total_jobs,
      SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_jobs,
      SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed_jobs
    FROM processing_jobs 
    WHERE user_id = ?
  `, [userId]);

  // Get total records processed
  const totalRecords = await db.get(`
    SELECT SUM(row_count) as total FROM datasets WHERE user_id = ?
  `, [userId]);

  res.json({
    stats: {
      datasets: datasetsCount.count || 0,
      processingJobs: processingJobsCount.count || 0,
      enrichmentJobs: enrichmentJobsCount.count || 0,
      totalRecords: totalRecords.total || 0,
      completedJobs: processingStats.completed_jobs || 0,
      failedJobs: processingStats.failed_jobs || 0
    },
    recentActivities: recentActivities.map(activity => ({
      ...activity,
      details: activity.details ? (() => {
        try {
          return JSON.parse(activity.details);
        } catch (error) {
          console.error('Erreur lors du parsing des details JSON:', error);
          return null;
        }
      })() : null
    }))
  });
}));

// Get user activity logs
router.get('/activity-logs', authenticateToken, asyncHandler(async (req, res) => {
  const db = getDatabase();
  const userId = req.user.id;
  const { page = 1, limit = 20 } = req.query;

  const offset = (page - 1) * limit;

  const logs = await db.all(`
    SELECT action, details, ip_address, user_agent, created_at
    FROM activity_logs 
    WHERE user_id = ?
    ORDER BY created_at DESC
    LIMIT ? OFFSET ?
  `, [userId, limit, offset]);

  const totalCount = await db.get(`
    SELECT COUNT(*) as count FROM activity_logs WHERE user_id = ?
  `, [userId]);

  res.json({
    logs: logs.map(log => ({
      ...log,
      details: log.details ? (() => {
        try {
          return JSON.parse(log.details);
        } catch (error) {
          console.error('Erreur lors du parsing des details JSON:', error);
          return null;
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

// Get processing history
router.get('/processing-history', authenticateToken, asyncHandler(async (req, res) => {
  const db = getDatabase();
  const userId = req.user.id;
  const { page = 1, limit = 20 } = req.query;

  const offset = (page - 1) * limit;

  const jobs = await db.all(`
    SELECT pj.*, d.name as dataset_name, pr.cleaned_row_count, pr.quality_score
    FROM processing_jobs pj
    JOIN datasets d ON pj.dataset_id = d.id
    LEFT JOIN processing_results pr ON pj.id = pr.job_id
    WHERE pj.user_id = ?
    ORDER BY pj.created_at DESC
    LIMIT ? OFFSET ?
  `, [userId, limit, offset]);

  const totalCount = await db.get(`
    SELECT COUNT(*) as count FROM processing_jobs WHERE user_id = ?
  `, [userId]);

  res.json({
    jobs: jobs.map(job => ({
      ...job,
      options: job.options ? (() => {
        try {
          return JSON.parse(job.options);
        } catch (error) {
          console.error('Erreur lors du parsing des options JSON:', error);
          return null;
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

// Get enrichment history
router.get('/enrichment-history', authenticateToken, asyncHandler(async (req, res) => {
  const db = getDatabase();
  const userId = req.user.id;
  const { page = 1, limit = 20 } = req.query;

  const offset = (page - 1) * limit;

  const jobs = await db.all(`
    SELECT ej.*, d.name as dataset_name
    FROM enrichment_jobs ej
    JOIN datasets d ON ej.dataset_id = d.id
    WHERE ej.user_id = ?
    ORDER BY ej.created_at DESC
    LIMIT ? OFFSET ?
  `, [userId, limit, offset]);

  const totalCount = await db.get(`
    SELECT COUNT(*) as count FROM enrichment_jobs WHERE user_id = ?
  `, [userId]);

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

// Get data quality metrics
router.get('/quality-metrics', authenticateToken, asyncHandler(async (req, res) => {
  const db = getDatabase();
  const userId = req.user.id;

  // Get average quality scores
  const qualityStats = await db.get(`
    SELECT 
      AVG(quality_score) as average_quality,
      MIN(quality_score) as min_quality,
      MAX(quality_score) as max_quality,
      COUNT(*) as total_jobs
    FROM processing_results pr
    JOIN processing_jobs pj ON pr.job_id = pj.id
    WHERE pj.user_id = ?
  `, [userId]);

  // Get quality score distribution
  const qualityDistribution = await db.all(`
    SELECT 
      CASE 
        WHEN quality_score >= 90 THEN 'Excellent (90-100)'
        WHEN quality_score >= 80 THEN 'Good (80-89)'
        WHEN quality_score >= 70 THEN 'Average (70-79)'
        WHEN quality_score >= 60 THEN 'Poor (60-69)'
        ELSE 'Very Poor (<60)'
      END as quality_range,
      COUNT(*) as count
    FROM processing_results pr
    JOIN processing_jobs pj ON pr.job_id = pj.id
    WHERE pj.user_id = ?
    GROUP BY quality_range
    ORDER BY quality_score DESC
  `, [userId]);

  // Get processing efficiency
  const efficiencyStats = await db.get(`
    SELECT 
      AVG(CAST(cleaned_row_count AS FLOAT) / CAST(original_row_count AS FLOAT)) as efficiency_rate,
      SUM(duplicates_removed) as total_duplicates_removed,
      SUM(errors_fixed) as total_errors_fixed
    FROM processing_results pr
    JOIN processing_jobs pj ON pr.job_id = pj.id
    WHERE pj.user_id = ? AND pj.status = 'completed'
  `, [userId]);

  res.json({
    qualityStats: {
      averageQuality: qualityStats.average_quality || 0,
      minQuality: qualityStats.min_quality || 0,
      maxQuality: qualityStats.max_quality || 0,
      totalJobs: qualityStats.total_jobs || 0
    },
    qualityDistribution,
    efficiencyStats: {
      efficiencyRate: efficiencyStats.efficiency_rate || 0,
      totalDuplicatesRemoved: efficiencyStats.total_duplicates_removed || 0,
      totalErrorsFixed: efficiencyStats.total_errors_fixed || 0
    }
  });
}));

// Get system health status
router.get('/system-health', authenticateToken, asyncHandler(async (req, res) => {
  const db = getDatabase();
  const userId = req.user.id;

  // Check database connectivity
  let dbStatus = 'healthy';
  try {
    await db.get('SELECT 1');
  } catch (error) {
    dbStatus = 'error';
  }

  // Get recent job statuses
  const recentJobs = await db.all(`
    SELECT status, COUNT(*) as count
    FROM (
      SELECT status FROM processing_jobs WHERE user_id = ? ORDER BY created_at DESC LIMIT 10
      UNION ALL
      SELECT status FROM enrichment_jobs WHERE user_id = ? ORDER BY created_at DESC LIMIT 10
    )
    GROUP BY status
  `, [userId, userId]);

  // Get storage usage (simplified)
  const datasetsCount = await db.get(`
    SELECT COUNT(*) as count FROM datasets WHERE user_id = ?
  `, [userId]);

  const storageUsage = datasetsCount.count * 0.1; // Simplified calculation

  res.json({
    health: {
      database: dbStatus,
      api: 'healthy',
      storage: storageUsage < 1000 ? 'healthy' : 'warning'
    },
    recentJobs,
    storageUsage: {
      used: storageUsage,
      limit: 1000,
      unit: 'MB'
    }
  });
}));

// Export user data (GDPR compliance)
router.get('/export-data', authenticateToken, asyncHandler(async (req, res) => {
  const db = getDatabase();
  const userId = req.user.id;

  // Get all user data
  const userData = await db.get(`
    SELECT id, email, first_name, last_name, role, created_at, updated_at
    FROM users WHERE id = ?
  `, [userId]);

  const datasets = await db.all(`
    SELECT id, name, original_filename, row_count, status, created_at
    FROM datasets WHERE user_id = ?
  `, [userId]);

  const processingJobs = await db.all(`
    SELECT pj.*, d.name as dataset_name
    FROM processing_jobs pj
    JOIN datasets d ON pj.dataset_id = d.id
    WHERE pj.user_id = ?
  `, [userId]);

  const enrichmentJobs = await db.all(`
    SELECT ej.*, d.name as dataset_name
    FROM enrichment_jobs ej
    JOIN datasets d ON ej.dataset_id = d.id
    WHERE ej.user_id = ?
  `, [userId]);

  const activityLogs = await db.all(`
    SELECT action, details, ip_address, user_agent, created_at
    FROM activity_logs WHERE user_id = ?
  `, [userId]);

  const exportData = {
    user: userData,
    datasets,
    processingJobs: processingJobs.map(job => ({
      ...job,
      options: job.options ? (() => {
        try {
          return JSON.parse(job.options);
        } catch (error) {
          console.error('Erreur lors du parsing des options JSON:', error);
          return null;
        }
      })() : null
    })),
    enrichmentJobs: enrichmentJobs.map(job => ({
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
    activityLogs: activityLogs.map(log => ({
      ...log,
      details: log.details ? (() => {
        try {
          return JSON.parse(log.details);
        } catch (error) {
          console.error('Erreur lors du parsing des details JSON:', error);
          return null;
        }
      })() : null
    })),
    exportDate: new Date().toISOString()
  };

  res.json({
    message: 'Data exported successfully',
    data: exportData
  });
}));

export default router; 