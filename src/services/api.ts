const API_BASE_URL = 'http://localhost:5001/api';

class ApiService {
  private getAuthHeaders() {
    const token = localStorage.getItem('token');
    return {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    };
  }

  private async request(endpoint: string, options: RequestInit = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const config: RequestInit = {
      ...options,
      headers: {
        ...this.getAuthHeaders(),
        ...options.headers,
      },
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Une erreur est survenue');
      }

      return data;
    } catch (error) {
      console.error('API Error:', error);
      throw error;
    }
  }

  // Auth methods
  async login(email: string, password: string) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  async register(email: string, password: string, firstName: string, lastName: string) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, firstName, lastName }),
    });
  }

  async getProfile() {
    return this.request('/auth/profile');
  }

  // Data processing methods
  async uploadFile(file: File, name: string, description: string) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('name', name);
    formData.append('description', description);

    const token = localStorage.getItem('token');
    const response = await fetch(`${API_BASE_URL}/processing/upload`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Erreur lors de l\'upload');
    }
    return data;
  }

  async getDatasets() {
    return this.request('/processing/datasets');
  }

  async getDataset(id: string) {
    return this.request(`/processing/datasets/${id}`);
  }

  async startCleaning(datasetId: string, options: any) {
    return this.request('/processing/clean', {
      method: 'POST',
      body: JSON.stringify({ datasetId, options }),
    });
  }

  async getJobStatus(jobId: string) {
    return this.request(`/processing/jobs/${jobId}`);
  }

  async downloadResults(jobId: string) {
    const token = localStorage.getItem('token');
    const response = await fetch(`${API_BASE_URL}/processing/download/${jobId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error('Erreur lors du téléchargement');
    }

    return response.blob();
  }

  // Enrichment methods
  async startEnrichment(datasetId: string, enrichmentType: string, fields: string[]) {
    return this.request('/enrichment/start', {
      method: 'POST',
      body: JSON.stringify({ datasetId, enrichmentType, fields }),
    });
  }

  async getEnrichmentJob(jobId: string) {
    return this.request(`/enrichment/jobs/${jobId}`);
  }

  async scoreProspects(data: any[], criteria: any) {
    return this.request('/enrichment/score-prospects', {
      method: 'POST',
      body: JSON.stringify({ data, criteria }),
    });
  }

  // API Entreprise enrichment methods
  async validateCSV(file: File) {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${API_BASE_URL}/enrichment/validate-csv`, {
      method: 'POST',
      body: formData,
    });

    let data;
    try {
      data = await response.json();
    } catch (error) {
      console.error('Erreur lors du parsing de la réponse JSON:', error);
      throw new Error('Réponse invalide du serveur');
    }

    if (!response.ok) {
      throw new Error(data.error || 'Erreur lors de la validation');
    }
    return data;
  }

  async startEntrepriseEnrichment(file: File, options: any) {
    const formData = new FormData();
    formData.append('file', file);
    Object.keys(options).forEach(key => {
      formData.append(key, options[key]);
    });

    const response = await fetch(`${API_BASE_URL}/enrichment/start-entreprise`, {
      method: 'POST',
      body: formData,
    });

    let data;
    try {
      data = await response.json();
    } catch (error) {
      console.error('Erreur lors du parsing de la réponse JSON:', error);
      throw new Error('Réponse invalide du serveur');
    }

    if (!response.ok) {
      throw new Error(data.error || 'Erreur lors du démarrage de l\'enrichissement');
    }
    return data;
  }

  async testEntrepriseSearch(searchTerm: string) {
    const response = await fetch(`${API_BASE_URL}/enrichment/test-entreprise`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ searchTerm }),
    });

    let data;
    try {
      data = await response.json();
    } catch (error) {
      console.error('Erreur lors du parsing de la réponse JSON:', error);
      throw new Error('Réponse invalide du serveur');
    }

    if (!response.ok) {
      throw new Error(data.error || 'Erreur lors du test');
    }
    return data;
  }

  async getEnrichmentJobStats(jobId: string) {
    const response = await fetch(`${API_BASE_URL}/enrichment/job/${jobId}/stats`);

    let data;
    try {
      data = await response.json();
    } catch (error) {
      console.error('Erreur lors du parsing de la réponse JSON:', error);
      throw new Error('Réponse invalide du serveur');
    }

    if (!response.ok) {
      throw new Error(data.error || 'Erreur lors de la récupération des stats');
    }
    return data;
  }

  async downloadEnrichedFile(jobId: string) {
    const response = await fetch(`${API_BASE_URL}/enrichment/download-enriched/${jobId}`);

    if (!response.ok) {
      throw new Error('Erreur lors du téléchargement');
    }

    return response.blob();
  }

  async getEnrichmentHistory() {
    return this.request('/enrichment/history');
  }

  // Dashboard methods
  async getDashboardStats() {
    return this.request('/dashboard/stats');
  }

  async getRecentActivity() {
    return this.request('/dashboard/activity');
  }
}

export const apiService = new ApiService();
export default apiService; 