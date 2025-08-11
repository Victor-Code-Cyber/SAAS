import { getDatabase } from './database/init.js';
import bcrypt from 'bcryptjs';

async function createDefaultUser() {
  try {
    const db = await getDatabase();
    
    // Vérifier si l'utilisateur existe déjà
    const existingUser = await db.get('SELECT id FROM users WHERE email = ?', ['admin@example.com']);
    
    if (existingUser) {
      console.log('✅ Utilisateur admin existe déjà');
      return;
    }

    // Hasher le mot de passe
    const hashedPassword = await bcrypt.hash('admin123', 10);

    // Créer l'utilisateur admin
    const result = await db.run(`
      INSERT INTO users (username, email, password_hash, created_at)
      VALUES (?, ?, ?, datetime('now'))
    `, ['admin', 'admin@example.com', hashedPassword]);

    console.log('✅ Utilisateur admin créé avec succès!');
    console.log('📧 Email: admin@example.com');
    console.log('🔑 Mot de passe: admin123');
    console.log('🆔 User ID:', result.lastID);

  } catch (error) {
    console.error('❌ Erreur lors de la création de l\'utilisateur:', error);
  }
}

createDefaultUser(); 