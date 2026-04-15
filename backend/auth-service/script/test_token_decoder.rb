# scripts/test_token_decoder.rb
require_relative '../config/environment'
require 'jwt'

puts "=========================================================="
puts "🚀 SCOLARIS : TEST DÉCODAGE TOKEN AUTH-SERVICE"
puts "=========================================================="

# 1. Récupération d'un utilisateur (Admin ou Student pour le test)
user = User.first

if user.nil?
  puts "❌ Erreur : Aucun utilisateur trouvé. Lancez 'rails db:seed'."
  exit
end

# 2. Préparation du Payload (Simule ce que devise-jwt fait)
# Note : On inclut les infos demandées : pays, rôle et permissions
primary_country = user.countries.first&.code || 'global'
permissions = user.role.permissions.pluck(:name)

payload = {
  sub: user.id,
  jti: SecureRandom.uuid,
  iat: Time.now.to_i,
  exp: (Time.now + 24.hours).to_i,
  country: primary_country,
  role: user.role.name,
  permissions: permissions
}

# 3. Encodage du Token (Utilise la clé de ton .env)
secret = ENV['DEVISE_JWT_SECRET_KEY']
token = JWT.encode(payload, secret, 'HS256')

puts "\n🔑 TOKEN GÉNÉRÉ :"
puts token

puts "\n----------------------------------------------------------"

# 4. Décodage du Token (Simule ce que fait le File-Service)
begin
  decoded_token = JWT.decode(token, secret, true, { algorithm: 'HS256' })
  data = decoded_token.first

  puts "✅ TOKEN DÉCODÉ AVEC SUCCÈS :"
  puts "----------------------------------------------------------"
  puts "👤 Utilisateur  : #{user.username} (ID: #{data['sub']})"
  puts "🌍 Pays (Dossier): #{data['country']}"
  puts "🎖️ Rôle         : #{data['role']}"
  puts "🔐 Permissions  : #{data['permissions'].join(', ')}"
  puts "----------------------------------------------------------"

  # Test de validation logique
  if data['permissions'].include?('upload_document')
    puts "💡 Statut : Cet utilisateur PEUT uploader des documents."
  else
    puts "💡 Statut : Cet utilisateur n'a pas la permission 'upload_document'."
  end

rescue JWT::DecodeError => e
  puts "❌ ERREUR DE DÉCODAGE : #{e.message}"
end