import { getDatabase } from './database/init.js';

async function initDatabase() {
  try {
    console.log('🔧 Initialisation de la base de données...');
    
    const db = await getDatabase();
    console.log('✅ Base de données initialisée avec succès');
    
    // Test de la base de données
    const result = await db.get('SELECT name FROM sqlite_master WHERE type="table"');
    console.log('📋 Tables disponibles:', result);
    
    // Fermer la connexion
    await db.close();
    console.log('✅ Connexion fermée');
    
  } catch (error) {
    console.error('❌ Erreur lors de l\'initialisation:', error);
  }
}

initDatabase(); 