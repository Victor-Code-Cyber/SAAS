import axios from 'axios';
import csv from 'csv-parser';
import fs from 'fs';
import { createObjectCsvWriter } from 'csv-writer';

class EnrichmentService {
  constructor() {
    this.apiBaseUrl = 'https://recherche-entreprises.api.gouv.fr';
    this.rateLimit = 7; // 7 requêtes par seconde max
    this.requestQueue = [];
    this.lastRequestTime = 0;
  }

  /**
   * Enrichit un fichier CSV avec les données de l'API Entreprise
   * @param {string} inputFilePath - Chemin vers le fichier CSV d'entrée
   * @param {string} outputFilePath - Chemin vers le fichier CSV de sortie
   * @param {Object} options - Options de configuration
   * @returns {Promise<Object>} - Résultats de l'enrichissement
   */
  async enrichCSV(inputFilePath, outputFilePath, options = {}) {
    const {
      companyColumn = 'nom_entreprise',
      sirenColumn = 'siren',
      batchSize = 5,
      delayBetweenBatches = 5000,
      maxRetries = 3,
      useWebScraping = true
    } = options;

    console.log(`🚀 Début de l'enrichissement: ${inputFilePath}`);
    
    try {
      // Lire le fichier CSV d'entrée
      console.log('📖 Lecture du fichier CSV...');
      const inputData = await this.readCSV(inputFilePath);
      console.log(`📊 ${inputData.length} lignes à traiter`);

      // Vérifier les colonnes
      if (!inputData.length) {
        throw new Error('Fichier CSV vide');
      }

      const headers = Object.keys(inputData[0]);
      console.log('📋 Headers détectés:', headers);
      
      const hasCompanyColumn = headers.includes(companyColumn);
      const hasSirenColumn = headers.includes(sirenColumn);

      if (!hasCompanyColumn && !hasSirenColumn) {
        throw new Error(`Colonnes requises non trouvées. Attendu: "${companyColumn}" ou "${sirenColumn}"`);
      }

      // Préparer le writer CSV avec les nouveaux champs
      const enrichedHeaders = [
        ...headers,
        'siren_enrichi',
        'nom_complet',
        'adresse',
        'code_postal',
        'commune',
        'region',
        'categorie_entreprise',
        'activite_principale',
        'code_naf',
        'description_activite',
        'tranche_effectif_salarie',
        'etat_administratif',
        'latitude',
        'longitude',
        'statut_recherche',
        // Nouveaux champs
        'email_pro',
        'site_web',
        'telephone',
        'secteur_activite',
        'chiffre_affaires',
        'resultat_net',
        'effectif_exact',
        'date_creation',
        'capital_social'
      ];

      const csvWriter = createObjectCsvWriter({
        path: outputFilePath,
        header: enrichedHeaders.map(header => ({ id: header, title: header }))
      });

      const results = {
        totalRows: inputData.length,
        processedRows: 0,
        enrichedRows: 0,
        notFoundRows: 0,
        errorRows: 0,
        errors: []
      };

      // Traiter les données par lots
      for (let i = 0; i < inputData.length; i += batchSize) {
        const batch = inputData.slice(i, i + batchSize);
        console.log(`📦 Traitement du lot ${Math.floor(i / batchSize) + 1}/${Math.ceil(inputData.length / batchSize)}`);

        try {
          const enrichedBatch = await this.processBatch(batch, {
            companyColumn,
            sirenColumn,
            maxRetries,
            useWebScraping
          });

          // Écrire le lot enrichi
          await csvWriter.writeRecords(enrichedBatch);

          // Mettre à jour les statistiques
          results.processedRows += batch.length;
          results.enrichedRows += enrichedBatch.filter(row => row.statut_recherche === 'trouvé').length;
          results.notFoundRows += enrichedBatch.filter(row => row.statut_recherche === 'non_trouvé').length;
          results.errorRows += enrichedBatch.filter(row => row.statut_recherche === 'erreur').length;

        } catch (error) {
          console.error(`❌ Erreur lors du traitement du lot:`, error);
          results.errors.push({
            batch: i / batchSize + 1,
            error: error.message
          });
        }

        // Attendre entre les lots
        if (i + batchSize < inputData.length) {
          await this.delay(delayBetweenBatches);
        }
      }

      console.log(`✅ Enrichissement terminé: ${outputFilePath}`);
      return results;

    } catch (error) {
      console.error('❌ Erreur lors de l\'enrichissement CSV:', error);
      throw error;
    }
  }

  /**
   * Traite un lot d'entreprises
   */
  async processBatch(batch, options) {
    const {
      companyColumn,
      sirenColumn,
      maxRetries,
      useWebScraping
    } = options;

    const enrichedBatch = [];

    for (const row of batch) {
      let searchTerm = row[sirenColumn] || row[companyColumn];
      let retries = 0;
      let success = false;

      while (retries < maxRetries && !success) {
        try {
          // Recherche via API Entreprise
          const companyData = await this.searchCompany(searchTerm);
          
          if (!companyData) {
            throw new Error('Entreprise non trouvée');
          }

          // Données de base
          const enrichedRow = {
            ...row,
            ...this.extractCompanyData(companyData)
          };

          // Web scraping si activé
          if (useWebScraping && enrichedRow.siren_enrichi) {
            const webData = await this.searchWebData(enrichedRow.siren_enrichi, enrichedRow.nom_complet);
            if (webData) {
              Object.entries(webData).forEach(([key, value]) => {
                if (value) enrichedRow[key] = value;
              });
            }
          }

          enrichedRow.statut_recherche = 'trouvé';
          enrichedBatch.push(enrichedRow);
          success = true;

        } catch (error) {
          retries++;
          if (retries === maxRetries) {
            console.warn(`⚠️ Échec de l'enrichissement après ${maxRetries} tentatives pour: ${searchTerm}`);
            enrichedBatch.push({
              ...row,
              statut_recherche: 'non_trouvé',
              siren_enrichi: '',
              nom_complet: '',
              adresse: '',
              code_postal: '',
              commune: '',
              region: '',
              categorie_entreprise: '',
              activite_principale: '',
              code_naf: '',
              description_activite: '',
              tranche_effectif_salarie: '',
              etat_administratif: '',
              latitude: '',
              longitude: '',
              email_pro: '',
              site_web: '',
              telephone: '',
              secteur_activite: '',
              chiffre_affaires: '',
              resultat_net: '',
              effectif_exact: '',
              date_creation: '',
              capital_social: ''
            });
          } else {
            await this.delay(1000 * retries); // Attente exponentielle
          }
        }
      }
    }

    return enrichedBatch;
  }

  /**
   * Recherche une entreprise via l'API Entreprise
   */
  async searchCompany(searchTerm, maxRetries = 3) {
    let retries = 0;
    
    while (retries < maxRetries) {
      try {
        await this.rateLimitDelay();

        const response = await axios.get(`${this.apiBaseUrl}/search`, {
          params: {
            q: searchTerm,
            per_page: 1
          }
        });

        if (response.data && response.data.results && response.data.results.length > 0) {
          return response.data.results[0];
        }

        return null;

      } catch (error) {
        retries++;
        if (retries === maxRetries) {
          throw error;
        }
        await this.delay(1000 * retries); // Attente exponentielle
      }
    }
  }

  /**
   * Recherche des informations via web scraping avancé
   */
  async searchWebData(siren, nomEntreprise) {
    const results = {
      email_pro: '',
      site_web: '',
      telephone: '',
      secteur_activite: '',
      chiffre_affaires: '',
      resultat_net: '',
      effectif_exact: '',
      date_creation: '',
      capital_social: ''
    };

    const axiosConfig = {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'fr-FR,fr;q=0.9,en-US;q=0.8,en;q=0.7',
        'Cache-Control': 'no-cache',
        'Pragma': 'no-cache',
        'Upgrade-Insecure-Requests': '1'
      },
      timeout: 10000,
      maxRedirects: 5
    };

    try {
      // 1. Recherche sur Societe.com
      try {
        const societeUrl = `https://www.societe.com/societe/${nomEntreprise.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${siren}.html`;
        const response = await axios.get(societeUrl, axiosConfig);
        
        // Patterns spécifiques
        const emailMatches = response.data.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
        const telMatches = response.data.match(/(?:(?:\+|00)33|0)\s*[1-9](?:[\s.-]*\d{2}){4}/g) || [];
        const webMatches = response.data.match(/https?:\/\/(?:www\.)?[a-zA-Z0-9-]+(?:\.[a-zA-Z]{2,})+(?:\/[^\s<>"]*)?/g) || [];
        
        // Patterns pour les données financières
        const caPattern = /Chiffre d'affaires(?:[^0-9€]*)((?:\d[\d\s]*)+)(?:\s*€)?/i;
        const effectifPattern = /Effectif(?:[^\d]*)(\d+(?:\s*(?:à|-)\s*\d+)?)/i;
        const dateCreationPattern = /Date de création(?:[^0-9]*)(\d{2}\/\d{2}\/\d{4})/i;
        const capitalPattern = /Capital social(?:[^0-9€]*)((?:\d[\d\s]*)+)(?:\s*€)?/i;

        // Extraire et nettoyer les données
        const caMatch = response.data.match(caPattern);
        const effectifMatch = response.data.match(effectifPattern);
        const dateCreationMatch = response.data.match(dateCreationPattern);
        const capitalMatch = response.data.match(capitalPattern);

        // Filtrer et valider les emails
        const validEmails = emailMatches.filter(email => {
          const domain = email.split('@')[1].toLowerCase();
          return !domain.includes('societe.com') && 
                 !domain.includes('google.com') &&
                 !domain.includes('example.com');
        });

        // Filtrer et formater les numéros de téléphone
        const validPhones = telMatches.map(tel => 
          tel.replace(/[\s.-]/g, '').replace(/^00/, '+')
        ).filter(tel => tel.length >= 10);

        // Filtrer les URLs
        const validUrls = webMatches.filter(url => 
          !url.includes('societe.com') &&
          !url.includes('google.com') &&
          !url.includes('facebook.com') &&
          !url.includes('linkedin.com')
        );

        // Assigner les valeurs trouvées
        if (validEmails.length > 0) results.email_pro = validEmails[0];
        if (validPhones.length > 0) results.telephone = validPhones[0];
        if (validUrls.length > 0) results.site_web = validUrls[0];
        if (caMatch) results.chiffre_affaires = caMatch[1].trim().replace(/\s+/g, ' ');
        if (effectifMatch) results.effectif_exact = effectifMatch[1].trim();
        if (dateCreationMatch) results.date_creation = dateCreationMatch[1];
        if (capitalMatch) results.capital_social = capitalMatch[1].trim().replace(/\s+/g, ' ');

      } catch (error) {
        console.warn(`⚠️ Erreur lors du scraping Societe.com:`, error.message);
      }

      // 2. Recherche sur le site web de l'entreprise si disponible
      if (results.site_web && (!results.email_pro || !results.telephone)) {
        try {
          const response = await axios.get(results.site_web, {
            ...axiosConfig,
            timeout: 5000
          });

          // Chercher les pages de contact
          const contactPatterns = [
            /contact/i,
            /nous-contacter/i,
            /about/i,
            /a-propos/i
          ];

          const linkMatches = response.data.match(/href="([^"]+)"/g) || [];
          const contactLinks = [];

          for (const linkMatch of linkMatches) {
            const link = linkMatch.match(/href="([^"]+)"/)[1];
            if (contactPatterns.some(pattern => pattern.test(link))) {
              try {
                const absoluteUrl = new URL(link, results.site_web).href;
                contactLinks.push(absoluteUrl);
              } catch (error) {
                continue;
              }
            }
          }

          // Visiter les pages de contact
          for (const contactLink of contactLinks.slice(0, 2)) {
            try {
              const contactResponse = await axios.get(contactLink, {
                ...axiosConfig,
                timeout: 3000
              });

              // Chercher email et téléphone
              if (!results.email_pro) {
                const emailMatches = contactResponse.data.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || [];
                const validEmails = emailMatches.filter(email => {
                  const domain = email.split('@')[1].toLowerCase();
                  const siteDomain = new URL(results.site_web).hostname.replace('www.', '');
                  return domain.includes(siteDomain) || siteDomain.includes(domain);
                });
                if (validEmails.length > 0) {
                  results.email_pro = validEmails[0];
                }
              }

              if (!results.telephone) {
                const telMatches = contactResponse.data.match(/(?:(?:\+|00)33|0)\s*[1-9](?:[\s.-]*\d{2}){4}/g) || [];
                const validPhones = telMatches.map(tel => 
                  tel.replace(/[\s.-]/g, '').replace(/^00/, '+')
                ).filter(tel => tel.length >= 10);
                if (validPhones.length > 0) {
                  results.telephone = validPhones[0];
                }
              }

              if (results.email_pro && results.telephone) break;
            } catch (error) {
              console.warn(`⚠️ Erreur lors de la visite de la page de contact:`, error.message);
              continue;
            }
          }
        } catch (error) {
          console.warn(`⚠️ Erreur lors de la visite du site web:`, error.message);
        }
      }

      return results;

    } catch (error) {
      console.warn(`⚠️ Erreur lors du web scraping pour ${siren}:`, error.message);
      return results;
    }
  }

  /**
   * Extrait les données d'une entreprise
   */
  extractCompanyData(company) {
    if (!company) return {};

    return {
      siren_enrichi: company.siren || '',
      nom_complet: company.nom_complet || '',
      adresse: company.siege?.adresse || '',
      code_postal: company.siege?.code_postal || '',
      commune: company.siege?.commune || '',
      region: company.siege?.region || '',
      categorie_entreprise: company.categorie_entreprise || '',
      activite_principale: company.activite_principale || '',
      code_naf: this.formatCodeNaf(company.activite_principale) || '',
      description_activite: company.libelle_activite_principale || '',
      tranche_effectif_salarie: company.tranche_effectif_salarie || '',
      etat_administratif: company.etat_administratif || '',
      latitude: company.siege?.latitude || '',
      longitude: company.siege?.longitude || ''
    };
  }

  /**
   * Formate le code NAF
   */
  formatCodeNaf(activitePrincipale) {
    if (!activitePrincipale) return '';
    
    const activiteStr = String(activitePrincipale).trim();
    
    const nafMatch = activiteStr.match(/(\d{2}\.\d{2}[A-Z]?|\d{5}[A-Z]?)/);
    if (nafMatch) {
      return nafMatch[1];
    }
    
    if (activiteStr.length <= 6 && /^\d{2}\.\d{2}[A-Z]?$|^\d{5}[A-Z]?$/.test(activiteStr)) {
      return activiteStr;
    }
    
    const nafInDescription = activiteStr.match(/NAF[:\s]*(\d{2}\.\d{2}[A-Z]?|\d{5}[A-Z]?)/i);
    if (nafInDescription) {
      return nafInDescription[1];
    }
    
    return activiteStr;
  }

  /**
   * Gestion du rate limiting
   */
  async rateLimitDelay() {
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;
    const minDelay = (1000 / this.rateLimit);

    if (timeSinceLastRequest < minDelay) {
      await this.delay(minDelay - timeSinceLastRequest);
    }

    this.lastRequestTime = Date.now();
  }

  /**
   * Utilitaire pour créer un délai
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Lit un fichier CSV
   */
  async readCSV(filePath) {
    return new Promise((resolve, reject) => {
      const results = [];
      fs.createReadStream(filePath)
        .pipe(csv({
          skipEmptyLines: true,
          trim: true
        }))
        .on('data', (data) => results.push(data))
        .on('end', () => resolve(results))
        .on('error', (error) => reject(error));
    });
  }

  /**
   * Valide un fichier CSV avant enrichissement
   */
  async validateCSV(filePath, requiredColumns = []) {
    try {
      const data = await this.readCSV(filePath);
      
      if (!data || data.length === 0) {
        return {
          valid: false,
          error: 'Le fichier CSV est vide'
        };
      }

      const headers = Object.keys(data[0]);
      
      const missingColumns = requiredColumns.filter(col => !headers.includes(col));
      if (missingColumns.length > 0) {
        return {
          valid: false,
          error: `Colonnes manquantes: ${missingColumns.join(', ')}`
        };
      }

      return {
        valid: true,
        rowCount: data.length,
        headers
      };

    } catch (error) {
      return {
        valid: false,
        error: `Erreur lors de la validation du CSV: ${error.message}`
      };
    }
  }
}

export default new EnrichmentService();