# Guide d'Intégration - Système d'Upload et Validation

## 🚀 Intégration Rapide

### Étape 1 : Utiliser le nouveau modal de validation

Dans `loan-header.tsx`, remplacez le Dialog de validation existant par le nouveau composant :

```tsx
// 1. Importer le composant
import { ValidationModal } from '../validation-modal';

// 2. Ajouter l'état pour le modal
const [isValidationModalOpen, setIsValidationModalOpen] = useState(false);

// 3. Remplacer le bouton de validation
{folder.status === 'submitted' && (
  <>
    <Button 
      size="sm" 
      className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
      onClick={() => setIsValidationModalOpen(true)}
    >
      <CheckCircle2 className="h-4 w-4" />
      Valider
    </Button>

    <ValidationModal
      isOpen={isValidationModalOpen}
      onClose={() => setIsValidationModalOpen(false)}
      onValidate={() => {
        validateMutation.mutate();
        setIsValidationModalOpen(false);
      }}
      attachedDocs={attachedDocs}
      isValidationPending={validateMutation.isPending}
    />
  </>
)}
```

### Étape 2 : Vérifier les catégories de documents

Les catégories sont maintenant centralisées dans `utils.ts` :

```tsx
// Catégories obligatoires pour validation
export const REQUIRED_DOCUMENTS_FOR_VALIDATION = [
  DOCUMENT_CATEGORIES.FINANCING_REQUEST,      // Demande de financement
  DOCUMENT_CATEGORIES.REPAYMENT_COMMITMENT,   // Engagement à rembourser
  DOCUMENT_CATEGORIES.ACCOUNT_OPENING,        // Ouverture de compte
  DOCUMENT_CATEGORIES.MICROFINANCE_RECEIPT,   // Reçu frais micro finance
  DOCUMENT_CATEGORIES.INITIAL_CONTRIBUTION,   // Reçu de l'apport initial
  DOCUMENT_CATEGORIES.STUDENT_PASSPORT,       // Passeport de l'étudiant
  DOCUMENT_CATEGORIES.GUARANTOR_ID,           // CNI ou passeport du garant
  DOCUMENT_CATEGORIES.RESIDENCE_CERTIFICATE,  // Certificat de résidence
  DOCUMENT_CATEGORIES.SIGNED_AMORTIZATION_TABLE, // Tableau d'amortissement signé
] as const;
```

### Étape 3 : Personnaliser les catégories

Pour modifier les catégories, éditez `utils.ts` :

```tsx
// Ajouter une nouvelle catégorie
export const DOCUMENT_CATEGORIES = {
  // ... existant
  NEW_DOCUMENT: 'NEW_DOCUMENT',
} as const;

// Ajouter le label
export const DOCUMENT_CATEGORY_LABELS: Record<string, string> = {
  // ... existant
  [DOCUMENT_CATEGORIES.NEW_DOCUMENT]: 'Nouveau document',
};

// Rendre obligatoire (optionnel)
export const REQUIRED_DOCUMENTS_FOR_VALIDATION = [
  // ... existant
  DOCUMENT_CATEGORIES.NEW_DOCUMENT,
] as const;
```

## 📊 Workflow Utilisateur

### 1. Upload de Documents

```
Utilisateur → Sélectionne fichiers → Modal s'ouvre
↓
Pour chaque fichier :
  - Nom du fichier affiché
  - Sélecteur de catégorie avec badge "REQUIS" si obligatoire
  - Bouton supprimer
↓
Clique "Enregistrer les documents"
↓
Upload avec catégories associées
```

### 2. Validation de Dossier

```
Admin → Clique "Valider" → Modal de validation s'ouvre
↓
Affichage :
  - ✅ Documents présents (vert)
  - ❌ Documents manquants (rouge)
  - Compteur : X / 9 documents
  - Alerte si manquants
↓
Si documents manquants :
  - Option 1 : Bloquer validation
  - Option 2 : Autoriser avec avertissement
↓
Clique "Valider le dossier"
↓
Dossier validé ✅
```

## 🔍 Points de Vérification

### Après l'intégration, vérifiez :

- [ ] Les catégories s'affichent correctement dans le sélecteur
- [ ] Le badge "REQUIS" apparaît sur les bonnes catégories
- [ ] Le modal de validation affiche tous les documents obligatoires
- [ ] Les statuts (Présent/Manquant) sont corrects
- [ ] Le bouton de validation fonctionne
- [ ] Les documents uploadés sont bien catégorisés
- [ ] La validation met à jour le statut du dossier

## 🐛 Dépannage

### Problème : "Catégories non chargées"

**Solution :** Vérifiez que `DOCUMENT_CATEGORIES` est bien exporté depuis `utils.ts`

```tsx
// ✅ Correct
export const DOCUMENT_CATEGORIES = { ... }

// ❌ Incorrect
const DOCUMENT_CATEGORIES = { ... }
```

### Problème : "Modal ne s'ouvre pas"

**Solution :** Vérifiez l'état `isOpen` et le handler `onClose`

```tsx
// ✅ Correct
<ValidationModal
  isOpen={isValidationModalOpen}
  onClose={() => setIsValidationModalOpen(false)}
  ...
/>

// ❌ Incorrect
<ValidationModal
  isOpen={true}  // Toujours ouvert
  onClose={() => {}}  // Ne ferme pas
  ...
/>
```

### Problème : "Documents non détectés"

**Solution :** Vérifiez la structure des documents attachés

```tsx
// Structure attendue
attachedDocs = [
  { 
    id: "1", 
    attributes: { 
      category: "FINANCING_REQUEST" 
    } 
  }
]

// ✅ Accès correct
const category = doc.attributes.category;
```

## 🎨 Personnalisation Avancée

### Modifier le seuil de validation

Par défaut, la validation est possible même sans tous les documents. Pour changer :

```tsx
// Dans validation-modal.tsx, ligne 26
const canValidate = hasAllRequiredDocs; // Bloquer si manquants
// OU
const canValidate = true; // Toujours autoriser
// OU
const canValidate = presentDocsCount >= 7; // Au moins 7/9 documents
```

### Ajouter des règles métier

```tsx
// Exemple : Document obligatoire seulement si montant > 1M
const isRequired = (category: string) => {
  if (category === DOCUMENT_CATEGORIES.INITIAL_CONTRIBUTION) {
    return folder.amount_requested > 1000000;
  }
  return REQUIRED_DOCUMENTS_FOR_VALIDATION.includes(category as any);
};
```

## 📈 Métriques à Suivre

- **Taux de completion** : % de dossiers avec tous les documents
- **Documents manquants** : Les plus fréquemment oubliés
- **Temps de validation** : Temps entre soumission et validation
- **Erreurs d'upload** : Échecs d'upload par catégorie

## 🔐 Sécurité

### Points importants :

- ✅ Validation côté client ET serveur
- ✅ Taille max des fichiers (configurable)
- ✅ Types de fichiers autorisés
- ✅ Scan antivirus sur le serveur (recommandé)
- ✅ Nommage sécurisé des fichiers
- ✅ Permissions d'accès aux documents

## 📚 Ressources

- [Documentation complète](./UPLOAD_VALIDATION_IMPROVEMENTS.md)
- [Types TypeScript](./types/filters.ts)
- [Utilitaires](./utils/format.ts)
- [Configuration des statuts](./utils/status-config.ts)
