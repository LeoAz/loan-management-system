
require_relative 'config/environment'

puts "🚀 Test d'upload Active Storage vers Localstack..."

begin
  content = "Test content - #{Time.now}"
  key = "test_upload_#{Time.now.to_i}.txt"
  
  puts "📤 Tentative d'upload direct via ActiveStorage::Blob.service..."
  ActiveStorage::Blob.service.upload(key, StringIO.new(content))
  puts "✅ Upload réussi avec la clé : #{key}"

  puts "📥 Tentative de téléchargement..."
  downloaded_content = ActiveStorage::Blob.service.download(key)
  
  if downloaded_content == content
    puts "✅ Téléchargement réussi et contenu identique !"
  else
    puts "❌ Erreur : Le contenu téléchargé ne correspond pas."
    exit 1
  end

  puts "🗑️ Nettoyage du fichier de test..."
  ActiveStorage::Blob.service.delete(key)
  puts "✅ Nettoyage terminé."

  puts "🎉 Test terminé avec succès !"
rescue => e
  puts "❌ Échec du test : #{e.message}"
  puts e.backtrace.join("\n")
  exit 1
end
