import React, { useState } from 'react';
import { 
  Upload, 
  Sparkles, 
  CheckCircle, 
  AlertCircle, 
  Users, 
  Trash2, 
  Edit3,
  Download,
  Play,
  Settings
} from 'lucide-react';
import CleaningConfig from './CleaningConfig';
import apiService from '../services/api';

const DataCleaning: React.FC = () => {
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [cleaningStep, setCleaningStep] = useState<'upload' | 'configure' | 'processing' | 'results'>('upload');
  const [cleaningOptions, setCleaningOptions] = useState({
    removeDuplicates: true,
    standardizeNames: true,
    validateEmails: true,
    standardizePhones: true,
    customPrompt: '',
    fuzzyThreshold: 0.8,
    duplicateFields: ['nom', 'prenom', 'email'],
    fixTypos: true,
    fixAccents: true,
    useAI: true
  });

  const sampleData = [
    { id: 1, nom: 'DUPONT', prenom: 'jean', email: 'j.dupont@gmail.com', telephone: '01.23.45.67.89', status: 'duplicate' },
    { id: 2, nom: 'Martin', prenom: 'Marie  ', email: 'marie.martin@invalid', telephone: '0123456789', status: 'error' },
    { id: 3, nom: 'durand', prenom: 'Pierre', email: 'p.durand@company.fr', telephone: '+33 1 23 45 67 89', status: 'clean' },
    { id: 4, nom: 'DUPONT', prenom: 'Jean', email: 'jean.dupont@gmail.com', telephone: '01 23 45 67 89', status: 'duplicate' },
  ];



  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setUploadedFile(file);
      setCleaningStep('configure');
    }
  };

  const [isProcessing, setIsProcessing] = useState(false);
  const [cleaningResults, setCleaningResults] = useState(null);
  const [currentJobId, setCurrentJobId] = useState<string | null>(null);
  const [showReport, setShowReport] = useState(false);

  const startCleaning = async () => {
    if (!uploadedFile) return;
    
    setIsProcessing(true);
    setCleaningStep('processing');
    
    try {
      // Upload file first
      const uploadResult = await apiService.uploadFile(
        uploadedFile, 
        uploadedFile.name, 
        'Fichier uploadé pour nettoyage'
      );
      
      // Start cleaning job
      const jobResult = await apiService.startCleaning(
        uploadResult.dataset.id.toString(),
        cleaningOptions
      );
      
      setCurrentJobId(jobResult.jobId);
      
      // Poll for job completion
      const pollJob = async () => {
        const jobStatus = await apiService.getJobStatus(jobResult.jobId);
        
        if (jobStatus.job.status === 'completed') {
          setCleaningResults(jobStatus.job.results);
          setCleaningStep('results');
          setIsProcessing(false);
        } else if (jobStatus.job.status === 'failed') {
          throw new Error('Le nettoyage a échoué');
        } else {
          // Continue polling
          setTimeout(pollJob, 2000);
        }
      };
      
      pollJob();
      
    } catch (error) {
      console.error('Cleaning error:', error);
      setIsProcessing(false);
      setCleaningStep('configure');
    }
  };

  const handleDownloadCSV = async () => {
    if (!currentJobId) return;
    
    try {
      const blob = await apiService.downloadResults(currentJobId);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cleaned_data_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Download error:', error);
      alert('Erreur lors du téléchargement');
    }
  };

  const handleViewReport = () => {
    setShowReport(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Nettoyage de données</h1>
        <p className="text-gray-600">Importez vos données et laissez notre IA les nettoyer automatiquement</p>
      </div>

      {/* Progress Steps */}
      <div className="mb-8">
        <div className="flex items-center justify-between max-w-3xl mx-auto">
          {['Upload', 'Configuration', 'Traitement', 'Résultats'].map((step, index) => {
            const stepIndex = ['upload', 'configure', 'processing', 'results'][index];
            const isActive = cleaningStep === stepIndex;
            const isCompleted = ['upload', 'configure', 'processing', 'results'].indexOf(cleaningStep) > index;
            
            return (
              <div key={step} className="flex items-center">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium ${
                  isCompleted ? 'bg-green-500 text-white' :
                  isActive ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-600'
                }`}>
                  {isCompleted ? <CheckCircle className="w-5 h-5" /> : index + 1}
                </div>
                <span className={`ml-2 text-sm font-medium ${
                  isActive ? 'text-blue-600' : isCompleted ? 'text-green-600' : 'text-gray-500'
                }`}>
                  {step}
                </span>
                {index < 3 && (
                  <div className={`w-16 h-1 mx-4 ${
                    isCompleted ? 'bg-green-500' : 'bg-gray-200'
                  }`} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Upload Step */}
      {cleaningStep === 'upload' && (
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-xl p-8 shadow-sm border border-gray-200">
            <div className="text-center">
              <Upload className="w-16 h-16 text-gray-400 mx-auto mb-6" />
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Importez vos données</h2>
              <p className="text-gray-600 mb-6">
                Formats acceptés : CSV, Excel. Taille maximale : 100 MB
              </p>
              
              <label className="inline-block">
                <input
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <div className="bg-blue-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors cursor-pointer">
                  Choisir un fichier
                </div>
              </label>
              
              <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                <h3 className="font-semibold text-blue-900 mb-2">Exemple de données supportées :</h3>
                <div className="text-sm text-blue-800 space-y-1">
                  <div>• Fichiers clients/prospects avec nom, email, téléphone</div>
                  <div>• Bases fournisseurs avec adresses et informations entreprise</div>
                  <div>• Listes de contacts avec données incomplètes</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Configuration Step */}
      {cleaningStep === 'configure' && (
        <CleaningConfig
          options={cleaningOptions}
          onOptionsChange={setCleaningOptions}
          onStartCleaning={startCleaning}
          isProcessing={isProcessing}
        />
      )}

      {/* Processing Step */}
      {cleaningStep === 'processing' && (
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-xl p-8 shadow-sm border border-gray-200 text-center">
            <div className="animate-spin w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-6"></div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Nettoyage en cours...</h2>
            <p className="text-gray-600 mb-6">Notre IA analyse et nettoie vos données</p>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                <span className="text-sm text-gray-700">Analyse des doublons</span>
                <CheckCircle className="w-5 h-5 text-green-500" />
              </div>
              <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                <span className="text-sm text-gray-700">Standardisation des formats</span>
                <div className="animate-spin w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full"></div>
              </div>
              <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg opacity-50">
                <span className="text-sm text-gray-700">Validation des données</span>
                <div className="w-4 h-4 border-2 border-gray-300 rounded-full"></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Results Step */}
      {cleaningStep === 'results' && (
        <div className="max-w-6xl mx-auto">
          <div className="bg-white rounded-xl p-8 shadow-sm border border-gray-200 mb-8">
            <div className="text-center mb-8">
              <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Nettoyage terminé !</h2>
              <p className="text-gray-600">Vos données ont été nettoyées avec succès</p>
            </div>
            
            <div className="grid md:grid-cols-5 gap-6 mb-8">
              <div className="text-center">
                <div className="text-3xl font-bold text-blue-600 mb-2">
                  {cleaningResults ? cleaningResults.original_count?.toLocaleString() : '0'}
                </div>
                <div className="text-sm text-gray-600">Enregistrements traités</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-red-600 mb-2">
                  {cleaningResults ? cleaningResults.duplicates_removed?.toLocaleString() : '0'}
                </div>
                <div className="text-sm text-gray-600">Doublons supprimés</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-yellow-600 mb-2">
                  {cleaningResults ? cleaningResults.errors_fixed?.toLocaleString() : '0'}
                </div>
                <div className="text-sm text-gray-600">Erreurs corrigées</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-green-600 mb-2">
                  {cleaningResults ? cleaningResults.cleaned_count?.toLocaleString() : '0'}
                </div>
                <div className="text-sm text-gray-600">Données nettoyées</div>
              </div>
              <div className="text-center">
                <div className="text-3xl font-bold text-purple-600 mb-2">
                  {cleaningResults ? cleaningResults.quality_score?.toFixed(1) : '0'}%
                </div>
                <div className="text-sm text-gray-600">Score de qualité</div>
              </div>
            </div>
            
            <div className="flex justify-center space-x-4">
              <button 
                onClick={handleDownloadCSV}
                className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors flex items-center"
              >
                <Download className="w-5 h-5 mr-2" />
                Télécharger CSV nettoyé
              </button>
              <button 
                onClick={handleViewReport}
                className="border border-gray-300 text-gray-700 px-6 py-3 rounded-lg font-semibold hover:border-gray-400 transition-colors"
              >
                Voir le rapport détaillé
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Detailed Report Modal */}
      {showReport && cleaningResults && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-8 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Rapport détaillé de nettoyage</h2>
              <button 
                onClick={() => setShowReport(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="space-y-6">
              {/* Summary */}
              <div className="bg-blue-50 p-6 rounded-lg">
                <h3 className="text-lg font-semibold text-blue-900 mb-4">Résumé du nettoyage</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">{cleaningResults.original_count}</div>
                    <div className="text-sm text-blue-700">Enregistrements originaux</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">{cleaningResults.cleaned_count}</div>
                    <div className="text-sm text-green-700">Enregistrements nettoyés</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-red-600">{cleaningResults.duplicates_removed}</div>
                    <div className="text-sm text-red-700">Doublons supprimés</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-yellow-600">{cleaningResults.errors_fixed}</div>
                    <div className="text-sm text-yellow-700">Erreurs corrigées</div>
                  </div>
                </div>
              </div>

              {/* Quality Score */}
              <div className="bg-green-50 p-6 rounded-lg">
                <h3 className="text-lg font-semibold text-green-900 mb-4">Score de qualité</h3>
                <div className="text-center">
                  <div className="text-4xl font-bold text-green-600 mb-2">
                    {cleaningResults.quality_score?.toFixed(1)}%
                  </div>
                  <div className="text-sm text-green-700">
                    {cleaningResults.quality_score >= 80 ? 'Excellent' :
                     cleaningResults.quality_score >= 60 ? 'Bon' :
                     cleaningResults.quality_score >= 40 ? 'Moyen' : 'À améliorer'}
                  </div>
                </div>
              </div>

              {/* Recommendations */}
              <div className="bg-yellow-50 p-6 rounded-lg">
                <h3 className="text-lg font-semibold text-yellow-900 mb-4">Recommandations</h3>
                <ul className="space-y-2 text-yellow-800">
                  {cleaningResults.duplicates_removed > 0 && (
                    <li>• Considérez un processus de déduplication régulier</li>
                  )}
                  {cleaningResults.errors_fixed > 0 && (
                    <li>• Améliorez la validation des données à la source</li>
                  )}
                  {cleaningResults.quality_score < 80 && (
                    <li>• Revoyez vos processus de collecte de données</li>
                  )}
                  <li>• Utilisez des formats standardisés pour les données</li>
                  <li>• Validez les emails et téléphones avant l'import</li>
                </ul>
              </div>

              {/* Actions */}
              <div className="flex justify-center space-x-4">
                <button 
                  onClick={handleDownloadCSV}
                  className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors flex items-center"
                >
                  <Download className="w-5 h-5 mr-2" />
                  Télécharger les données nettoyées
                </button>
                <button 
                  onClick={() => setShowReport(false)}
                  className="border border-gray-300 text-gray-700 px-6 py-3 rounded-lg font-semibold hover:border-gray-400 transition-colors"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DataCleaning;