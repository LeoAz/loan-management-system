# test_s3_cleanup.rb
require 'aws-sdk-s3'

doc_id = '0cb147e5-1554-4d36-a507-5f3e8ceacab9'
document = Document.find_by(id: doc_id)

unless document
  puts "❌ Document non trouvé dans Core-Service"
  exit 1
end

identifier = document.file_service_identifier
puts "🔍 Document Core trouvé: #{document.filename}"
puts "🔍 Identifier File-Service: #{identifier}"

# On va maintenant vérifier dans le File-Service
# Note: On doit exécuter ça dans le contexte du File-Service pour voir sa DB
# Mais on peut d'abord simuler l'envoi de l'event si on veut tester le déclenchement
# Ou juste vérifier les logs du file-service après une suppression réelle.

puts "--- Simulation de suppression ---"
# On appelle manuellement la publication de l'event pour voir ce qui part
EventPublisher.publish(
  event_type: 'DOCUMENT',
  action: 'DELETED',
  data: { 
    id: document.id,
    file_service_identifier: document.file_service_identifier 
  }
)
puts "✅ Event DOCUMENT_DELETED publié vers SQS"
