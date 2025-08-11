import React, { useState } from 'react';
import { 
  Settings as SettingsIcon, 
  User, 
  Key, 
  Shield, 
  Bell, 
  CreditCard, 
  Database,
  Mail,
  Globe,
  Save,
  Check
} from 'lucide-react';

const Settings: React.FC = () => {
  const [activeTab, setActiveTab] = useState('profile');
  const [settings, setSettings] = useState({
    profile: {
      name: 'Jean Dupont',
      email: 'jean.dupont@exemple.com',
      company: 'ACME Corp',
      phone: '+33 1 23 45 67 89'
    },
    notifications: {
      emailReports: true,
      processingComplete: true,
      weeklyDigest: false,
      errorAlerts: true
    },
    api: {
      enabled: true,
      rateLimit: 1000,
      webhook: 'https://exemple.com/webhook'
    },
    gdpr: {
      dataRetention: 24,
      autoDelete: true,
      consentTracking: true
    }
  });

  const tabs = [
    { id: 'profile', name: 'Profil', icon: User },
    { id: 'notifications', name: 'Notifications', icon: Bell },
    { id: 'api', name: 'API', icon: Key },
    { id: 'billing', name: 'Facturation', icon: CreditCard },
    { id: 'gdpr', name: 'RGPD', icon: Shield }
  ];

  const handleSave = () => {
    // Simulate save
    console.log('Settings saved:', settings);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Paramètres</h1>
        <p className="text-gray-600">Configurez votre compte et vos préférences</p>
      </div>

      <div className="grid lg:grid-cols-4 gap-8">
        {/* Navigation des onglets */}
        <div className="lg:col-span-1">
          <nav className="bg-white rounded-xl shadow-sm border border-gray-200 p-2">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-left transition-colors ${
                  activeTab === tab.id
                    ? 'bg-blue-100 text-blue-700'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                <tab.icon className="w-5 h-5" />
                <span className="font-medium">{tab.name}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* Contenu des onglets */}
        <div className="lg:col-span-3">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Onglet Profil */}
            {activeTab === 'profile' && (
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-6">Informations du profil</h2>
                
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nom complet
                    </label>
                    <input
                      type="text"
                      value={settings.profile.name}
                      onChange={(e) => setSettings(prev => ({
                        ...prev,
                        profile: { ...prev.profile, name: e.target.value }
                      }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email
                    </label>
                    <input
                      type="email"
                      value={settings.profile.email}
                      onChange={(e) => setSettings(prev => ({
                        ...prev,
                        profile: { ...prev.profile, email: e.target.value }
                      }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Entreprise
                    </label>
                    <input
                      type="text"
                      value={settings.profile.company}
                      onChange={(e) => setSettings(prev => ({
                        ...prev,
                        profile: { ...prev.profile, company: e.target.value }
                      }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Téléphone
                    </label>
                    <input
                      type="tel"
                      value={settings.profile.phone}
                      onChange={(e) => setSettings(prev => ({
                        ...prev,
                        profile: { ...prev.profile, phone: e.target.value }
                      }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Onglet Notifications */}
            {activeTab === 'notifications' && (
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-6">Préférences de notification</h2>
                
                <div className="space-y-6">
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <Mail className="w-5 h-5 text-blue-600" />
                      <div>
                        <h3 className="font-medium text-gray-900">Rapports par email</h3>
                        <p className="text-sm text-gray-600">Recevoir les rapports de traitement</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.notifications.emailReports}
                        onChange={(e) => setSettings(prev => ({
                          ...prev,
                          notifications: { ...prev.notifications, emailReports: e.target.checked }
                        }))}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                  
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <Check className="w-5 h-5 text-green-600" />
                      <div>
                        <h3 className="font-medium text-gray-900">Traitement terminé</h3>
                        <p className="text-sm text-gray-600">Notification fin de nettoyage/enrichissement</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.notifications.processingComplete}
                        onChange={(e) => setSettings(prev => ({
                          ...prev,
                          notifications: { ...prev.notifications, processingComplete: e.target.checked }
                        }))}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Onglet API */}
            {activeTab === 'api' && (
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-6">Configuration API</h2>
                
                <div className="space-y-6">
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <h3 className="font-medium text-blue-900 mb-2">Clé API</h3>
                    <div className="flex items-center space-x-3">
                      <code className="flex-1 p-2 bg-white rounded border text-sm font-mono">
                        dp_live_sk_1234567890abcdef...
                      </code>
                      <button className="text-blue-600 hover:text-blue-700 font-medium">
                        Régénérer
                      </button>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Limite de requêtes/heure
                    </label>
                    <input
                      type="number"
                      value={settings.api.rateLimit}
                      onChange={(e) => setSettings(prev => ({
                        ...prev,
                        api: { ...prev.api, rateLimit: parseInt(e.target.value) }
                      }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      URL Webhook
                    </label>
                    <input
                      type="url"
                      value={settings.api.webhook}
                      onChange={(e) => setSettings(prev => ({
                        ...prev,
                        api: { ...prev.api, webhook: e.target.value }
                      }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="https://votre-site.com/webhook"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Onglet Facturation */}
            {activeTab === 'billing' && (
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-6">Facturation et abonnement</h2>
                
                <div className="space-y-6">
                  <div className="p-6 border border-gray-200 rounded-lg">
                    <div className="flex justify-between items-center mb-4">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">Plan Professionnel</h3>
                        <p className="text-gray-600">50 000 enregistrements/mois</p>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold text-gray-900">89€</div>
                        <div className="text-sm text-gray-500">/mois</div>
                      </div>
                    </div>
                    
                    <div className="flex justify-between items-center text-sm text-gray-600 mb-4">
                      <span>Utilisé ce mois :</span>
                      <span className="font-medium">32 456 / 50 000</span>
                    </div>
                    
                    <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
                      <div className="bg-blue-600 h-2 rounded-full" style={{ width: '65%' }}></div>
                    </div>
                    
                    <button className="text-blue-600 hover:text-blue-700 font-medium">
                      Changer de plan
                    </button>
                  </div>
                  
                  <div className="p-6 border border-gray-200 rounded-lg">
                    <h3 className="text-lg font-semibold text-gray-900 mb-4">Méthode de paiement</h3>
                    <div className="flex items-center space-x-3 mb-4">
                      <div className="w-12 h-8 bg-blue-600 rounded flex items-center justify-center">
                        <span className="text-white text-xs font-bold">VISA</span>
                      </div>
                      <span>•••• •••• •••• 1234</span>
                      <span className="text-sm text-gray-500">Exp. 12/25</span>
                    </div>
                    <button className="text-blue-600 hover:text-blue-700 font-medium">
                      Modifier
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Onglet RGPD */}
            {activeTab === 'gdpr' && (
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-6">Conformité RGPD</h2>
                
                <div className="space-y-6">
                  <div className="p-6 bg-green-50 rounded-lg">
                    <div className="flex items-center space-x-3 mb-4">
                      <Shield className="w-6 h-6 text-green-600" />
                      <h3 className="text-lg font-semibold text-green-900">Statut de conformité</h3>
                    </div>
                    <div className="grid md:grid-cols-2 gap-4 text-sm">
                      <div className="flex items-center space-x-2">
                        <Check className="w-4 h-4 text-green-600" />
                        <span>Consentement des utilisateurs tracké</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Check className="w-4 h-4 text-green-600" />
                        <span>Suppression automatique activée</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Check className="w-4 h-4 text-green-600" />
                        <span>Registre des traitements à jour</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Check className="w-4 h-4 text-green-600" />
                        <span>Bases de données chiffrées</span>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Durée de rétention des données (mois)
                    </label>
                    <input
                      type="number"
                      value={settings.gdpr.dataRetention}
                      onChange={(e) => setSettings(prev => ({
                        ...prev,
                        gdpr: { ...prev.gdpr, dataRetention: parseInt(e.target.value) }
                      }))}
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <p className="text-sm text-gray-500 mt-1">
                      Les données seront automatiquement supprimées après cette période
                    </p>
                  </div>
                  
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                    <div>
                      <h3 className="font-medium text-gray-900">Suppression automatique</h3>
                      <p className="text-sm text-gray-600">Supprimer automatiquement les données expirées</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.gdpr.autoDelete}
                        onChange={(e) => setSettings(prev => ({
                          ...prev,
                          gdpr: { ...prev.gdpr, autoDelete: e.target.checked }
                        }))}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Bouton de sauvegarde */}
            <div className="mt-8 pt-6 border-t border-gray-200">
              <button
                onClick={handleSave}
                className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors flex items-center space-x-2"
              >
                <Save className="w-5 h-5" />
                <span>Enregistrer les modifications</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;