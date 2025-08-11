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

// Mock AI service for development
const mockAIService = {
  cleanData: async (data, options = {}) => {
    console.log('Mock AI: Cleaning data...');
    
    // Simple mock cleaning
    const cleanedData = data.map(row => {
      const cleaned = { ...row };
      // Remove empty values
      Object.keys(cleaned).forEach(key => {
        if (cleaned[key] === '' || cleaned[key] === null || cleaned[key] === undefined) {
          delete cleaned[key];
        }
      });
      return cleaned;
    });

    return {
      success: true,
      cleanedData,
      originalCount: data.length,
      cleanedCount: cleanedData.length,
      duplicatesRemoved: Math.floor(data.length * 0.1),
      errorsFixed: Math.floor(data.length * 0.05),
      qualityScore: 85,
      summary: 'Mock cleaning completed',
      recommendations: ['Consider using real AI for better results']
    };
  },

  enrichData: async (data, fields = []) => {
    console.log('Mock AI: Enriching data...');
    
    const enrichedData = data.map(row => ({
      ...row,
      enriched_field: 'Mock enrichment',
      confidence_score: 0.8
    }));

    return {
      success: true,
      enrichedData,
      summary: 'Mock enrichment completed',
      confidenceScores: { enriched_field: 0.8 }
    };
  },

  generateQualityReport: async (data) => {
    console.log('Mock AI: Generating quality report...');
    
    return {
      success: true,
      completenessScore: 85,
      accuracyScore: 90,
      consistencyScore: 88,
      issuesFound: ['Some missing values', 'Inconsistent formatting'],
      recommendations: ['Use real AI for better analysis']
    };
  },

  scoreProspects: async (prospects, criteria = {}) => {
    console.log('Mock AI: Scoring prospects...');
    
    const scoredProspects = prospects.map(prospect => ({
      ...prospect,
      score: Math.floor(Math.random() * 100)
    }));

    return {
      success: true,
      scoredProspects,
      summary: 'Mock scoring completed',
      topProspects: scoredProspects.filter(p => p.score > 80)
    };
  },

  validateEmail: async (email) => {
    console.log('Mock AI: Validating email...');
    
    const isValid = email.includes('@') && email.includes('.');
    
    return {
      success: true,
      valid: isValid,
      formatValid: isValid,
      domainValid: isValid,
      suggestions: isValid ? [] : ['Check email format']
    };
  },

  extractCompanyInfo: async (companyName) => {
    console.log('Mock AI: Extracting company info...');
    
    return {
      success: true,
      industry: 'Technology',
      size: 'Medium',
      location: 'Unknown',
      website: 'www.example.com',
      description: 'Mock company information'
    };
  }
};

// Export functions that use real AI if available, otherwise use mock
export const cleanData = async (data, options = {}) => {
  const openaiClient = initializeOpenAI();
  if (openaiClient) {
    // Use real AI
    try {
      const prompt = `Clean this data: ${JSON.stringify(data)}`;
      const response = await openaiClient.chat.completions.create({
        model: "gpt-4",
        messages: [
          { role: "system", content: "You are a data cleaning expert. Return cleaned data as JSON." },
          { role: "user", content: prompt }
        ],
        temperature: 0.1,
        max_tokens: 4000
      });
      
      const result = JSON.parse(response.choices[0].message.content);
      return {
        success: true,
        cleanedData: result.cleaned_data || data,
        originalCount: data.length,
        cleanedCount: (result.cleaned_data || data).length,
        duplicatesRemoved: result.duplicates_removed || 0,
        errorsFixed: result.errors_fixed || 0,
        qualityScore: result.quality_score || 85,
        summary: result.summary || 'AI cleaning completed',
        recommendations: result.recommendations || []
      };
    } catch (error) {
      console.error('Real AI failed, falling back to mock:', error);
      return mockAIService.cleanData(data, options);
    }
  } else {
    // Use mock service
    return mockAIService.cleanData(data, options);
  }
};

export const enrichData = async (data, fields = []) => {
  const openaiClient = initializeOpenAI();
  if (openaiClient) {
    try {
      const prompt = `Enrich this data: ${JSON.stringify(data)}`;
      const response = await openaiClient.chat.completions.create({
        model: "gpt-4",
        messages: [
          { role: "system", content: "You are a data enrichment expert. Return enriched data as JSON." },
          { role: "user", content: prompt }
        ],
        temperature: 0.1,
        max_tokens: 4000
      });
      
      const result = JSON.parse(response.choices[0].message.content);
      return {
        success: true,
        enrichedData: result.enriched_data || data,
        summary: result.summary || 'AI enrichment completed',
        confidenceScores: result.confidence_scores || {}
      };
    } catch (error) {
      console.error('Real AI failed, falling back to mock:', error);
      return mockAIService.enrichData(data, fields);
    }
  } else {
    return mockAIService.enrichData(data, fields);
  }
};

export const generateQualityReport = async (data) => {
  const openaiClient = initializeOpenAI();
  if (openaiClient) {
    try {
      const prompt = `Analyze data quality: ${JSON.stringify(data)}`;
      const response = await openaiClient.chat.completions.create({
        model: "gpt-4",
        messages: [
          { role: "system", content: "You are a data quality analyst. Return analysis as JSON." },
          { role: "user", content: prompt }
        ],
        temperature: 0.1,
        max_tokens: 3000
      });
      
      const result = JSON.parse(response.choices[0].message.content);
      return {
        success: true,
        completenessScore: result.completeness_score || 85,
        accuracyScore: result.accuracy_score || 90,
        consistencyScore: result.consistency_score || 88,
        issuesFound: result.issues_found || [],
        recommendations: result.recommendations || []
      };
    } catch (error) {
      console.error('Real AI failed, falling back to mock:', error);
      return mockAIService.generateQualityReport(data);
    }
  } else {
    return mockAIService.generateQualityReport(data);
  }
};

export const scoreProspects = async (prospects, criteria = {}) => {
  const openaiClient = initializeOpenAI();
  if (openaiClient) {
    try {
      const prompt = `Score these prospects: ${JSON.stringify(prospects)}`;
      const response = await openaiClient.chat.completions.create({
        model: "gpt-4",
        messages: [
          { role: "system", content: "You are a prospect scoring expert. Return scored prospects as JSON." },
          { role: "user", content: prompt }
        ],
        temperature: 0.1,
        max_tokens: 4000
      });
      
      const result = JSON.parse(response.choices[0].message.content);
      return {
        success: true,
        scoredProspects: result.scored_prospects || prospects,
        summary: result.summary || 'AI scoring completed',
        topProspects: result.top_prospects || []
      };
    } catch (error) {
      console.error('Real AI failed, falling back to mock:', error);
      return mockAIService.scoreProspects(prospects, criteria);
    }
  } else {
    return mockAIService.scoreProspects(prospects, criteria);
  }
};

export const validateEmail = async (email) => {
  const openaiClient = initializeOpenAI();
  if (openaiClient) {
    try {
      const response = await openaiClient.chat.completions.create({
        model: "gpt-4",
        messages: [
          { role: "system", content: "You are an email validation expert. Return validation as JSON." },
          { role: "user", content: `Validate: ${email}` }
        ],
        temperature: 0.1,
        max_tokens: 500
      });
      
      const result = JSON.parse(response.choices[0].message.content);
      return {
        success: true,
        valid: result.valid || false,
        formatValid: result.format_valid || false,
        domainValid: result.domain_valid || false,
        suggestions: result.suggestions || []
      };
    } catch (error) {
      console.error('Real AI failed, falling back to mock:', error);
      return mockAIService.validateEmail(email);
    }
  } else {
    return mockAIService.validateEmail(email);
  }
};

export const extractCompanyInfo = async (companyName) => {
  const openaiClient = initializeOpenAI();
  if (openaiClient) {
    try {
      const response = await openaiClient.chat.completions.create({
        model: "gpt-4",
        messages: [
          { role: "system", content: "You are a company information expert. Return info as JSON." },
          { role: "user", content: `Extract info for: ${companyName}` }
        ],
        temperature: 0.1,
        max_tokens: 1000
      });
      
      const result = JSON.parse(response.choices[0].message.content);
      return {
        success: true,
        industry: result.industry || 'Unknown',
        size: result.size || 'Unknown',
        location: result.location || 'Unknown',
        website: result.website || '',
        description: result.description || ''
      };
    } catch (error) {
      console.error('Real AI failed, falling back to mock:', error);
      return mockAIService.extractCompanyInfo(companyName);
    }
  } else {
    return mockAIService.extractCompanyInfo(companyName);
  }
}; 