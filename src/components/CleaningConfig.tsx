import React, { useState } from 'react';
import { Settings, Sparkles, CheckCircle, AlertCircle, Users, Trash2, Edit3, Zap } from 'lucide-react';

interface CleaningConfigProps {
  options: any;
  onOptionsChange: (options: any) => void;
  onStartCleaning: () => void;
  isProcessing: boolean;
}

const CleaningConfig: React.FC<CleaningConfigProps> = ({ 
  options, 
  onOptionsChange, 
  onStartCleaning, 
  isProcessing 
}) => {
  const [activeTab, setActiveTab] = useState<'basic' | 'advanced' | 'ai'>('basic');

  const handleOptionChange = (key: string, value: any) => {
    onOptionsChange({
      ...options,
      [key]: value
    });
  };

  const presetOptions = [
    {
      name: 'Nettoyage rapide',
      description: 'Suppression des doublons et standardisation basique',
      options: {
        removeDuplicates: true,
        standardizeNames: true,
        validateEmails: false,
        standardizePhones: false,
        fuzzyThreshold: 0.9
      }
    },
    {
      name: 'Nettoyage complet',
      description: 'Tous les nettoyages avec validation stricte',
      options: {
        removeDuplicates: true,
        standardizeNames: true,
        validateEmails: true,
        standardizePhones: true,
        fuzzyThreshold: 0.8
      }
    },
    {
      name: 'Nettoyage conservateur',
      description: 'Nettoyage léger pour préserver les données',
      options: {
        removeDuplicates: true,
        standardizeNames: false,
        validateEmails: false,
        standardizePhones: false,
        fuzzyThreshold: 0.95
      }
    }
  ];

  const applyPreset = (presetOptions: any) => {
    onOptionsChange({
      ...options,
      ...presetOptions
    });
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        {/* Header */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-gray-900">Configuration du nettoyage</h2>
              <p className="text-gray-600">Personnalisez les options de nettoyage selon vos besoins</p>
            </div>
            <div className="flex items-center space-x-2">
              <Zap className="w-5 h-5 text-blue-600" />
              <span className="text-sm font-medium text-blue-600">IA Powered</span>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200">
          <button
            onClick={() => setActiveTab('basic')}
            className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'basic'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Options de base
          </button>
          <button
            onClick={() => setActiveTab('advanced')}
            className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'advanced'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Options avancées
          </button>
          <button
            onClick={() => setActiveTab('ai')}
            className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'ai'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Nettoyage IA
          </button>
        </div>

        <div className="p-6">
          {/* Basic Options */}
          {activeTab === 'basic' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Présélections rapides</h3>
                <div className="grid md:grid-cols-3 gap-4">
                  {presetOptions.map((preset, index) => (
                    <div
                      key={index}
                      className="p-4 border border-gray-200 rounded-lg hover:border-blue-300 cursor-pointer transition-colors"
                      onClick={() => applyPreset(preset.options)}
                    >
                      <h4 className="font-medium text-gray-900 mb-1">{preset.name}</h4>
                      <p className="text-sm text-gray-600">{preset.description}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Options principales</h3>
                <div className="space-y-4">
                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={options.removeDuplicates}
                      onChange={(e) => handleOptionChange('removeDuplicates', e.target.checked)}
                      className="w-5 h-5 text-blue-600 rounded"
                    />
                    <div>
                      <div className="font-medium text-gray-900">Suppression des doublons</div>
                      <div className="text-sm text-gray-600">Matching flou intelligent pour détecter les variations</div>
                    </div>
                  </label>
                  
                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={options.standardizeNames}
                      onChange={(e) => handleOptionChange('standardizeNames', e.target.checked)}
                      className="w-5 h-5 text-blue-600 rounded"
                    />
                    <div>
                      <div className="font-medium text-gray-900">Standardisation des noms</div>
                      <div className="text-sm text-gray-600">Correction de la casse et des espaces</div>
                    </div>
                  </label>
                  
                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={options.validateEmails}
                      onChange={(e) => handleOptionChange('validateEmails', e.target.checked)}
                      className="w-5 h-5 text-blue-600 rounded"
                    />
                    <div>
                      <div className="font-medium text-gray-900">Validation des emails</div>
                      <div className="text-sm text-gray-600">Vérification syntaxe et domaines valides</div>
                    </div>
                  </label>
                  
                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={options.standardizePhones}
                      onChange={(e) => handleOptionChange('standardizePhones', e.target.checked)}
                      className="w-5 h-5 text-blue-600 rounded"
                    />
                    <div>
                      <div className="font-medium text-gray-900">Standardisation téléphones</div>
                      <div className="text-sm text-gray-600">Format international uniforme</div>
                    </div>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Advanced Options */}
          {activeTab === 'advanced' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Paramètres avancés</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Seuil de matching flou (0.1 - 1.0)
                    </label>
                    <div className="flex items-center space-x-4">
                      <input
                        type="range"
                        min="0.1"
                        max="1.0"
                        step="0.1"
                        value={options.fuzzyThreshold || 0.8}
                        onChange={(e) => handleOptionChange('fuzzyThreshold', parseFloat(e.target.value))}
                        className="flex-1"
                      />
                      <span className="text-sm font-medium text-gray-900 w-12">
                        {options.fuzzyThreshold || 0.8}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Plus le seuil est élevé, plus la détection de doublons est stricte
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Champs à analyser pour les doublons
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {['nom', 'prenom', 'email', 'telephone', 'adresse', 'entreprise'].map(field => (
                        <label key={field} className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            checked={options.duplicateFields?.includes(field) || false}
                            onChange={(e) => {
                              const currentFields = options.duplicateFields || [];
                              const newFields = e.target.checked
                                ? [...currentFields, field]
                                : currentFields.filter(f => f !== field);
                              handleOptionChange('duplicateFields', newFields);
                            }}
                            className="w-4 h-4 text-blue-600 rounded"
                          />
                          <span className="text-sm text-gray-700 capitalize">{field}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Correction d'erreurs typographiques
                    </label>
                    <div className="space-y-2">
                      <label className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={options.fixTypos !== false}
                          onChange={(e) => handleOptionChange('fixTypos', e.target.checked)}
                          className="w-4 h-4 text-blue-600 rounded"
                        />
                        <span className="text-sm text-gray-700">Corriger les fautes de frappe courantes</span>
                      </label>
                      <label className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={options.fixAccents !== false}
                          onChange={(e) => handleOptionChange('fixAccents', e.target.checked)}
                          className="w-4 h-4 text-blue-600 rounded"
                        />
                        <span className="text-sm text-gray-700">Corriger les accents manquants</span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* AI Options */}
          {activeTab === 'ai' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Nettoyage personnalisé avec IA</h3>
                <p className="text-gray-600 mb-4">
                  Utilisez des prompts en langage naturel pour des nettoyages spécifiques
                </p>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Prompt personnalisé
                    </label>
                    <textarea
                      value={options.customPrompt || ''}
                      onChange={(e) => handleOptionChange('customPrompt', e.target.value)}
                      placeholder="Ex: Mettre tous les noms en majuscules, supprimer les accents, standardiser les formats de téléphone..."
                      className="w-full p-3 border border-gray-300 rounded-lg resize-none"
                      rows={4}
                    />
                  </div>

                  <div className="bg-blue-50 p-4 rounded-lg">
                    <h4 className="font-medium text-blue-900 mb-2">Exemples de prompts</h4>
                    <div className="space-y-2 text-sm text-blue-800">
                      <div>• "Mettre tous les noms en majuscules"</div>
                      <div>• "Supprimer les accents des noms"</div>
                      <div>• "Standardiser les formats de téléphone français"</div>
                      <div>• "Corriger les erreurs typographiques courantes"</div>
                      <div>• "Supprimer les espaces en double"</div>
                    </div>
                  </div>

                  <div>
                    <label className="flex items-center space-x-3">
                      <input
                        type="checkbox"
                        checked={options.useAI !== false}
                        onChange={(e) => handleOptionChange('useAI', e.target.checked)}
                        className="w-5 h-5 text-blue-600 rounded"
                      />
                      <div>
                        <div className="font-medium text-gray-900">Utiliser l'IA pour le nettoyage</div>
                        <div className="text-sm text-gray-600">Analyse intelligente des données avec GPT</div>
                      </div>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="p-6 border-t border-gray-200 bg-gray-50">
          <div className="flex justify-between items-center">
            <div className="text-sm text-gray-600">
              {options.removeDuplicates && <span className="inline-block bg-blue-100 text-blue-800 px-2 py-1 rounded mr-2">Doublons</span>}
              {options.standardizeNames && <span className="inline-block bg-green-100 text-green-800 px-2 py-1 rounded mr-2">Noms</span>}
              {options.validateEmails && <span className="inline-block bg-yellow-100 text-yellow-800 px-2 py-1 rounded mr-2">Emails</span>}
              {options.customPrompt && <span className="inline-block bg-purple-100 text-purple-800 px-2 py-1 rounded">IA</span>}
            </div>
            
            <button
              onClick={onStartCleaning}
              disabled={isProcessing}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center"
            >
              {isProcessing ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Traitement...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5 mr-2" />
                  Lancer le nettoyage
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CleaningConfig; 