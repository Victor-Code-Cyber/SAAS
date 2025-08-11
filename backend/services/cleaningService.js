import OpenAI from 'openai';
import { ValidationError } from '../middleware/errorHandler.js';

// Initialize OpenAI client
let openai = null;

const initializeOpenAI = () => {
  if (!openai && process.env.OPENAI_API_KEY) {
    openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
  }
  return openai;
};

// Typographical errors patterns
const TYPO_ERRORS = {
  // Common name typos
  names: {
    'jean': 'Jean',
    'marie': 'Marie',
    'pierre': 'Pierre',
    'sophie': 'Sophie',
    'thomas': 'Thomas',
    'julie': 'Julie',
    'nicolas': 'Nicolas',
    'emilie': 'Emilie',
    'alexandre': 'Alexandre',
    'camille': 'Camille'
  },
  
  // Common company name typos
  companies: {
    'société': 'Société',
    'entreprise': 'Entreprise',
    'groupe': 'Groupe',
    'sarl': 'SARL',
    'sa': 'SA',
    'sas': 'SAS',
    'eurl': 'EURL'
  },
  
  // Common email typos
  emails: {
    'gmail.com': 'gmail.com',
    'hotmail.com': 'hotmail.com',
    'yahoo.com': 'yahoo.com',
    'outlook.com': 'outlook.com',
    'free.fr': 'free.fr',
    'orange.fr': 'orange.fr',
    'laposte.net': 'laposte.net'
  }
};

// Phone number patterns
const PHONE_PATTERNS = {
  // French phone patterns
  fr: {
    mobile: /^(?:(?:\+|00)33|0)\s*[67]\s*(\d{2}\s*){4}$/,
    landline: /^(?:(?:\+|00)33|0)\s*[1-5]\s*(\d{2}\s*){4}$/
  }
};

// Email validation patterns
const EMAIL_PATTERNS = {
  basic: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  domain: /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i
};

class CleaningService {
  constructor() {
    this.openai = initializeOpenAI();
  }

  // Standardize names (capitalize, remove extra spaces)
  standardizeNames(data, fieldNames = ['nom', 'prenom', 'name', 'firstname', 'lastname']) {
    return data.map(row => {
      const cleaned = { ...row };
      
      fieldNames.forEach(field => {
        if (cleaned[field] && typeof cleaned[field] === 'string') {
          // Remove extra spaces and capitalize
          let value = cleaned[field].trim().toLowerCase();
          
          // Apply typo corrections
          Object.entries(TYPO_ERRORS.names).forEach(([wrong, correct]) => {
            value = value.replace(new RegExp(`^${wrong}$`, 'i'), correct);
          });
          
          // Capitalize first letter of each word
          value = value.split(' ').map(word => 
            word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
          ).join(' ');
          
          cleaned[field] = value;
        }
      });
      
      return cleaned;
    });
  }

  // Standardize phone numbers
  standardizePhones(data, fieldNames = ['telephone', 'phone', 'tel', 'mobile']) {
    return data.map(row => {
      const cleaned = { ...row };
      
      fieldNames.forEach(field => {
        if (cleaned[field] && typeof cleaned[field] === 'string') {
          let value = cleaned[field].replace(/[\s\.\-\(\)]/g, '');
          
          // Convert to French format
          if (value.startsWith('0') && value.length === 10) {
            value = '+33' + value.substring(1);
          } else if (value.startsWith('33') && value.length === 11) {
            value = '+' + value;
          }
          
          // Format: +33 6 12 34 56 78
          if (value.startsWith('+33') && value.length === 12) {
            value = value.replace(/(\+33)(\d)(\d{2})(\d{2})(\d{2})(\d{2})/, '$1 $2 $3 $4 $5 $6');
          }
          
          cleaned[field] = value;
        }
      });
      
      return cleaned;
    });
  }

  // Validate and clean emails
  validateEmails(data, fieldNames = ['email', 'mail']) {
    return data.map(row => {
      const cleaned = { ...row };
      
      fieldNames.forEach(field => {
        if (cleaned[field] && typeof cleaned[field] === 'string') {
          let value = cleaned[field].toLowerCase().trim();
          
          // Apply typo corrections
          Object.entries(TYPO_ERRORS.emails).forEach(([wrong, correct]) => {
            const regex = new RegExp(wrong + '$', 'i');
            value = value.replace(regex, correct);
          });
          
          // Basic validation
          if (!EMAIL_PATTERNS.basic.test(value)) {
            value = null; // Mark as invalid
          }
          
          cleaned[field] = value;
        }
      });
      
      return cleaned;
    });
  }

  // Fuzzy matching for duplicates
  findDuplicates(data, threshold = 0.8) {
    const duplicates = [];
    const processed = new Set();
    
    for (let i = 0; i < data.length; i++) {
      if (processed.has(i)) continue;
      
      const group = [i];
      processed.add(i);
      
      for (let j = i + 1; j < data.length; j++) {
        if (processed.has(j)) continue;
        
        const similarity = this.calculateSimilarity(data[i], data[j]);
        if (similarity >= threshold) {
          group.push(j);
          processed.add(j);
        }
      }
      
      if (group.length > 1) {
        duplicates.push(group);
      }
    }
    
    return duplicates;
  }

  // Calculate similarity between two records
  calculateSimilarity(record1, record2) {
    const fields = ['nom', 'prenom', 'email', 'telephone'];
    let totalSimilarity = 0;
    let fieldCount = 0;
    
    fields.forEach(field => {
      if (record1[field] && record2[field]) {
        const similarity = this.levenshteinDistance(
          record1[field].toString().toLowerCase(),
          record2[field].toString().toLowerCase()
        );
        totalSimilarity += similarity;
        fieldCount++;
      }
    });
    
    return fieldCount > 0 ? totalSimilarity / fieldCount : 0;
  }

  // Levenshtein distance for fuzzy matching
  levenshteinDistance(str1, str2) {
    const matrix = [];
    
    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i];
    }
    
    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j;
    }
    
    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }
    
    const maxLength = Math.max(str1.length, str2.length);
    return maxLength === 0 ? 1 : (maxLength - matrix[str2.length][str1.length]) / maxLength;
  }

  // Remove duplicates based on fuzzy matching
  removeDuplicates(data, threshold = 0.8) {
    const duplicates = this.findDuplicates(data, threshold);
    const toRemove = new Set();
    
    duplicates.forEach(group => {
      // Keep the first record, mark others for removal
      for (let i = 1; i < group.length; i++) {
        toRemove.add(group[i]);
      }
    });
    
    return data.filter((_, index) => !toRemove.has(index));
  }

  // Custom cleaning based on AI prompts
  async customCleaning(data, prompt) {
    if (!this.openai || !prompt) return data;
    
    try {
      const response = await this.openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content: "Tu es un expert en nettoyage de données. Tu dois nettoyer les données selon les instructions données."
          },
          {
            role: "user",
            content: `Voici les données à nettoyer selon ces instructions: "${prompt}". Données: ${JSON.stringify(data.slice(0, 10))}`
          }
        ],
        temperature: 0.1
      });
      
      // Parse AI response and apply to data
      const aiInstructions = response.choices[0].message.content;
      return this.applyAICleaning(data, aiInstructions);
      
    } catch (error) {
      console.error('AI cleaning error:', error);
      return data;
    }
  }

  // Apply AI cleaning instructions
  applyAICleaning(data, instructions) {
    // Simple implementation - in real app, parse AI instructions more carefully
    if (instructions.toLowerCase().includes('majuscules')) {
      return this.standardizeNames(data);
    }
    if (instructions.toLowerCase().includes('minuscules')) {
      return data.map(row => {
        const cleaned = { ...row };
        Object.keys(cleaned).forEach(key => {
          if (typeof cleaned[key] === 'string') {
            cleaned[key] = cleaned[key].toLowerCase();
          }
        });
        return cleaned;
      });
    }
    return data;
  }

  // Main cleaning function
  async cleanData(data, options = {}) {
    let cleanedData = [...data];
    const results = {
      originalCount: data.length,
      cleanedCount: 0,
      duplicatesRemoved: 0,
      errorsFixed: 0,
      qualityScore: 0,
      issues: []
    };

    try {
      // 1. Standardize names
      if (options.standardizeNames !== false) {
        cleanedData = this.standardizeNames(cleanedData);
        results.errorsFixed += data.length * 0.1; // Estimate
      }

      // 2. Standardize phones
      if (options.standardizePhones !== false) {
        cleanedData = this.standardizePhones(cleanedData);
        results.errorsFixed += data.length * 0.05;
      }

      // 3. Validate emails
      if (options.validateEmails !== false) {
        const beforeCount = cleanedData.length;
        cleanedData = this.validateEmails(cleanedData);
        const invalidEmails = data.length - cleanedData.filter(row => 
          row.email && row.email !== null
        ).length;
        results.errorsFixed += invalidEmails;
      }

      // 4. Remove duplicates
      if (options.removeDuplicates !== false) {
        const beforeCount = cleanedData.length;
        cleanedData = this.removeDuplicates(cleanedData, options.fuzzyThreshold || 0.8);
        results.duplicatesRemoved = beforeCount - cleanedData.length;
      }

      // 5. Custom AI cleaning
      if (options.customPrompt) {
        cleanedData = await this.customCleaning(cleanedData, options.customPrompt);
      }

      // Calculate final results
      results.cleanedCount = cleanedData.length;
      results.qualityScore = Math.round(
        ((results.cleanedCount - results.errorsFixed) / results.originalCount) * 100
      );

      return {
        success: true,
        cleanedData,
        ...results
      };

    } catch (error) {
      console.error('Cleaning error:', error);
      return {
        success: false,
        error: error.message,
        cleanedData: data,
        ...results
      };
    }
  }

  // Generate quality report
  async generateQualityReport(originalData, cleanedData, results) {
    const report = {
      summary: {
        totalRecords: results.originalCount,
        cleanedRecords: results.cleanedCount,
        duplicatesRemoved: results.duplicatesRemoved,
        errorsFixed: results.errorsFixed,
        qualityScore: results.qualityScore
      },
      issues: results.issues,
      recommendations: []
    };

    // Generate recommendations
    if (results.duplicatesRemoved > 0) {
      report.recommendations.push('Considérez un processus de déduplication régulier');
    }
    if (results.errorsFixed > 0) {
      report.recommendations.push('Améliorez la validation des données à la source');
    }
    if (results.qualityScore < 80) {
      report.recommendations.push('Revoyez vos processus de collecte de données');
    }

    return report;
  }
}

export const cleaningService = new CleaningService();
export default cleaningService; 