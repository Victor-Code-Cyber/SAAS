import React, { useState, useEffect } from 'react';
import { apiService } from '../services/api';

interface EnrichmentJob {
  id: number;
  status: 'processing' | 'completed' | 'failed';
  enrichment_type: string;
  created_at: string;
  completed_at?: string;
  results?: any;
  error_message?: string;
}

interface EnrichmentStats {
  totalRows: number;
  processedRows: number;
  enrichedRows: number;
  notFoundRows: number;
  errorRows: number;
}

const DataEnrichment: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [enrichmentJobs, setEnrichmentJobs] = useState<EnrichmentJob[]>([]);
  const [activeJobs, setActiveJobs] = useState<Set<number>>(new Set());
  const [testSearchTerm, setTestSearchTerm] = useState('');
  const [testResult, setTestResult] = useState<any>(null);
  const [isTesting, setIsTesting] = useState(false);

  // Configuration d'enrichissement
  const [enrichmentConfig, setEnrichmentConfig] = useState({
    companyColumn: 'nom_entreprise',
    sirenColumn: 'siren',
    batchSize: 10,
    delayBetweenBatches: 2000
  });

  useEffect(() => {
    loadEnrichmentHistory();
  }, []);

  // Polling pour les jobs actifs
  useEffect(() => {
    const interval = setInterval(() => {
      if (activeJobs.size > 0) {
        activeJobs.forEach(jobId => {
          checkJobStatus(jobId);
        });
      }
    }, 5000); // Vérifier toutes les 5 secondes

    return () => clearInterval(interval);
  }, [activeJobs]);

  const loadEnrichmentHistory = async () => {
    try {
      const response = await apiService.getEnrichmentHistory();
      setEnrichmentJobs(response.jobs);
    } catch (error) {
      console.error('Erreur lors du chargement de l\'historique:', error);
    }
  };

  const checkJobStatus = async (jobId: number) => {
    try {
      const response = await apiService.getEnrichmentJobStats(jobId.toString());
      
      if (response.status === 'completed' || response.status === 'failed') {
        // Garder le job dans activeJobs pour l'affichage, mais recharger l'historique
        loadEnrichmentHistory(); // Recharger l'historique
      }
    } catch (error) {
      console.error('Erreur lors de la vérification du statut:', error);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    console.log('📁 Fichier sélectionné:', file);
    
    if (file) {
      console.log('📋 Détails du fichier:', {
        name: file.name,
        type: file.type,
        size: file.size
      });
      
      // Accepter les fichiers CSV même si le type MIME n'est pas exact
      if (file.type === 'text/csv' || file.name.endsWith('.csv')) {
        setSelectedFile(file);
        console.log('✅ Fichier CSV accepté');
      } else {
        console.log('❌ Type de fichier non supporté:', file.type);
        alert('Veuillez sélectionner un fichier CSV valide');
      }
    } else {
      console.log('❌ Aucun fichier sélectionné');
    }
  };

  const validateFile = async () => {
    if (!selectedFile) {
      alert('Veuillez sélectionner un fichier');
      return;
    }

    console.log('🔍 Validation du fichier:', selectedFile.name, selectedFile.size, selectedFile.type);

    try {
      const response = await apiService.validateCSV(selectedFile);
      console.log('✅ Réponse de validation:', response);

      if (response.valid) {
        alert(`✅ Fichier valide!\nLignes: ${response.rowCount}\nColonnes: ${response.headers.join(', ')}`);
      } else {
        alert(`❌ Fichier invalide: ${response.error}`);
      }
    } catch (error) {
      console.error('❌ Erreur lors de la validation:', error);
      const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue';
      alert(`Erreur lors de la validation du fichier: ${errorMessage}`);
    }
  };

  const startEnrichment = async () => {
    console.log('🚀 Démarrage de l\'enrichissement...');
    console.log('Fichier sélectionné:', selectedFile);
    console.log('Type de selectedFile:', typeof selectedFile);
    console.log('selectedFile est null?', selectedFile === null);
    console.log('selectedFile est undefined?', selectedFile === undefined);
    
    if (!selectedFile) {
      console.log('❌ Aucun fichier sélectionné - arrêt de la fonction');
      alert('Veuillez sélectionner un fichier CSV');
      return;
    }

    console.log('🚀 Démarrage de l\'enrichissement avec:', {
      file: selectedFile.name,
      config: enrichmentConfig
    });

    setIsUploading(true);
    setUploadProgress(0);

    try {
      const response = await apiService.startEntrepriseEnrichment(selectedFile, {
        companyColumn: enrichmentConfig.companyColumn,
        sirenColumn: enrichmentConfig.sirenColumn,
        batchSize: enrichmentConfig.batchSize.toString(),
        delayBetweenBatches: enrichmentConfig.delayBetweenBatches.toString()
      });

      console.log('✅ Réponse du démarrage:', response);

      const jobId = response.jobId;
      setActiveJobs(prev => new Set([...prev, jobId]));
      alert(`🚀 Job d'enrichissement démarré! ID: ${jobId}`);
      
      // Recharger l'historique
      loadEnrichmentHistory();

    } catch (error) {
      console.error('❌ Erreur lors du démarrage de l\'enrichissement:', error);
      const errorMessage = error instanceof Error ? error.message : 'Erreur inconnue';
      alert(`Erreur lors du démarrage de l'enrichissement: ${errorMessage}`);
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const testSearch = async () => {
    if (!testSearchTerm.trim()) {
      alert('Veuillez entrer un terme de recherche');
      return;
    }

    setIsTesting(true);
    try {
      const response = await apiService.testEntrepriseSearch(testSearchTerm);

      setTestResult(response);
    } catch (error) {
      console.error('Erreur lors du test:', error);
      alert('Erreur lors du test de recherche');
    } finally {
      setIsTesting(false);
    }
  };

  const downloadEnrichedFile = async (jobId: number) => {
    try {
      const blob = await apiService.downloadEnrichedFile(jobId.toString());

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `enriched_${jobId}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Erreur lors du téléchargement:', error);
      alert('Erreur lors du téléchargement du fichier');
    }
  };

  const getJobStats = async (jobId: number) => {
    try {
      const response = await apiService.getEnrichmentJobStats(jobId.toString());
      return response.stats;
    } catch (error) {
      console.error('Erreur lors de la récupération des stats:', error);
      return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-green-600';
      case 'processing': return 'text-blue-600';
      case 'failed': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return '✅';
      case 'processing': return '⏳';
      case 'failed': return '❌';
      default: return '⏸️';
    }
  };

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className="text-3xl font-bold text-gray-800 mb-6">
          🔍 Enrichissement avec l'API Entreprise
        </h2>

        {/* Section de test */}
        <div className="mb-8 p-6 bg-blue-50 rounded-lg">
          <h3 className="text-xl font-semibold text-blue-800 mb-4">
            🧪 Tester l'API Entreprise
          </h3>
          <div className="flex gap-4">
            <input
              type="text"
              placeholder="Entrez le nom d'une entreprise (ex: La Poste)"
              value={testSearchTerm}
              onChange={(e) => setTestSearchTerm(e.target.value)}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <button
              onClick={testSearch}
              disabled={isTesting}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {isTesting ? '🔍 Recherche...' : '🔍 Tester'}
            </button>
      </div>

          {testResult && (
            <div className="mt-4 p-4 bg-white rounded-lg border">
              <h4 className="font-semibold text-green-600 mb-2">
                ✅ Résultat pour "{testResult.searchTerm}"
              </h4>
              {testResult.data ? (
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div><strong>SIREN:</strong> {testResult.data.siren}</div>
                  <div><strong>Nom:</strong> {testResult.data.nom_complet}</div>
                  <div><strong>Adresse:</strong> {testResult.data.adresse}</div>
                  <div><strong>Code postal:</strong> {testResult.data.code_postal}</div>
                  <div><strong>Commune:</strong> {testResult.data.commune}</div>
                  <div><strong>Activité:</strong> {testResult.data.activite_principale}</div>
                </div>
              ) : (
                <p className="text-red-600">❌ Aucun résultat trouvé</p>
              )}
            </div>
          )}
        </div>

        {/* Section d'enrichissement */}
        <div className="mb-8 p-6 bg-green-50 rounded-lg">
          <h3 className="text-xl font-semibold text-green-800 mb-4">
            📊 Enrichir un fichier CSV
          </h3>
          
          {/* Jobs récents */}
          {activeJobs.size > 0 && (
            <div className="mb-4 p-4 bg-blue-50 rounded-lg border">
              <h4 className="font-semibold text-blue-800 mb-2">
                ⏳ Jobs récents
              </h4>
              {Array.from(activeJobs).map(jobId => (
                <div key={jobId} className="flex items-center justify-between">
                  <span>Job #{jobId} - En cours de traitement...</span>
                  <button
                    onClick={() => downloadEnrichedFile(jobId)}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                  >
                    📥 Télécharger
                  </button>
                </div>
              ))}
            </div>
          )}
          
          {/* Jobs terminés récents */}
          {enrichmentJobs.length > 0 && (
            <div className="mb-4 p-4 bg-green-50 rounded-lg border">
              <h4 className="font-semibold text-green-800 mb-2">
                ✅ Jobs terminés récents
              </h4>
              {enrichmentJobs.slice(0, 3).map(job => (
                <div key={job.id} className="flex items-center justify-between mb-2">
                  <span>Job #{job.id} - {job.status} - {new Date(job.created_at).toLocaleString()}</span>
                  {job.status === 'completed' && (
                    <button
                      onClick={() => downloadEnrichedFile(job.id)}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                    >
                      📥 Télécharger
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
          
          {/* Configuration */}
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Colonne nom entreprise
              </label>
              <input
                type="text"
                value={enrichmentConfig.companyColumn}
                onChange={(e) => setEnrichmentConfig(prev => ({
                  ...prev,
                  companyColumn: e.target.value
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Colonne SIREN
              </label>
                <input
                  type="text"
                value={enrichmentConfig.sirenColumn}
                onChange={(e) => setEnrichmentConfig(prev => ({
                  ...prev,
                  sirenColumn: e.target.value
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Taille des lots
              </label>
              <input
                type="number"
                min="1"
                max="50"
                value={enrichmentConfig.batchSize}
                onChange={(e) => setEnrichmentConfig(prev => ({
                  ...prev,
                  batchSize: parseInt(e.target.value)
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
              />
              </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Délai entre lots (ms)
              </label>
              <input
                type="number"
                min="1000"
                max="10000"
                step="1000"
                value={enrichmentConfig.delayBetweenBatches}
                onChange={(e) => setEnrichmentConfig(prev => ({
                  ...prev,
                  delayBetweenBatches: parseInt(e.target.value)
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
              />
            </div>
          </div>

          {/* Upload de fichier */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Sélectionner un fichier CSV
            </label>
            <input
              type="file"
              accept=".csv"
              onChange={handleFileSelect}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
            />
            {selectedFile && (
              <p className="mt-2 text-sm text-gray-600">
                📁 Fichier sélectionné: {selectedFile.name}
              </p>
            )}
              </div>
              
          {/* Boutons d'action */}
          <div className="flex gap-4">
            <button
              onClick={validateFile}
              disabled={!selectedFile}
              className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50"
            >
              🔍 Valider le fichier
            </button>
            <button
              onClick={startEnrichment}
              disabled={isUploading}
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              {isUploading ? `📤 Upload... ${uploadProgress}%` : '🚀 Démarrer l\'enrichissement'}
            </button>
          </div>
        </div>

        {/* Historique des jobs */}
        <div className="p-6 bg-gray-50 rounded-lg">
          <h3 className="text-xl font-semibold text-gray-800 mb-4">
            📋 Historique des enrichissements
          </h3>
          
          {enrichmentJobs.length === 0 ? (
            <p className="text-gray-500">Aucun job d'enrichissement trouvé</p>
          ) : (
            <div className="space-y-4">
              {enrichmentJobs.map((job) => (
                <div key={job.id} className="p-4 bg-white rounded-lg border">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{getStatusIcon(job.status)}</span>
                      <span className={`font-semibold ${getStatusColor(job.status)}`}>
                        Job #{job.id} - {job.enrichment_type}
                      </span>
                    </div>
                    <span className="text-sm text-gray-500">
                      {new Date(job.created_at).toLocaleString()}
                    </span>
                    </div>
                  
                  <div className="text-sm text-gray-600 mb-3">
                    Statut: {job.status}
                    {job.completed_at && (
                      <span className="ml-4">
                        Terminé: {new Date(job.completed_at).toLocaleString()}
                      </span>
                    )}
                  </div>

                  {job.status === 'completed' && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => downloadEnrichedFile(job.id)}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
                      >
                        📥 Télécharger
                      </button>
                      <button
                        onClick={async () => {
                          const stats = await getJobStats(job.id);
                          if (stats) {
                            alert(`📊 Statistiques:\n` +
                                  `Total: ${stats.totalRows}\n` +
                                  `Enrichis: ${stats.enrichedRows}\n` +
                                  `Non trouvés: ${stats.notFoundRows}\n` +
                                  `Erreurs: ${stats.errorRows}`);
                          }
                        }}
                        className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 text-sm"
                      >
                        📊 Statistiques
                      </button>
                    </div>
                  )}

                  {job.status === 'failed' && job.error_message && (
                    <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
                      ❌ Erreur: {job.error_message}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DataEnrichment;