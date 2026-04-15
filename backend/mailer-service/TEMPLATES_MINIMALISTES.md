# Templates Email Minimalistes - Scolaris

## 📧 Templates Spécifiques Créés

### 1. **Nouvelle Demande de Prêt**
**Fichier** : `app/views/loan_mailer/loan_submitted.html.erb`

**Design** :
- Header bleu (`#2563eb`)
- Contenu minimaliste avec tableau d'informations
- Badge de statut bleu
- Message d'action simple

**Contenu** :
- Référence dossier
- Demandeur
- Montant demandé
- Pays
- Statut (Soumis)

---

### 2. **Prêt Validé**
**Fichier** : `app/views/loan_mailer/loan_approved.html.erb`

**Design** :
- Header vert (`#16a34a`)
- Encadré du montant accordé en vert
- Badge de statut "Validé"
- Section "Prochaines étapes"

**Contenu** :
- Montant accordé (mis en évidence)
- Détails du dossier
- Liste des prochaines étapes
- Message d'appel à l'action

**Message** :
- "Félicitations ! Votre Prêt est Validé"
- Prochaines étapes listées clairement

---

### 3. **Prêt Rejeté**
**Fichier** : `app/views/loan_mailer/loan_rejected.html.erb`

**Design** :
- Header rouge (`#dc2626`)
- Badge de statut "Rejeté" rouge
- Encadré pour le motif de rejet (si présent)

**Contenu** :
- Référence dossier
- Demandeur
- Montant demandé
- Décision (Rejeté)
- Motif du rejet (optionnel)

**Message** :
- Ton professionnel et empathique
- Invitation à contacter le service client

---

### 4. **Nouvelle Demande de Résiliation**
**Fichier** : `app/views/loan_mailer/complaint_submitted.html.erb`

**Design** :
- Header bleu (`#2563eb`)
- Encadré jaune pour le motif de résiliation
- Contenu minimaliste

**Contenu** :
- Référence dossier
- Demandeur
- Montant du prêt
- Pays
- **Motif de résiliation** (mis en évidence)

**Message** :
- Notification simple et directe
- Invitation à examiner la demande

---

### 5. **Résiliation Rejetée**
**Fichier** : `app/views/loan_mailer/complaint_rejected.html.erb`

**Design** :
- Header rouge (`#dc2626`)
- Badge "Rejeté" rouge
- Encadré pour le commentaire administrateur

**Contenu** :
- Référence dossier
- Demandeur
- Montant du prêt
- Décision (Rejeté)
- Commentaire de l'administrateur (optionnel)

**Message** :
- Information claire du rejet
- "Le contrat de prêt reste donc actif"
- Invitation à contacter le service client

---

## 🎨 Caractéristiques du Design Minimaliste

### Principes
- **Simplicité** : Pas de fioritures, contenu direct
- **Lisibilité** : Hiérarchie claire, espaces blancs
- **Professionnalisme** : Couleurs sobres, typographie soignée
- **Efficacité** : Information essentielle en premier

### Structure Commune
1. **Header** : Logo Scolaris + sous-titre
2. **Contenu** : Titre + message + tableau d'infos
3. **Footer** : Copyright + mention automatique

### Palette de Couleurs
- **Bleu** : `#2563eb` - Actions, soumissions
- **Vert** : `#16a34a` - Succès, validations
- **Rouge** : `#dc2626` - Erreurs, rejets
- **Gris** : `#64748b` - Texte secondaire

### Typographie
- Police système (pas de chargement externe)
- Titre : 20px, bold
- Corps : 14-15px, regular
- Labels : 13px, medium

---

## 🔧 Configuration du Worker

Le worker (`loan_event_worker.rb`) a été mis à jour pour utiliser les bons templates :

```ruby
# Mapping des événements vers les templates
LOAN_CREATED   -> loan_submitted
LOAN_SUBMITTED -> loan_submitted
LOAN_APPROVED  -> loan_approved
LOAN_REJECTED  -> loan_rejected

COMPLAINT_SUBMITTED -> complaint_submitted
COMPLAINT_REJECTED  -> complaint_rejected
```

---

## 📝 Variables Attendues

### Pour les Prêts
```ruby
{
  folder_number: "PR-2024-001",
  applicant_name: "Jean Dupont",
  amount_requested: "500000",
  currency: "XOF",
  country_name: "Sénégal",
  status: "submitted", # approved, rejected
  rejection_comment: "Motif optionnel"
}
```

### Pour les Résiliations
```ruby
{
  folder_number: "PR-2024-001",
  applicant_name: "Jean Dupont",
  amount_requested: "500000",
  currency: "XOF",
  country_name: "Sénégal",
  reason: "Motif de la résiliation",
  status: "rejected", # approved
  rejection_comment: "Commentaire optionnel"
}
```

---

## ✅ Avantages du Design Minimaliste

1. **Performance** : Pas d'images lourdes, chargement rapide
2. **Compatibilité** : Fonctionne sur tous les clients email
3. **Lisibilité** : Information facile à scanner
4. **Maintenance** : Code simple à modifier
5. **Professionnalisme** : Apparence soignée et moderne

---

## 📱 Responsive

- Largeur max : 560px
- Padding adaptatif
- Tableaux fluides
- Compatible mobile

---

**Date** : <%= Date.current.strftime('%d/%m/%Y') %>  
**Version** : 3.0 - Minimaliste
