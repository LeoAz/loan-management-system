### Guide de Déploiement avec Argo CD - Environnement Test

Ce dossier contient l'ensemble des manifestes Kubernetes nécessaires pour déployer l'application Scolaris sur l'environnement de test (EKS) via Argo CD.

#### 1. Pré-requis
- Accès au cluster EKS configuré.
- Argo CD installé sur le cluster (effectué via Terraform dans le module `helm_addons`).
- CLI `kubectl` et `argocd` installés.

#### 2. Publication des Images sur ECR
Avant de déployer, vous devez builder et pousser les images Docker vers Amazon ECR. Un script est fourni pour automatiser cette étape :

```bash
# S'assurer que les dépôts ECR existent via Terraform
cd scolaris-infrastructure
terraform apply -target=module.ecr

# Revenir à la racine et lancer le script de push
cd ..
./push_to_ecr.sh
```

Le script va :
1. Se connecter à ECR.
2. Builder les Dockerfiles de production (incluant le nouveau `frontend/Dockerfile.prod`).
3. Taguer et pousser les images avec le tag `latest`.

#### 3. Configuration des Secrets et Endpoints
Avant de synchroniser l'application, assurez-vous de mettre à jour les placeholders `xxxx` dans le fichier `common/base-config.yaml` avec les outputs réels de Terraform :
- `DATABASE_URL` (Endpoint RDS)
- `REDIS_URL` (Endpoint ElastiCache)
- `SQS_*_URL` (Endpoints SQS)
- `S3_BUCKET_NAME`

```bash
cd scolaris-infrastructure
terraform output
```

#### 3. Déploiement de l'Application Argo CD
Pour enregistrer l'application dans Argo CD, appliquez le manifeste de définition :

```bash
kubectl apply -f k8s/test/argocd-app.yaml
```

L'application sera automatiquement créée dans le namespace `argocd` et commencera à synchroniser les ressources du dossier `k8s/test` vers le namespace `scolaris-test`.

#### 4. Accès à l'Interface Argo CD
Récupérez le mot de passe initial de l'administrateur :

```bash
kubectl -n argocd get secret argocd-initial-admin-secret -o jsonpath="{.data.password}" | base64 -d; echo
```

Accédez à l'interface via un port-forward (si non exposée publiquement) :
```bash
kubectl port-forward svc/argocd-server -n argocd 8080:443
```
Connectez-vous sur `https://localhost:8080` (Utilisateur: `admin`).

#### 5. Structure du Déploiement
- `common/` : Namespace et ConfigMap partagé.
- `backend/` : Déploiements et Services pour les microservices Rails (Auth, Core, Event, File, Mailer, Notification). Tous écoutent sur le port 3000 interne.
- `frontend/` : Application React (port 80).
- `gateway/` : Nginx (port 80) servant de reverse-proxy interne.
- `ingress/` : AWS Load Balancer Controller (ALB) exposant la `gateway` sur `test.scolaris.com`.
- `kustomization.yaml` : Point d'entrée principal pour Argo CD.

#### 6. Gestion des Images
Les manifestes pointent par défaut vers un registre ECR fictif. Vous devrez mettre à jour l'ID du compte AWS dans les fichiers `backend/*.yaml` et `frontend/frontend.yaml` ou utiliser une transformation Kustomize dans `kustomization.yaml`.

Exemple pour changer l'ID du compte globalement :
```yaml
images:
  - name: 123456789012.dkr.ecr.eu-west-3.amazonaws.com/scolaris-auth-service
    newName: <YOUR_ACCOUNT_ID>.dkr.ecr.eu-west-3.amazonaws.com/scolaris-auth-service
```
