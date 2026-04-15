# Loans List - Architecture

## 📁 Structure

```
features/loans/
├── components/
│   ├── loans-list-refactored.tsx      # Composant principal orchestrateur
│   ├── loan-card-refactored.tsx       # Carte de prêt avec sous-composants
│   ├── loans-list-filters.tsx         # Barre de filtres réutilisable
│   ├── loans-list-empty.tsx           # État vide
│   ├── loans-list-loading.tsx         # État de chargement
│   └── index.ts                       # Exports publics
├── hooks/
│   ├── use-loans-filters.ts           # Hook de gestion des filtres
│   └── use-loans-actions.ts           # Hook d'actions CRUD
├── utils/
│   ├── format.ts                      # Utilitaires de formatage
│   └── status-config.ts               # Configuration des statuts
└── types/
    └── filters.ts                     # Types des filtres
```

## 🎯 Principes de Design

### 1. **Séparation des Responsabilités**
- **Composants UI** : Affichage uniquement
- **Hooks** : Logique métier et état
- **Utils** : Fonctions pures réutilisables
- **Types** : Contrats TypeScript stricts

### 2. **Réutilisabilité**
- Chaque composant est atomique et réutilisable
- Les hooks personnalisés encapsulent la logique complexe
- Les utilitaires sont des fonctions pures testables

### 3. **Performance**
- `memo()` sur tous les composants
- `useCallback()` et `useMemo()` pour optimiser les re-renders
- Debounce automatique sur la recherche
- Pagination côté serveur

### 4. **Maintenabilité**
- Code modulaire et lisible
- Types stricts pour tous les props et retours
- Documentation inline avec JSDoc
- Structure prévisible et cohérente

## 🔧 Utilisation

```tsx
import { LoansList } from '@/features/loans/components';

function GestionDossiersPage() {
  const handleCountsChange = (counts: Record<string, number>) => {
    console.log('Status counts:', counts);
  };

  return (
    <LoansList 
      status="submitted" 
      onCountsChange={handleCountsChange}
    />
  );
}
```

## 🎨 Personnalisation

### Modifier les couleurs de statut

```ts
// utils/status-config.ts
export const STATUS_CONFIG: Record<LoanStatus, StatusConfig> = {
  validated: {
    label: 'Validé',
    bar: 'bg-gradient-to-b from-emerald-400 to-emerald-500',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-500',
  },
  // ...
};
```

### Ajouter un nouveau filtre

```tsx
// 1. Ajouter le type dans types/filters.ts
// 2. Mettre à jour le hook use-loans-filters.ts
// 3. Ajouter le composant dans loans-list-filters.tsx
```

## 📊 Data Flow

```
LoansList (Container)
├── useLoansFilters() → État des filtres
├── useLoanFolders() → Fetch data (React Query)
├── useLoansActions() → Actions CRUD
└── Render:
    ├── LoansListFilters → Barre de filtres
    ├── LoansListLoading → État loading
    ├── LoansListEmpty → État vide
    └── LoanCard[] → Liste des cartes
        ├── InfoField (sub-component)
        ├── FinancialInfo (sub-component)
        ├── FooterInfo (sub-component)
        └── ActionButton (sub-component)
```

## ✅ Meilleures Pratiques Appliquées

### TypeScript
- ✅ Types stricts pour tous les props
- ✅ Génériques pour les fonctions utilitaires
- ✅ Union types pour les valeurs limitées
- ✅ Interfaces explicites pour les objets complexes

### React
- ✅ Functional components uniquement
- ✅ Hooks pour la logique réutilisable
- ✅ Memoization systématique (memo, useCallback, useMemo)
- ✅ Composition over inheritance
- ✅ Render props pattern pour flexibilité

### Architecture
- ✅ Single Responsibility Principle
- ✅ Dependency Injection via props
- ✅ Controlled components
- ✅ Lift state up
- ✅ Présentation/Container pattern

### Performance
- ✅ Code splitting possible (lazy loading)
- ✅ Virtual scrolling ready
- ✅ Optimistic updates ready
- ✅ Debouncing sur les inputs
- ✅ Pagination côté serveur

### Accessibilité
- ✅ Semantic HTML
- ✅ ARIA labels
- ✅ Keyboard navigation
- ✅ Focus management
- ✅ Screen reader friendly

## 🧪 Testing

Chaque composant et hook est testable individuellement :

```ts
// Hook test
const { result } = renderHook(() => useLoansFilters());
expect(result.current.page).toBe(1);

// Component test
render(<LoansListEmpty />);
expect(screen.getByText('Aucun dossier trouvé')).toBeInTheDocument();
```

## 🚀 Évolutions Futures

- [ ] Ajouter tests unitaires (Jest + Testing Library)
- [ ] Storybook pour documentation visuelle
- [ ] Virtual scrolling pour grandes listes
- [ ] Mode dark/light
- [ ] Export CSV/PDF
- [ ] Filtres sauvegardés
- [ ] Notifications temps réel
