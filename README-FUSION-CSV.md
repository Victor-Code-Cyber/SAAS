# 🎯 Fusion Intelligente de CSV

## 📋 Description

La fonctionnalité de **Fusion Intelligente de CSV** permet de combiner plusieurs fichiers CSV avec des colonnes différentes en un seul fichier unifié.

## ✨ Fonctionnalités

### 🔄 Fusion Intelligente
- **Union de toutes les colonnes** : Combine automatiquement toutes les colonnes uniques de tous les fichiers
- **Gestion des colonnes manquantes** : Les valeurs sont laissées vides si un fichier ne contient pas certaines colonnes
- **Préservation des données** : Toutes les données sont conservées lors de la fusion

### 📁 Gestion des Fichiers
- **Drag & Drop** : Glissez-déposez vos fichiers CSV directement dans l'interface
- **Sélection multiple** : Importez jusqu'à 10 fichiers CSV simultanément
- **Validation automatique** : Seuls les fichiers CSV sont acceptés
- **Aperçu des fichiers** : Visualisez la taille, le nombre de lignes et de colonnes de chaque fichier

### 🎨 Interface Utilisateur
- **Interface moderne** : Design épuré et intuitif
- **Feedback en temps réel** : Messages de succès et d'erreur
- **Aperçu des données** : Visualisez les 5 premières lignes du fichier fusionné
- **Statistiques détaillées** : Nombre de fichiers, lignes, colonnes et taille estimée

## 🚀 Utilisation

### 1. Accès à la fonctionnalité
1. Connectez-vous à l'application
2. Cliquez sur l'onglet **"Fusion CSV"** dans la navigation

### 2. Import des fichiers
- **Méthode 1** : Glissez-déposez vos fichiers CSV dans la zone dédiée
- **Méthode 2** : Cliquez sur "Sélectionner des fichiers" et choisissez vos fichiers

### 3. Fusion des données
1. Vérifiez que vous avez au moins 2 fichiers sélectionnés
2. Cliquez sur "Fusionner les fichiers"
3. Attendez le traitement (indicateur de progression)

### 4. Téléchargement
1. Une fois la fusion terminée, cliquez sur "Télécharger"
2. Le fichier sera automatiquement téléchargé au format CSV

## 📊 Exemple de Fusion

### Fichier 1 : `clients.csv`
```csv
nom,email,ville
Jean Dupont,jean@example.com,Paris
Marie Martin,marie@example.com,Lyon
```

### Fichier 2 : `commandes.csv`
```csv
nom,produit,prix
Jean Dupont,Laptop,1200
Pierre Durand,Phone,800
```

### Résultat fusionné : `fusion_csv_2024-01-15.csv`
```csv
nom,email,ville,produit,prix
Jean Dupont,jean@example.com,Paris,Laptop,1200
Marie Martin,marie@example.com,Lyon,,
Pierre Durand,,,Phone,800
```

## 🔧 Fonctionnalités Techniques

### Parsing CSV Avancé
- **Gestion des guillemets** : Support des champs contenant des virgules
- **Encodage UTF-8** : Compatible avec les caractères spéciaux
- **BOM UTF-8** : Compatible avec Excel et autres logiciels

### Gestion des Erreurs
- **Validation des fichiers** : Vérification du format CSV
- **Messages d'erreur clairs** : Explications détaillées en cas de problème
- **Recovery automatique** : Possibilité de retirer des fichiers problématiques

### Performance
- **Traitement par lots** : Optimisé pour les gros fichiers
- **Interface réactive** : Pas de blocage pendant le traitement
- **Mémoire optimisée** : Gestion efficace de la mémoire

## 🎯 Cas d'Usage

### 📈 Analyse de Données
- Combiner des données de différentes sources
- Créer des datasets unifiés pour l'analyse
- Fusionner des exports de différents systèmes

### 🔄 Migration de Données
- Consolider des données avant migration
- Unifier des formats de données différents
- Préparer des données pour l'import

### 📊 Reporting
- Créer des rapports consolidés
- Combiner des données de différentes périodes
- Générer des vues unifiées

## 🛠️ Support Technique

### Formats Supportés
- **CSV standard** : Séparateur virgule
- **Encodage** : UTF-8 (recommandé)
- **Taille** : Jusqu'à 100MB par fichier
- **Nombre** : Maximum 10 fichiers simultanés

### Compatibilité
- **Navigateurs** : Chrome, Firefox, Safari, Edge (versions récentes)
- **Systèmes** : Windows, macOS, Linux
- **Logiciels** : Excel, Google Sheets, LibreOffice Calc

## 🔒 Sécurité

- **Traitement local** : Aucune donnée n'est envoyée au serveur
- **Confidentialité** : Vos données restent sur votre machine
- **Suppression automatique** : Les données sont effacées après téléchargement

## 📞 Support

Pour toute question ou problème :
1. Vérifiez que vos fichiers sont au format CSV
2. Assurez-vous que l'encodage est en UTF-8
3. Contactez le support technique si le problème persiste 