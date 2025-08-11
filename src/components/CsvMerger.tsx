import React, { useState, useCallback } from 'react';
import { Upload, FileText, Download, X, CheckCircle, AlertCircle, Merge } from 'lucide-react';

interface CsvFile {
  id: string;
  name: string;
  size: number;
  content?: string[][];
  headers?: string[];
}

interface CsvMergerProps {
  onNavigate?: (page: string) => void;
}

const CsvMerger: React.FC<CsvMergerProps> = ({ onNavigate }) => {
  const [files, setFiles] = useState<CsvFile[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [mergedData, setMergedData] = useState<string[][]>([]);
  const [mergedHeaders, setMergedHeaders] = useState<string[]>([]);
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');

  // Gestion du drag & drop
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const droppedFiles = Array.from(e.dataTransfer.files);
    handleFiles(droppedFiles);
  }, []);

  // Gestion de la sélection de fichiers
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    handleFiles(selectedFiles);
  };

  // Fonction robuste pour parser une ligne CSV
  const parseCsvLine = (line: string, lineIndex: number): string[] => {
    const values: string[] = [];
    let current = '';
    let inQuotes = false;
    let i = 0;
    
    while (i < line.length) {
      const char = line[i];
      
      if (char === '"') {
        if (inQuotes) {
          // Vérifier si c'est un guillemet échappé
          if (i + 1 < line.length && line[i + 1] === '"') {
            current += '"';
            i += 2;
          } else {
            // Fin des guillemets
            inQuotes = false;
            i++;
          }
        } else {
          // Début des guillemets
          inQuotes = true;
          i++;
        }
      } else if ((char === ',' || char === ';') && !inQuotes) {
        // Fin de champ (support virgule et point-virgule)
        values.push(current.trim());
        current = '';
        i++;
      } else {
        // Caractère normal
        current += char;
        i++;
      }
    }
    
    // Ajouter le dernier champ
    values.push(current.trim());
    
    return values;
  };

  // Fonction pour détecter le séparateur utilisé
  const detectSeparator = (text: string): string => {
    const lines = text.split('\n').slice(0, 5); // Analyser les 5 premières lignes
    let commaCount = 0;
    let semicolonCount = 0;
    
    lines.forEach(line => {
      // Compter les virgules et points-virgules (hors guillemets)
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        if (line[i] === '"') {
          inQuotes = !inQuotes;
        } else if (!inQuotes) {
          if (line[i] === ',') commaCount++;
          if (line[i] === ';') semicolonCount++;
        }
      }
    });
    
    // Retourner le séparateur le plus fréquent
    return semicolonCount > commaCount ? ';' : ',';
  };

  // Fonction de lecture de fichier CSV améliorée
  const readCsvFile = (file: File): Promise<string[][]> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        try {
          const text = e.target?.result as string;
          
          // Normaliser les fins de ligne
          const normalizedText = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
          const lines = normalizedText.split('\n').filter(line => line.trim() !== '');
          
          if (lines.length === 0) {
            resolve([]);
            return;
          }

          // Détecter le séparateur
          const separator = detectSeparator(normalizedText);
          console.log(`🔍 Séparateur détecté pour ${file.name}: "${separator}"`);

          const csvData: string[][] = [];
          
          for (let i = 0; i < lines.length; i++) {
            try {
              const parsedLine = parseCsvLine(lines[i], i);
              if (parsedLine.length > 0) {
                csvData.push(parsedLine);
              }
            } catch (error) {
              console.warn(`Erreur lors du parsing de la ligne ${i + 1}:`, error);
              // Ajouter une ligne vide en cas d'erreur
              csvData.push(['']);
            }
          }
          
          resolve(csvData);
        } catch (error) {
          reject(new Error(`Erreur lors de la lecture du fichier: ${error}`));
        }
      };
      
      reader.onerror = () => reject(new Error('Erreur de lecture du fichier'));
      reader.readAsText(file, 'UTF-8');
    });
  };

  // Fonction de validation des fichiers CSV
  const validateCsvStructure = (content: string[][], fileName: string): { valid: boolean; error?: string } => {
    if (content.length === 0) {
      return { valid: false, error: 'Fichier vide' };
    }

    const headers = content[0];
    if (headers.length === 0) {
      return { valid: false, error: 'Aucun en-tête trouvé' };
    }

    // Vérifier que les en-têtes ne sont pas vides
    const emptyHeaders = headers.filter(header => !header || header.trim() === '');
    if (emptyHeaders.length > 0) {
      console.warn(`⚠️ En-têtes vides détectés dans ${fileName}:`, emptyHeaders);
      // Ne pas rejeter le fichier pour des en-têtes vides, juste les nettoyer
    }

    // Vérifier que toutes les lignes ont le même nombre de colonnes
    const expectedColumns = headers.length;
    const problematicLines: number[] = [];
    
    for (let i = 1; i < content.length; i++) {
      if (content[i].length !== expectedColumns) {
        problematicLines.push(i + 1);
        
        // Si plus de 10 lignes problématiques, arrêter la vérification
        if (problematicLines.length > 10) {
          return { 
            valid: false, 
            error: `Plusieurs lignes ont un nombre de colonnes incorrect. Premières lignes problématiques: ${problematicLines.slice(0, 10).join(', ')}` 
          };
        }
      }
    }
    
    if (problematicLines.length > 0) {
      return { 
        valid: false, 
        error: `Lignes avec nombre de colonnes incorrect: ${problematicLines.join(', ')} (${content[problematicLines[0] - 1].length} au lieu de ${expectedColumns})` 
      };
    }

    return { valid: true };
  };

  // Fonction pour réparer les lignes problématiques
  const repairCsvContent = (content: string[][], fileName: string): string[][] => {
    if (content.length === 0) return content;
    
    const expectedColumns = content[0].length;
    const repairedContent = [content[0]]; // Garder l'en-tête
    
    for (let i = 1; i < content.length; i++) {
      const row = content[i];
      
      // Vérifier si la ligne n'est pas vide ou ne contient que des valeurs vides
      const hasData = row.some(cell => cell && cell.trim() !== '');
      if (!hasData) {
        console.log(`🔧 Ligne ${i + 1} ignorée (vide)`);
        continue;
      }

      // Vérifier si la ligne ne contient pas seulement une date
      const isDateOnly = row.length === 1 && /^\d{2}\/\d{2}\/\d{4}$/.test(row[0].trim());
      if (isDateOnly) {
        console.log(`🔧 Ligne ${i + 1} ignorée (date seulement)`);
        continue;
      }
      
      if (row.length === expectedColumns) {
        // Ligne correcte
        repairedContent.push(row);
      } else if (row.length < expectedColumns) {
        // Ligne avec trop peu de colonnes - ajouter des colonnes vides
        const repairedRow = [...row];
        while (repairedRow.length < expectedColumns) {
          repairedRow.push('');
        }
        repairedContent.push(repairedRow);
        console.warn(`🔧 Ligne ${i + 1} réparée: ${row.length} → ${expectedColumns} colonnes`);
      } else {
        // Ligne avec trop de colonnes - tronquer
        const repairedRow = row.slice(0, expectedColumns);
        repairedContent.push(repairedRow);
        console.warn(`🔧 Ligne ${i + 1} tronquée: ${row.length} → ${expectedColumns} colonnes`);
      }
    }
    
    return repairedContent;
  };

  // Fonction de debug pour afficher les informations de parsing
  const debugCsvContent = (content: string[][], fileName: string) => {
    console.log(`🔍 Debug du fichier ${fileName}:`);
    console.log(`   - Nombre de lignes: ${content.length}`);
    if (content.length > 0) {
      console.log(`   - Nombre de colonnes: ${content[0].length}`);
      console.log(`   - En-têtes:`, content[0]);
      if (content.length > 1) {
        console.log(`   - Première ligne de données:`, content[1]);
        console.log(`   - Nombre de colonnes dans la première ligne: ${content[1].length}`);
      }
      
      // Vérifier les lignes problématiques
      const expectedColumns = content[0].length;
      const problematicLines = [];
      const emptyLines = [];
      const dateOnlyLines = [];
      
      for (let i = 1; i < Math.min(content.length, 20); i++) {
        const row = content[i];
        
        if (row.length !== expectedColumns) {
          problematicLines.push({ line: i + 1, columns: row.length, expected: expectedColumns });
        }
        
        // Vérifier les lignes vides
        const hasData = row.some(cell => cell && cell.trim() !== '');
        if (!hasData) {
          emptyLines.push(i + 1);
        }
        
        // Vérifier les lignes avec seulement une date
        const isDateOnly = row.length === 1 && /^\d{2}\/\d{2}\/\d{4}$/.test(row[0].trim());
        if (isDateOnly) {
          dateOnlyLines.push(i + 1);
        }
      }
      
      if (problematicLines.length > 0) {
        console.warn(`⚠️ Lignes problématiques détectées:`, problematicLines);
      }
      
      if (emptyLines.length > 0) {
        console.log(`📝 Lignes vides détectées: ${emptyLines.length} lignes`);
      }
      
      if (dateOnlyLines.length > 0) {
        console.log(`📅 Lignes avec dates seulement détectées: ${dateOnlyLines.length} lignes`);
      }
    }
  };

  const handleFiles = async (fileList: File[]) => {
    setError('');
    setSuccess('');

    // Vérifier le nombre de fichiers
    if (files.length + fileList.length > 10) {
      setError('Vous ne pouvez pas importer plus de 10 fichiers au total.');
      return;
    }

    // Vérifier les types de fichiers
    const invalidFiles = fileList.filter(file => !file.name.toLowerCase().endsWith('.csv'));
    if (invalidFiles.length > 0) {
      setError(`Fichiers non supportés: ${invalidFiles.map(f => f.name).join(', ')}. Seuls les fichiers CSV sont acceptés.`);
      return;
    }

    const newFiles: CsvFile[] = [];

    for (const file of fileList) {
      try {
        console.log(`📖 Lecture du fichier: ${file.name} (${formatFileSize(file.size)})`);
        const content = await readCsvFile(file);
        
        if (content.length === 0) {
          setError(`Le fichier ${file.name} est vide ou ne contient pas de données valides.`);
          return;
        }
        
        // Debug du contenu
        debugCsvContent(content, file.name);
        
        // Valider la structure du fichier
        const validation = validateCsvStructure(content, file.name);
        if (!validation.valid) {
          console.warn(`⚠️ Problème détecté dans ${file.name}: ${validation.error}`);
          
          // Essayer de réparer automatiquement
          console.log(`🔧 Tentative de réparation automatique pour ${file.name}...`);
          const repairedContent = repairCsvContent(content, file.name);
          
          // Re-valider après réparation
          const repairValidation = validateCsvStructure(repairedContent, file.name);
          if (!repairValidation.valid) {
            setError(`Impossible de réparer le fichier ${file.name}: ${repairValidation.error}`);
            return;
          }
          
          console.log(`✅ Fichier ${file.name} réparé avec succès`);
          content.splice(0, content.length, ...repairedContent);
        }
        
        const headers = content.length > 0 ? content[0] : [];
        console.log(`✅ Fichier ${file.name} lu avec succès: ${content.length} lignes, ${headers.length} colonnes`);
        
        newFiles.push({
          id: `${Date.now()}-${Math.random()}`,
          name: file.name,
          size: file.size,
          content,
          headers
        });
      } catch (error) {
        console.error(`❌ Erreur lors de la lecture du fichier ${file.name}:`, error);
        setError(`Erreur lors de la lecture du fichier ${file.name}: ${error}`);
        return;
      }
    }

    setFiles(prev => [...prev, ...newFiles]);
  };

  const removeFile = (id: string) => {
    setFiles(prev => prev.filter(file => file.id !== id));
    setError('');
    setSuccess('');
  };

  const mergeCsvFiles = async () => {
    if (files.length < 2) {
      setError('Vous devez sélectionner au moins 2 fichiers pour effectuer une fusion.');
      return;
    }

    setIsProcessing(true);
    setError('');
    setSuccess('');

    try {
      console.log('🔄 Début de la fusion...');
      
      // Collecter toutes les colonnes uniques
      const allHeaders = new Set<string>();
      files.forEach(file => {
        if (file.headers) {
          file.headers.forEach(header => {
            if (header && header.trim() !== '') {
              allHeaders.add(header.trim());
            }
          });
        }
      });

      const mergedHeaders = Array.from(allHeaders);
      console.log(`📊 Colonnes uniques trouvées: ${mergedHeaders.length}`, mergedHeaders);
      setMergedHeaders(mergedHeaders);

      // Fusionner les données
      const mergedData: string[][] = [];
      let totalRows = 0;
      
      files.forEach((file, fileIndex) => {
        console.log(`📁 Traitement du fichier ${file.name}...`);
        
        if (file.content && file.content.length > 1) { // Skip header row
          const dataRows = file.content.slice(1); // Exclure l'en-tête
          console.log(`   - ${dataRows.length} lignes de données à traiter`);
          
          dataRows.forEach((row, rowIndex) => {
            try {
              // Vérifier si la ligne n'est pas vide ou ne contient que des valeurs vides
              const hasData = row.some(cell => cell && cell.trim() !== '');
              if (!hasData) {
                console.log(`   - Ligne ${rowIndex + 1} ignorée (vide)`);
                return;
              }

              // Vérifier si la ligne ne contient pas seulement une date
              const isDateOnly = row.length === 1 && /^\d{2}\/\d{2}\/\d{4}$/.test(row[0].trim());
              if (isDateOnly) {
                console.log(`   - Ligne ${rowIndex + 1} ignorée (date seulement)`);
                return;
              }

              const mergedRow: string[] = [];
              
              mergedHeaders.forEach(header => {
                const headerIndex = file.headers?.findIndex(h => h && h.trim() === header) ?? -1;
                let value = '';
                
                if (headerIndex >= 0 && headerIndex < row.length) {
                  value = row[headerIndex] || '';
                }
                
                mergedRow.push(value);
              });
              
              // Vérifier si la ligne fusionnée contient des données
              const hasMergedData = mergedRow.some(cell => cell && cell.trim() !== '');
              if (hasMergedData) {
                mergedData.push(mergedRow);
                totalRows++;
              }
            } catch (error) {
              console.warn(`⚠️ Erreur lors du traitement de la ligne ${rowIndex + 1} du fichier ${file.name}:`, error);
              // Ne pas ajouter de ligne vide en cas d'erreur
            }
          });
        } else {
          console.warn(`⚠️ Fichier ${file.name} ne contient pas de données (seulement l'en-tête ou vide)`);
        }
      });

      console.log(`✅ Fusion terminée: ${totalRows} lignes fusionnées`);
      setMergedData(mergedData);
      setSuccess(`Fusion réussie ! ${mergedData.length} lignes fusionnées avec ${mergedHeaders.length} colonnes.`);
      
    } catch (error) {
      console.error('❌ Erreur lors de la fusion:', error);
      setError(`Erreur lors de la fusion: ${error}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadMergedCsv = () => {
    if (mergedData.length === 0) {
      setError('Aucune donnée fusionnée à télécharger.');
      return;
    }

    try {
      // Créer le contenu CSV avec gestion des caractères spéciaux
      const csvContent = [
        mergedHeaders.map(header => `"${header.replace(/"/g, '""')}"`).join(','),
        ...mergedData.map(row => 
          row.map(cell => {
            // Échapper les guillemets et entourer de guillemets si nécessaire
            const escapedCell = cell.replace(/"/g, '""');
            return `"${escapedCell}"`;
          }).join(',')
        )
      ].join('\n');

      // Ajouter le BOM UTF-8 pour Excel
      const BOM = '\uFEFF';
      const csvWithBOM = BOM + csvContent;

      // Créer le blob et télécharger
      const blob = new Blob([csvWithBOM], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `fusion_csv_${new Date().toISOString().split('T')[0]}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      setSuccess('Fichier fusionné téléchargé avec succès !');
    } catch (error) {
      setError(`Erreur lors du téléchargement: ${error}`);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <div className="flex items-center space-x-3 mb-4">
          <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-pink-600 rounded-lg flex items-center justify-center">
            <Merge className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Fusion Intelligente de CSV</h1>
            <p className="text-gray-600">Fusionnez plusieurs fichiers CSV avec des colonnes différentes</p>
          </div>
        </div>
      </div>

      {/* Zone de drag & drop */}
      <div
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
          isDragging
            ? 'border-purple-400 bg-purple-50'
            : 'border-gray-300 hover:border-purple-400 hover:bg-gray-50'
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
        <div className="text-lg font-medium text-gray-900 mb-2">
          Glissez-déposez vos fichiers CSV ici
        </div>
        <p className="text-gray-600 mb-4">
          ou cliquez pour sélectionner jusqu'à 10 fichiers CSV
        </p>
        <input
          type="file"
          multiple
          accept=".csv"
          onChange={handleFileSelect}
          className="hidden"
          id="file-input"
        />
        <label
          htmlFor="file-input"
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 cursor-pointer"
        >
          <FileText className="w-4 h-4 mr-2" />
          Sélectionner des fichiers
        </label>
      </div>

      {/* Messages d'erreur et de succès */}
      {error && (
        <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-md">
          <div className="flex">
            <AlertCircle className="w-5 h-5 text-red-400 mr-2" />
            <p className="text-red-800">{error}</p>
          </div>
        </div>
      )}

      {success && (
        <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-md">
          <div className="flex">
            <CheckCircle className="w-5 h-5 text-green-400 mr-2" />
            <p className="text-green-800">{success}</p>
          </div>
        </div>
      )}

      {/* Liste des fichiers */}
      {files.length > 0 && (
        <div className="mt-8">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Fichiers sélectionnés ({files.length}/10)
          </h3>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {files.map((file) => (
              <div
                key={file.id}
                className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2">
                      <FileText className="w-4 h-4 text-gray-400" />
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {file.name}
                      </p>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      {formatFileSize(file.size)} • {file.content ? file.content.length - 1 : 0} lignes
                    </p>
                    {file.headers && (
                      <p className="text-xs text-gray-500">
                        {file.headers.length} colonnes
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => removeFile(file.id)}
                    className="ml-2 text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bouton de fusion */}
      {files.length >= 2 && (
        <div className="mt-8">
          <button
            onClick={mergeCsvFiles}
            disabled={isProcessing}
            className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-purple-600 hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-purple-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isProcessing ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Fusion en cours...
              </>
            ) : (
              <>
                <Merge className="w-4 h-4 mr-2" />
                Fusionner les fichiers
              </>
            )}
          </button>
        </div>
      )}

      {/* Résultats de la fusion */}
      {mergedData.length > 0 && (
        <div className="mt-8">
          <div className="bg-white border border-gray-200 rounded-lg p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">
                Résultats de la fusion
              </h3>
              <button
                onClick={downloadMergedCsv}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
              >
                <Download className="w-4 h-4 mr-2" />
                Télécharger
              </button>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              <div className="bg-gray-50 p-3 rounded-md">
                <p className="text-sm text-gray-500">Fichiers fusionnés</p>
                <p className="text-lg font-semibold text-gray-900">{files.length}</p>
              </div>
              <div className="bg-gray-50 p-3 rounded-md">
                <p className="text-sm text-gray-500">Lignes totales</p>
                <p className="text-lg font-semibold text-gray-900">{mergedData.length}</p>
              </div>
              <div className="bg-gray-50 p-3 rounded-md">
                <p className="text-sm text-gray-500">Colonnes uniques</p>
                <p className="text-lg font-semibold text-gray-900">{mergedHeaders.length}</p>
              </div>
              <div className="bg-gray-50 p-3 rounded-md">
                <p className="text-sm text-gray-500">Taille estimée</p>
                <p className="text-lg font-semibold text-gray-900">
                  {formatFileSize(mergedData.length * mergedHeaders.length * 50)}
                </p>
              </div>
            </div>

            {/* Aperçu des colonnes */}
            <div className="mb-6">
              <h4 className="text-sm font-medium text-gray-900 mb-2">Colonnes fusionnées:</h4>
              <div className="flex flex-wrap gap-2">
                {mergedHeaders.map((header, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800"
                  >
                    {header}
                  </span>
                ))}
              </div>
            </div>

            {/* Aperçu des données */}
            {mergedData.length > 0 && (
              <div>
                <h4 className="text-sm font-medium text-gray-900 mb-2">
                  Aperçu des données (premières 5 lignes):
                </h4>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        {mergedHeaders.map((header, index) => (
                          <th
                            key={index}
                            className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                          >
                            {header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {mergedData.slice(0, 5).map((row, rowIndex) => (
                        <tr key={rowIndex}>
                          {row.map((cell, cellIndex) => (
                            <td
                              key={cellIndex}
                              className="px-3 py-2 text-sm text-gray-900 max-w-xs truncate"
                              title={cell}
                            >
                              {cell || '-'}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CsvMerger; 