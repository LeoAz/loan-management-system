# Exécution : docker compose exec file-worker bundle exec rails runner test_s3_notification.rb

puts "🚀 --- SIMULATION NOTIFICATION S3 (EVENT-DRIVEN) ---"

# 1. Préparation d'un document en base pour le test
doc = Document.find_or_create_by!(s3_key: "test/contract_template.docx") do |d|
  d.country = "CMR"
  d.year = "2026"
  d.reference_id = "TEST-S3-#{Time.now.to_i}"
  d.filename = "contract_template.docx"
  d.status = "processing"
  d.metadata = { "template_name" => "loan_contract", "data" => {
    "first_name" => "Brice", 
    "last_name" => "NGoma",
    "amount" => "500.000"
  } }
end

puts "📝 Document préparé : ID #{doc.id}, Key: #{doc.s3_key}"

# 2. Payload au format standard AWS S3 Event Notification
s3_notification_payload = {
  "Records" => [
    {
      "eventVersion" => "2.1",
      "eventSource" => "aws:s3",
      "awsRegion" => "us-east-1",
      "eventTime" => Time.now.iso8601,
      "eventName" => "ObjectCreated:Put",
      "s3" => {
        "bucket" => { "name" => "scolaris-loan-documents" },
        "object" => {
          "key" => "test/contract_template.docx", # La clé doit matcher s3_key
          "size" => 1024
        }
      }
    }
  ]
}

# 3. Simulation de l'arrivée via Shoryuken
puts "\n1️⃣ Envoi de la notification au FileEventWorker..."
FileEventWorker.new.perform(nil, s3_notification_payload.to_json)

# 4. Vérification
doc.reload
puts "\n📊 --- VÉRIFICATION ---"
puts "✅ Statut mis à jour : #{doc.status}"
if doc.status == 'uploaded'
  puts "⚙️  Le PdfGeneratorWorker a été mis en file d'attente (vérifiez les logs Sidekiq)."
else
  puts "❌ Erreur : Le statut n'a pas bougé."
end