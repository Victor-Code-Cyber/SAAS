import React from 'react';
import { 
  Upload, 
  Database, 
  Bot, 
  Sparkles, 
  TrendingUp, 
  Users, 
  CheckCircle, 
  AlertTriangle,
  BarChart3,
  FileText
} from 'lucide-react';

interface DashboardProps {
  onNavigate: (page: 'cleaning' | 'enrichment' | 'databases') => void;
}

const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const stats = [
    { 
      label: 'Bases traitées', 
      value: '1,247', 
      change: '+12%', 
      icon: Database,
      color: 'blue'
    },
    { 
      label: 'Doublons supprimés', 
      value: '45,832', 
      change: '+8%', 
      icon: Sparkles,
      color: 'green'
    },
    { 
      label: 'Données enrichies', 
      value: '892,456', 
      change: '+15%', 
      icon: Bot,
      color: 'purple'
    },
    { 
      label: 'Taux de complétude', 
      value: '94.2%', 
      change: '+3%', 
      icon: TrendingUp,
      color: 'teal'
    }
  ];

  const recentActivities = [
    { 
      type: 'cleaning', 
      title: 'Base clients nettoyée', 
      description: '15,432 enregistrements traités', 
      time: 'Il y a 2h',
      status: 'completed'
    },
    { 
      type: 'enrichment', 
      title: 'Enrichissement automatique', 
      description: '8,921 entreprises enrichies', 
      time: 'Il y a 4h',
      status: 'completed'
    },
    { 
      type: 'upload', 
      title: 'Import CSV prospects', 
      description: 'Fichier en cours de traitement', 
      time: 'Il y a 1h',
      status: 'processing'
    },
    { 
      type: 'database', 
      title: 'Base préfabriquée achetée', 
      description: 'Plombiers Île-de-France', 
      time: 'Hier',
      status: 'completed'
    }
  ];

  const quickActions = [
    {
      title: 'Nettoyer une base',
      description: 'Importez vos données et lancez le nettoyage automatique',
      icon: Sparkles,
      color: 'blue',
      action: () => onNavigate('cleaning')
    },
    {
      title: 'Enrichir des données',
      description: 'Complétez vos bases avec des informations externes',
      icon: Bot,
      color: 'purple',
      action: () => onNavigate('enrichment')
    },
    {
      title: 'Acheter une base',
      description: 'Accédez à nos bases préfabriquées par secteur',
      icon: Database,
      color: 'green',
      action: () => onNavigate('databases')
    }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Welcome Section */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Tableau de bord</h1>
        <p className="text-gray-600">Vue d'ensemble de vos activités de nettoyage et enrichissement</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat, index) => (
          <div key={index} className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-4">
              <div className={`w-12 h-12 rounded-lg flex items-center justify-center bg-${stat.color}-100`}>
                <stat.icon className={`w-6 h-6 text-${stat.color}-600`} />
              </div>
              <span className="text-sm font-medium text-green-600">{stat.change}</span>
            </div>
            <div className="text-2xl font-bold text-gray-900 mb-1">{stat.value}</div>
            <div className="text-sm text-gray-600">{stat.label}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Quick Actions */}
        <div className="lg:col-span-2">
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Actions rapides</h2>
          <div className="grid md:grid-cols-3 gap-6 mb-8">
            {quickActions.map((action, index) => (
              <button
                key={index}
                onClick={action.action}
                className="bg-white rounded-xl p-6 shadow-sm border border-gray-200 hover:shadow-md transition-all duration-200 hover:-translate-y-1 text-left group"
              >
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center bg-${action.color}-100 mb-4 group-hover:scale-110 transition-transform`}>
                  <action.icon className={`w-6 h-6 text-${action.color}-600`} />
                </div>
                <h3 className="font-semibold text-gray-900 mb-2">{action.title}</h3>
                <p className="text-sm text-gray-600">{action.description}</p>
              </button>
            ))}
          </div>

          {/* Upload Zone */}
          <div className="bg-white rounded-xl p-8 shadow-sm border border-gray-200 border-dashed hover:border-blue-300 transition-colors">
            <div className="text-center">
              <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Importez vos données</h3>
              <p className="text-gray-600 mb-4">Glissez-déposez vos fichiers CSV ou cliquez pour parcourir</p>
              <div className="flex justify-center space-x-4">
                <button className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors">
                  Parcourir les fichiers
                </button>
                <button className="border border-gray-300 text-gray-700 px-6 py-2 rounded-lg hover:border-gray-400 transition-colors">
                  Connecter CRM
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activities */}
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-6">Activités récentes</h2>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200">
            <div className="p-6">
              <div className="space-y-4">
                {recentActivities.map((activity, index) => (
                  <div key={index} className="flex items-start space-x-3 p-3 rounded-lg hover:bg-gray-50 transition-colors">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                      activity.status === 'completed' ? 'bg-green-100' : 
                      activity.status === 'processing' ? 'bg-yellow-100' : 'bg-gray-100'
                    }`}>
                      {activity.status === 'completed' ? (
                        <CheckCircle className="w-5 h-5 text-green-600" />
                      ) : activity.status === 'processing' ? (
                        <AlertTriangle className="w-5 h-5 text-yellow-600" />
                      ) : (
                        <FileText className="w-5 h-5 text-gray-600" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">{activity.title}</p>
                      <p className="text-xs text-gray-500 mt-1">{activity.description}</p>
                      <p className="text-xs text-gray-400 mt-1">{activity.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="border-t border-gray-200 p-4">
              <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">
                Voir toutes les activités
              </button>
            </div>
          </div>

          {/* Performance Chart Preview */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 mt-6 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900">Performance mensuelle</h3>
              <BarChart3 className="w-5 h-5 text-gray-400" />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Nettoyage</span>
                <span className="font-medium">85%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-blue-600 h-2 rounded-full" style={{ width: '85%' }}></div>
              </div>
              
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Enrichissement</span>
                <span className="font-medium">92%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-green-600 h-2 rounded-full" style={{ width: '92%' }}></div>
              </div>
              
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Qualité globale</span>
                <span className="font-medium">94%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-purple-600 h-2 rounded-full" style={{ width: '94%' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;