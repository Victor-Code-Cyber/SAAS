import React, { useState } from 'react';
import { Shield, Sparkles, Bot, Database, CheckCircle, ArrowRight, Users, TrendingUp, Target } from 'lucide-react';

interface LandingPageProps {
  onLogin: () => void;
}

const LandingPage: React.FC<LandingPageProps> = ({ onLogin }) => {
  const [hoveredFeature, setHoveredFeature] = useState<number | null>(null);

  const features = [
    {
      icon: Sparkles,
      title: 'Nettoyage & Standardisation',
      description: 'Elimination automatique des doublons, standardisation des formats et correction des erreurs typographiques.',
      benefits: ['Matching flou intelligent', 'Nettoyage personnalisé', 'Formats standardisés']
    },
    {
      icon: Bot,
      title: 'Enrichissement Intelligent',
      description: 'Chatbot enrichisseur et ajout automatique de données externes pour compléter vos bases.',
      benefits: ['Données géographiques', 'Informations entreprises', 'Scoring prédictif']
    },
    {
      icon: Database,
      title: 'Bases Préfabriquées',
      description: 'Accès à des bases de données qualifiées par secteur avec vérification RGPD complète.',
      benefits: ['Filtres personnalisés', 'Conformité légale', 'Création sur mesure']
    }
  ];

  const stats = [
    { value: '45%', label: 'des entreprises sans outil de qualité données' },
    { value: '32%', label: 'des informations internes erronées' },
    { value: '12,9M$', label: 'coût annuel moyen des mauvaises données' }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-teal-50">
      {/* Hero Section */}
      <section className="relative px-4 pt-20 pb-16 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center">
            <div className="flex justify-center mb-8">
              <div className="w-20 h-20 bg-gradient-to-br from-blue-600 to-teal-600 rounded-2xl flex items-center justify-center shadow-lg">
                <Shield className="w-12 h-12 text-white" />
              </div>
            </div>
            
            <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6 leading-tight">
              Nettoyez et enrichissez vos données
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-teal-600"> en un clic</span>
            </h1>
            
            <p className="text-xl text-gray-600 mb-12 max-w-3xl mx-auto leading-relaxed">
              Plateforme SaaS d'IA pour automatiser le nettoyage, l'enrichissement et la standardisation 
              de vos bases de données clients et fournisseurs.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={onLogin}
                className="bg-gradient-to-r from-blue-600 to-teal-600 text-white px-8 py-4 rounded-xl font-semibold text-lg hover:shadow-lg transition-all duration-300 flex items-center justify-center group"
              >
                Commencer maintenant
                <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
              </button>
              <button className="border-2 border-gray-300 text-gray-700 px-8 py-4 rounded-xl font-semibold text-lg hover:border-gray-400 transition-colors">
                Voir la démo
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Le coût des données de mauvaise qualité</h2>
            <p className="text-lg text-gray-600">Des chiffres qui justifient l'urgence d'agir</p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {stats.map((stat, index) => (
              <div key={index} className="text-center p-6 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors">
                <div className="text-4xl font-bold text-blue-600 mb-2">{stat.value}</div>
                <div className="text-gray-600">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-gradient-to-br from-gray-50 to-blue-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-6">Une solution complète et intelligente</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              De l'import à l'enrichissement, en passant par le nettoyage automatique, 
              notre plateforme transforme vos données en actifs stratégiques.
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className={`bg-white rounded-2xl p-8 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2 cursor-pointer ${
                  hoveredFeature === index ? 'ring-2 ring-blue-500' : ''
                }`}
                onMouseEnter={() => setHoveredFeature(index)}
                onMouseLeave={() => setHoveredFeature(null)}
              >
                <div className="w-14 h-14 bg-gradient-to-br from-blue-100 to-teal-100 rounded-xl flex items-center justify-center mb-6">
                  <feature.icon className="w-8 h-8 text-blue-600" />
                </div>
                
                <h3 className="text-xl font-bold text-gray-900 mb-4">{feature.title}</h3>
                <p className="text-gray-600 mb-6 leading-relaxed">{feature.description}</p>
                
                <div className="space-y-2">
                  {feature.benefits.map((benefit, benefitIndex) => (
                    <div key={benefitIndex} className="flex items-center text-sm text-gray-700">
                      <CheckCircle className="w-4 h-4 text-green-500 mr-2 flex-shrink-0" />
                      {benefit}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-4xl font-bold text-gray-900 mb-6">
                Transformez vos données en avantage concurrentiel
              </h2>
              <p className="text-lg text-gray-600 mb-8 leading-relaxed">
                Notre plateforme utilise l'intelligence artificielle pour automatiser 
                l'ensemble du processus de traitement des données, vous permettant 
                de vous concentrer sur votre cœur de métier.
              </p>
              
              <div className="space-y-6">
                <div className="flex items-start space-x-4">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Users className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-2">Amélioration de la relation client</h3>
                    <p className="text-gray-600">Données complètes et à jour pour une prospection plus efficace</p>
                  </div>
                </div>
                
                <div className="flex items-start space-x-4">
                  <div className="w-10 h-10 bg-teal-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <TrendingUp className="w-6 h-6 text-teal-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-2">Augmentation des ventes</h3>
                    <p className="text-gray-600">Scoring prédictif et ciblage précis des prospects qualifiés</p>
                  </div>
                </div>
                
                <div className="flex items-start space-x-4">
                  <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <Target className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-2">Conformité RGPD</h3>
                    <p className="text-gray-600">Vérification automatique et accompagnement légal complet</p>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="relative">
              <div className="bg-gradient-to-br from-blue-100 to-teal-100 rounded-2xl p-8 text-center">
                <div className="text-6xl font-bold text-blue-600 mb-2">25%</div>
                <div className="text-lg text-gray-700 mb-4">d'augmentation moyenne du CA</div>
                <div className="text-sm text-gray-600">après optimisation des données</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-blue-600 to-teal-600">
        <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl font-bold text-white mb-6">
            Prêt à transformer vos données ?
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            Rejoignez les entreprises qui ont fait le choix de la qualité des données
          </p>
          <button
            onClick={onLogin}
            className="bg-white text-blue-600 px-8 py-4 rounded-xl font-semibold text-lg hover:bg-gray-100 transition-colors shadow-lg"
          >
            Commencer l'essai gratuit
          </button>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;