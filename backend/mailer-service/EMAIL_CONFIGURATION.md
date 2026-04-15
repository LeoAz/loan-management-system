# Configuration des Emails Scolaris

## Variables d'environnement requises

Pour un fonctionnement optimal des templates d'emails, configurez les variables d'environnement suivantes :

### URLs et Assets

```bash
# URL publique du logo Scolaris (optionnel)
# Si non définie, le nom "SCOLARIS" sera affiché en texte stylisé
LOGO_URL=https://votre-domaine.com/logo_scolaris.png

# URL de la plateforme pour les liens dans les emails
PLATFORM_URL=https://scolaris.app

# Email de support
SUPPORT_EMAIL=support@scolaris.app
```

### Configuration AWS pour les pièces jointes

```bash
AWS_ENDPOINT_URL=http://localstack:4566
AWS_DEFAULT_REGION=us-east-1
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
AWS_BUCKET_NAME=scolaris-loan-documents
```

### Email de notification par défaut

```bash
DEFAULT_NOTIFICATION_EMAIL=notifications@scolaris.app
```

## Templates disponibles

### 1. Template de confirmation de prêt (`creation_confirmation_html.erb`)

Ce template gère plusieurs types de notifications :

- **LOAN_SUBMITTED** : Nouvelle demande de prêt
- **LOAN_APPROVED** : Prêt approuvé
- **LOAN_REJECTED** : Prêt rejeté
- **COMPLAINT_SUBMITTED** : Nouvelle demande de résiliation
- **COMPLAINT_APPROVED** : Résiliation approuvée
- **COMPLAINT_REJECTED** : Résiliation rejetée

### 2. Template MJML (`creation_confirmation.mjml.erb`)

Version MJML du template principal avec un design moderne et responsive.

### 3. Template de bienvenue (`welcome_email.html.erb`)

Template simple de test pour la confirmation de prise en compte.

## Structure des données (payload)

### Pour les prêts

```ruby
{
  variables: {
    folder_number: "PR-2024-001",
    id: "loan_123",
    amount_requested: "500000",
    currency: "XOF",
    applicant_name: "Jean Dupont",
    country_name: "Sénégal",
    status: "submitted", # validated, approved, rejected
    rejection_comment: "Commentaire optionnel en cas de rejet"
  }
}
```

### Pour les réclamations

```ruby
{
  variables: {
    folder_number: "PR-2024-001",
    amount_requested: "500000",
    currency: "XOF",
    applicant_name: "Jean Dupont",
    country_name: "Sénégal",
    reason: "Motif de la résiliation",
    status: "pending", # approved, rejected
    rejection_comment: "Commentaire optionnel en cas de rejet"
  }
}
```

## Helper MailHelper

Le helper `MailHelper` fournit des méthodes utilitaires pour les vues :

- `logo_url` : Retourne l'URL du logo ou nil
- `platform_url` : URL de la plateforme
- `support_email` : Email de support
- `format_currency(amount, currency)` : Formate un montant avec devise
- `status_badge_class(status)` : Classe CSS pour le badge de statut
- `status_label(status, is_complaint)` : Label du statut
- `accent_color(status)` : Couleur d'accentuation selon le statut
- `status_icon(status)` : Emoji selon le statut

## Design et styles

### Couleurs principales

- **Bleu principal** : `#2563eb` (soumis/en attente)
- **Vert** : `#16a34a` (approuvé)
- **Rouge** : `#dc2626` (rejeté)
- **Bleu foncé header** : `#1e40af`

### Badges de statut

- `.badge-submitted` : Fond bleu clair `#dbeafe`, texte `#1e40af`
- `.badge-approved` : Fond vert clair `#dcfce7`, texte `#166534`
- `.badge-rejected` : Fond rouge clair `#fee2e2`, texte `#991b1b`

## Tests

Pour tester les templates en développement, vous pouvez utiliser la console Rails :

```ruby
# Tester un email de prêt
payload = {
  to: "test@example.com",
  subject: "Test de prêt",
  template_path: "loan_mailer",
  template: "creation_confirmation_html",
  variables: {
    folder_number: "TEST-001",
    amount_requested: "1000000",
    applicant_name: "Test User",
    country_name: "France",
    status: "submitted"
  }
}

UniversalMailer.send_notification(payload).deliver_now
```

## Recommandations pour le logo

1. **Format** : PNG ou SVG
2. **Taille** : Maximum 200px de largeur
3. **Fond** : Transparent ou blanc
4. **Hébergement** : Utiliser un CDN pour de meilleures performances
5. **HTTPS** : L'URL du logo doit être en HTTPS

## Support

Pour toute question sur les templates d'emails, contactez l'équipe technique à `dev@scolaris.app`.
