import React, { useState } from 'react';
import { 
  Database, 
  Search, 
  Filter, 
  Download, 
  ShoppingCart, 
  Eye, 
  Shield, 
  MapPin,
  Users,
  Building2,
  Star,
  Check
} from 'lucide-react';

const DatabaseManager: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDatabase, setSelectedDatabase] = useState<any>(null);

  const categories = [
    { id: 'all', name: 'Toutes', count: 145 },
    { id: 'services', name: 'Services', count: 45 },
    { id: 'retail', name: 'Commerce', count: 32 },
    { id: 'manufacturing', name: 'Industrie', count: 28 },
    { id: 'construction', name: 'Bâtiment', count: 25 },
    { id: 'healthcare', name: 'Santé', count: 15 }
  ];

  const databases = [
    {
      id: 1,
      name: 'Plombiers Île-de-France',
      category: 'services',
      description: 'Base complète des entreprises de plomberie en Île-de-France',
      records: 1250,
      region: 'Île-de-France',
      price: 89,
      quality: 95,
      updated: '2024-01-15',
      features: ['SIRET vérifié', 'Contacts directs', 'Géolocalisation', 'RGPD compliant'],
      sample: [
        { nom: 'Plomberie Martin', ville: 'Paris 15e', telephone: '+33 1 45 67 89 01', siret: '12345678901234' },
        { nom: 'AquaTech Services', ville: 'Boulogne', telephone: '+33 1 46 78 90 12', siret: '23456789012345' }
      ]
    },
    {
      id: 2,
      name: 'Avocats spécialisés droit des affaires',
      category: 'services',
      description: 'Cabinets d\'avocats spécialisés en droit des affaires et commercial',
      records: 850,
      region: 'France entière',
      price: 149,
      quality: 98,
      updated: '2024-01-12',
      features: ['Spécialisations détaillées', 'Barreaux', 'Sites web', 'LinkedIn'],
      sample: [
        { nom: 'Cabinet Dupont & Associés', ville: 'Lyon', specialite: 'Droit des sociétés', barreau: 'Lyon' },
        { nom: 'Juris Conseil', ville: 'Marseille', specialite: 'Droit commercial', barreau: 'Marseille' }
      ]
    },
    {
      id: 3,
      name: 'Agences immobilières locales',
      category: 'services',
      description: 'Réseau complet des agences immobilières par département',
      records: 2100,
      region: 'France entière',
      price: 119,
      quality: 92,
      updated: '2024-01-10',
      features: ['Cartes professionnelles', 'Spécialisations', 'CA estimé', 'Effectifs'],
      sample: [
        { nom: 'Immobilier Central', ville: 'Toulouse', specialite: 'Résidentiel', ca_estime: '1.2M€' },
        { nom: 'Properties Plus', ville: 'Nice', specialite: 'Luxe', ca_estime: '2.8M€' }
      ]
    }
  ];

  const filteredDatabases = databases.filter(db => {
    const matchesCategory = selectedCategory === 'all' || db.category === selectedCategory;
    const matchesSearch = db.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         db.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Bases de données préfabriquées</h1>
        <p className="text-gray-600">Accédez à nos bases qualifiées et vérifiées RGPD par secteur d'activité</p>
      </div>

      <div className="grid lg:grid-cols-4 gap-8">
        {/* Filtres et catégories */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Recherche</h3>
            <div className="relative mb-6">
              <Search className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Rechercher une base..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            
            <h3 className="font-semibold text-gray-900 mb-4">Catégories</h3>
            <div className="space-y-2">
              {categories.map(category => (
                <button
                  key={category.id}
                  onClick={() => setSelectedCategory(category.id)}
                  className={`w-full flex items-center justify-between p-3 rounded-lg text-left transition-colors ${
                    selectedCategory === category.id
                      ? 'bg-blue-100 text-blue-700'
                      : 'hover:bg-gray-100 text-gray-700'
                  }`}
                >
                  <span>{category.name}</span>
                  <span className="text-sm font-medium">{category.count}</span>
                </button>
              ))}
            </div>
            
            <div className="mt-6 p-4 bg-green-50 rounded-lg">
              <div className="flex items-center space-x-2 text-green-800 mb-2">
                <Shield className="w-5 h-5" />
                <span className="font-semibold">Conformité RGPD</span>
              </div>
              <p className="text-sm text-green-700">
                Toutes nos bases sont vérifiées RGPD avec justification d'intérêt légitime
              </p>
            </div>
          </div>
        </div>

        {/* Liste des bases */}
        <div className="lg:col-span-3">
          <div className="grid gap-6">
            {filteredDatabases.map(database => (
              <div key={database.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-xl font-bold text-gray-900">{database.name}</h3>
                      <div className="flex items-center space-x-1">
                        <Star className="w-4 h-4 text-yellow-400 fill-current" />
                        <span className="text-sm text-gray-600">{database.quality}%</span>
                      </div>
                    </div>
                    <p className="text-gray-600 mb-3">{database.description}</p>
                    
                    <div className="flex items-center space-x-6 text-sm text-gray-500 mb-4">
                      <div className="flex items-center space-x-1">
                        <Users className="w-4 h-4" />
                        <span>{database.records.toLocaleString()} enregistrements</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <MapPin className="w-4 h-4" />
                        <span>{database.region}</span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Database className="w-4 h-4" />
                        <span>MAJ {new Date(database.updated).toLocaleDateString('fr-FR')}</span>
                      </div>
                    </div>
                    
                    <div className="flex flex-wrap gap-2 mb-4">
                      {database.features.map((feature, index) => (
                        <span key={index} className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          <Check className="w-3 h-3 mr-1" />
                          {feature}
                        </span>
                      ))}
                    </div>
                  </div>
                  
                  <div className="text-right ml-6">
                    <div className="text-3xl font-bold text-blue-600 mb-1">{database.price}€</div>
                    <div className="text-sm text-gray-500">HT</div>
                  </div>
                </div>
                
                <div className="flex justify-between items-center">
                  <button
                    onClick={() => setSelectedDatabase(database)}
                    className="flex items-center space-x-2 text-blue-600 hover:text-blue-700 font-medium"
                  >
                    <Eye className="w-4 h-4" />
                    <span>Voir échantillon</span>
                  </button>
                  
                  <div className="flex space-x-3">
                    <button className="border border-gray-300 text-gray-700 px-4 py-2 rounded-lg hover:border-gray-400 transition-colors flex items-center space-x-2">
                      <Download className="w-4 h-4" />
                      <span>Télécharger extrait</span>
                    </button>
                    <button className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2">
                      <ShoppingCart className="w-4 h-4" />
                      <span>Acheter</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modal d'échantillon */}
      {selectedDatabase && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl max-w-4xl w-full mx-4 max-h-[80vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-900">{selectedDatabase.name}</h2>
                <button
                  onClick={() => setSelectedDatabase(null)}
                  className="text-gray-400 hover:text-gray-600 text-2xl"
                >
                  ×
                </button>
              </div>
            </div>
            
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Échantillon de données</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-gray-200">
                      {Object.keys(selectedDatabase.sample[0]).map(key => (
                        <th key={key} className="py-3 px-4 font-medium text-gray-900 capitalize">
                          {key.replace('_', ' ')}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {selectedDatabase.sample.map((row: any, index: number) => (
                      <tr key={index} className="border-b border-gray-100">
                        {Object.values(row).map((value: any, cellIndex) => (
                          <td key={cellIndex} className="py-3 px-4 text-gray-700">
                            {value}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              
              <div className="mt-6 p-4 bg-yellow-50 rounded-lg">
                <div className="flex items-center space-x-2 text-yellow-800 mb-2">
                  <Shield className="w-5 h-5" />
                  <span className="font-semibold">Conformité RGPD</span>
                </div>
                <p className="text-sm text-yellow-700">
                  Cette base respecte le RGPD. L'achat inclut la documentation d'intérêt légitime 
                  et les mentions légales nécessaires pour votre utilisation.
                </p>
              </div>
              
              <div className="flex justify-end space-x-3 mt-6">
                <button
                  onClick={() => setSelectedDatabase(null)}
                  className="border border-gray-300 text-gray-700 px-6 py-2 rounded-lg hover:border-gray-400 transition-colors"
                >
                  Fermer
                </button>
                <button className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2">
                  <ShoppingCart className="w-4 h-4" />
                  <span>Acheter {selectedDatabase.price}€</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DatabaseManager;