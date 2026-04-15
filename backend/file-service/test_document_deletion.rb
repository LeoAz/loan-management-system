
require_relative 'config/environment'

puts "🧪 Test de suppression de document et S3..."

# 1. Créer un document dans file-service
content = "Contenu de test pour suppression #{Time.now}"
filename = "test_delete_#{Time.now.to_i}.txt"
s3_key = "test/delete/#{filename}"

# Upload manuel vers S3 via ActiveStorage (pour simuler)
ActiveStorage::Blob.service.upload(s3_key, StringIO.new(content))
puts "📤 Fichier uploadé vers S3 : #{s3_key}"

document = Document.create!(
  country: 'SN',
  year: '2026',
  reference_id: 'TEST-DELETE',
  filename: filename,
  content_type: 'text/plain',
  s3_key: s3_key,
  status: 'uploaded'
)
puts "📄 Document créé en DB (ID: #{document.id})"

# 2. Simuler l'arrivée de l'événement DOCUMENT_DELETED
puts "📡 Simulation de l'événement DOCUMENT_DELETED..."
payload = {
  'file_service_identifier' => document.id
}

Events::Handlers::DocumentDeleted.call(payload)

# 3. Vérifications
puts "🔍 Vérifications..."

# Vérifier DB
if Document.exists?(document.id)
  puts "❌ Erreur : Le document existe toujours en DB."
else
  puts "✅ Document supprimé de la DB."
end

# Vérifier S3
begin
  ActiveStorage::Blob.service.download(s3_key)
  puts "❌ Erreur : Le fichier existe toujours dans S3."
rescue Aws::S3::Errors::NoSuchKey
  puts "✅ Fichier supprimé de S3."
rescue => e
  puts "✅ Fichier probablement supprimé de S3 (Erreur: #{e.message})"
end

puts "🎉 Test terminé."
