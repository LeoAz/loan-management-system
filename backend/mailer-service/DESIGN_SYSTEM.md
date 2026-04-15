# Design System - Templates Email Scolaris v3.0

## 🎨 Philosophie du Design

**Style** : Minimaliste, Moderne et Professionnel

**Inspirations** : GitHub, Microsoft Fluent Design

**Principes** :
- ✅ Simplicité et lisibilité maximale
- ✅ Hiérarchie visuelle claire
- ✅ Espaces blancs généreux (40px padding)
- ✅ Couleurs subtiles et professionnelles
- ✅ Typographie système optimisée pour le web

---

## 🎨 Palette de Couleurs

### Couleurs Principales
- **Bleu primaire** : `#0366d6` - Actions, liens
- **Vert succès** : `#22863a` - Approbations, succès
- **Rouge erreur** : `#cb2431` - Erreurs, rejets
- **Orange warning** : `#f9a825` - Avertissements,- **Gris texte** : `#586069` - Texte secondaire
- **Gris léger** : `#959da5` - Texte tertiaire
- **Fond** : `#fafbfc` / `#f6f8fa` / `#ffffff`

### Badges de Statut
- **Info** : `#e3f2fd` / `#0366d6` (bleu)
- **Success** : `#dcffe4` / `#22863a` (vert)
- **Error** : `#ffeef0` / `#cb2431` (rouge)
- **Warning** : `#fff8e6` / `#b45309` (orange)

---

## 📐 Structure des Templates

### Composants Communs

1. **Container**
   - Max-width: 600px
   - Padding: 48px 24px
   - Centré horizontalement

2. **Email Card**
   - Background: blanc
   - Border-radius: 8px
   - Box-shadow: subtile (0 1px 3px rgba(0,0,0,0.08))

3. **Header**
   - Padding: 32px 40px
   - Centré
   - Border-bottom: 1px solid #eaecef
   - Logo: 22px, bold
   - Sous-titre: 11px, uppercase

4. **Body**
   - Padding: 40px
   - Contenu principal

5. **Footer**
   - Padding: 32px 40px
   - Centré
   - Border-top: 1px solid #eaecef
   - Background: #fafbfc

### Éléments Visuels

1. **Status Badge**
   - Padding: 4px 10px
   - Border-radius: 12px (pilule)
   - Font-size: 11px
   - Font-weight: 600
   - Uppercase

2. **Divider**
   - Width: 32px
   - Height: 2px
   - Border-radius: 1px
   - Couleur selon le contexte

3. **Info Section**
   - Background: #f6f8fa
   - Border-radius: 6px
   - Padding: 24px

4. **Info Rows**
   - Display: flex
   - Justify: space-between
   - Border-bottom: 1px solid #eaecef

5. **Highlight Boxes**
   - Border-left: 3px solid
   - Padding: 16-20px
   - Border-radius: 4px
   - Background color selon le type

---

## 📝 Templates Créés

### 1. **loan_submitted.html.erb**
**Statut** : Info (Bleu)

**Usage** : Nouvelle demande de prêt soumise

**Éléments spécifiques** :
- Badge bleu "📋 Nouvelle Demande"
- Divider bleu
- Tableau d'informations avec montant en bleu
- Message d'invitation à examiner

---

### 2. **loan_approved.html.erb**
**Statut** : Succès (Vert)

**Usage** : Prêt approuvé

**Éléments spécifiques** :
- Badge vert "✓ Approuvé"
- Success box avec emoji 🎉
- Montant mis en évidence (32px)
- Section "Prochaines étapes"
- Message de félicitations

---

### 3. **loan_rejected.html.erb**
**Statut** : Erreur (Rouge)

**Usage** : Prêt rejeté

**Éléments spécifiques** :
- Badge rouge "✗ Rejeté"
- Divider rouge
- Comment box jaune pour le motif
- Message empathique

---

### 4. **complaint_submitted.html.erb**
**Statut** : Warning (Orange)

**Usage** : Nouvelle demande de résiliation

**Éléments spécifiques** :
- Badge orange "📋 Nouvelle Demande"
- Reason box jaune pour le motif
- Divider orange
- Informations du prêt concerné

---

### 5. **complaint_rejected.html.erb**
**Statut** : Erreur (Rouge)

**Usage** : Résiliation rejetée

**Éléments spécifiques** :
- Badge rouge "✗ Rejeté"
- Divider rouge
- Comment box jaune pour le commentaire admin
- Message "Le contrat reste actif"

---

### 6. **welcome_email.html.erb**
**Statut** : Info (Bleu)

**Usage** : Bienvenue

**Éléments spécifiques** :
- Badge bleu "👋 Bienvenue"
- Highlight box bleu pour l'email
- Message d'accueil personnalisé

---

### 7. **loan_validated.html.erb**
**Statut** : Succès (Vert)

**Usage** : Prêt validé (template alternatif)

**Éléments spécifiques** :
- Badge vert "✓ Approuvé"
- Success box avec emoji 🎉
- Montant mis en évidence
- Liste des prochaines étapes
- Personalisation avec le nom

---

## 🎯 Hiérarchie Typographique

### Titres
- **H1** : 24px, semi-bold (600), #24292e
- **H2** : 20px, semi-bold (600), couleur selon contexte

### Texte
- **Corps** : 15px, normal (400), #586069
- **Labels** : 13px, medium (500), #586069
- **Values** : 14px, semi-bold (600), #24292e
- **Footer** : 12px, normal (400), #959da5

### Emphasis
- **Montant** : 16-32px, bold (700), couleur contexte
- **Strong** : semi-bold, couleur si nécessaire

---

## 📱 Responsive Design

- **Mobile-first** : Optimisé pour 375px+
- **Max-width** : 600px
- **Padding adaptatif** : 40px → 24px sur mobile
- **Typography fluide** : S'adapte à la taille d'écran

---

## ✅ Caractéristiques Techniques

### Compatibilité Email
- ✅ Clients email modernes (Gmail, Outlook, Apple Mail)
- ✅ Style inline (pas de CSS externe)
- ✅ Pas de JavaScript
- ✅ Images emoji (pas de chargement externe)

### Performance
- ✅ Aucune image externe (sauf logo optionnel)
- ✅ CSS minimal inline
- ✅ Poids léger (~5-10KB par email)
- ✅ Chargement rapide

### Accessibilité
- ✅ Contraste suffisant (WCAG AA)
- ✅ Taille de police lisible (min 11px)
- ✅ Hiérarchie claire
- ✅ Texte alternatif pour les emoji

---

## 🔧 Personnalisation

### Variables d'Environnement
```bash
LOGO_URL=https://votre-domaine.com/logo.png  # Optionnel
PLATFORM_URL=https://scolaris.app
SUPPORT_EMAIL=support@scolaris.app
```

### Contenu Dynamique
Tous les templates utilisent les variables du payload :
- `<%= @payload[:variables][:folder_number] %>`
- `<%= @payload[:variables][:applicant_name] %>`
- `<%= @payload[:variables][:amount_requested] %>`
- `<%= @payload[:variables][:currency] || 'XOF' %>`
- `<%= @payload[:variables][:country_name] %>`

---

## 📊 Mapping des Événements

| Événement | Template | Badge | Couleur |
|-----------|----------|-------|---------|
| `LOAN_SUBMITTED` | `loan_submitted.html.erb` | 📋 Nouvelle Demande | Bleu |
| `LOAN_APPROVED` | `loan_approved.html.erb` | ✓ Approuvé | Vert |
| `LOAN_REJECTED` | `loan_rejected.html.erb` | ✗ Rejeté | Rouge |
| `COMPLAINT_SUBMITTED` | `complaint_submitted.html.erb` | 📋 Nouvelle Demande | Orange |
| `COMPLAINT_REJECTED` | `complaint_rejected.html.erb` | ✗ Rejeté | Rouge |

---

## 🚀 Avantages du Design

1. **Cohérence** : Même structure pour tous les emails
2. **Lisibilité** : Information facile à scanner
3. **Professionnalisme** : Apparence moderne et soignée
4. **Maintenabilité** : Code simple et modulaire
5. **Performance** : Léger et rapide à charger
6. **Accessibilité** : Contraste et lisibilité optimisés

---

**Date** : <%= Date.current.strftime('%d/%m/%Y') %>  
**Version** : 3.0 - Design System Minimaliste Moderne
