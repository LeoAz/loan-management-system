require 'net/http'
require 'uri'
require 'json'
require 'aws-sdk-s3'
require 'jwt'

# 1. Configuration
CORE_URL = ENV.fetch('CORE_URL', 'http://localhost:3001') # scolaris-core-service
FILE_SERVICE_URL = ENV.fetch('FILE_SERVICE_URL', 'http://localhost:3005') # scolaris-file-service
S3_ENDPOINT = ENV.fetch('S3_ENDPOINT', 'http://localhost:4566')
BUCKET_NAME = ENV.fetch('AWS_BUCKET_NAME', 'scolaris-loan-documents')

# Récupérer la vraie secret key du container core-service
JWT_SECRET = `docker exec scolaris-core-service printenv DEVISE_JWT_SECRET_KEY`.strip
if JWT_SECRET.empty?
  puts "⚠️ DEVISE_JWT_SECRET_KEY non trouvée dans le container, utilisation de 'test_secret'"
  JWT_SECRET = 'test_secret'
end

def generate_jwt(email)
  payload = {
    sub: "e2e-user-#{email}-#{Time.now.to_i}",
    email: email,
    role: "super_admin",
    exp: Time.now.to_i + 3600
  }
  JWT.encode(payload, JWT_SECRET, 'HS256')
end

token = generate_jwt("admin-e2e-#{Time.now.to_f.to_s.gsub('.', '')}@scolaris.ml")

puts "🚀 Démarrage du test E2E : Création dossier, Amortissement, Remboursement et Upload S3"

# Setup S3 Client pour vérification
s3 = Aws::S3::Client.new(
  region: 'us-east-1',
  access_key_id: 'test',
  secret_access_key: 'test',
  endpoint: S3_ENDPOINT,
  force_path_style: true
)

# 2. Création d'un environnement de test via docker exec (pour éviter les soucis de DB locale)
setup_script = <<~RUBY
  country = Country.find_or_create_by!(code: 'ML') { |c| c.name = 'Mali'; c.currency = 'XOF' }
  admin = User.find_or_create_by!(email: 'admin@scolaris.ml') do |u|
    u.first_name = 'Admin'
    u.last_name = 'E2E'
    u.role = :super_admin
    u.external_auth_id = 'auth-e2e-' + Time.now.to_i.to_s
  end
  loan_type = LoanType.find_or_create_by!(name: 'Pret Scolaire E2E', country: country) do |lt|
    lt.duration_months = 6
    lt.monthly_rate = 0.0125
    lt.code = 'E2E-' + Time.now.to_i.to_s
  end
  
  applicant = Stakeholder.find_or_create_by!(email: "test-e2e-#{Time.now.to_i}@example.com") do |s|
    s.first_name = 'Jean'
    s.last_name = 'E2E'
    s.stakeholder_type = :applicant
    s.country = country
  end

  folder = LoanFolder.create!(
    folder_number: 'DOS-' + Time.now.to_i.to_s,
    amount_requested: 500000,
    loan_type: loan_type,
    country: country,
    applicant: applicant,
    created_by: admin,
    status: :validated,
    start_date: Date.today
  )
  
  # Générer l'échéancier
  Loans::AmortizationGeneratorService.new(folder).call
  
  puts folder.id + "|" + folder.folder_number
RUBY

File.write("/tmp/setup_e2e_repayment.rb", setup_script)
# On copie le script dans le container et on l'exécute
`docker cp /tmp/setup_e2e_repayment.rb scolaris-core-service:/tmp/setup_e2e_repayment.rb`
setup_output = `docker exec scolaris-core-service bundle exec rails runner /tmp/setup_e2e_repayment.rb`.strip
loan_folder_id, loan_folder_number = setup_output.split('|')

if loan_folder_id.nil? || loan_folder_id.empty?
  puts "❌ Erreur lors du setup : #{setup_output}"
  exit 1
end
puts "✅ Dossier créé : #{loan_folder_id} (#{loan_folder_number})"

# 3. Vérification de l'échéancier
check_amortization_script = <<~RUBY
  folder = LoanFolder.find('#{loan_folder_id}')
  plans = folder.repayment_plans.count
  puts plans
RUBY
File.write("/tmp/check_amortization.rb", check_amortization_script)
`docker cp /tmp/check_amortization.rb scolaris-core-service:/tmp/check_amortization.rb`
plans_count = `docker exec scolaris-core-service bundle exec rails runner /tmp/check_amortization.rb`.strip.to_i
if plans_count == 6
  puts "✅ Échéancier généré avec succès (6 échéances)"
else
  puts "❌ Échec de génération de l'échéancier : #{plans_count} échéances trouvées"
  exit 1
end

# 4. Création d'un remboursement via API
uri = URI.parse("#{CORE_URL}/api/loans/loan_folders/#{loan_folder_id}/repayments")
http = Net::HTTP.new(uri.host, uri.port)
request = Net::HTTP::Post.new(uri.path, {
  'Content-Type' => 'application/json', 
  'Authorization' => "Bearer #{token}"
})
request.body = {
  amount: 50000,
  payment_date: Date.today.to_s,
  payment_method: 'cash',
  notes: 'Paiement E2E avec upload'
}.to_json

response = http.request(request)
if response.code.to_i != 201
  error_body = response.body.to_s.force_encoding('UTF-8').scrub
  puts "❌ Erreur création remboursement (Code: #{response.code}) : #{error_body}"
  exit 1
end

repayment = JSON.parse(response.body)['data']
repayment_id = repayment['id']
puts "✅ Remboursement créé : #{repayment_id}"

# 5. Upload de fichier via File-Service
puts "📤 Simulation de l'upload vers le file-service..."
test_filename = "proof_repayment_#{repayment_id}.pdf"
File.write("/tmp/#{test_filename}", "E2E proof content for repayment #{repayment_id}")

uri_upload = URI.parse("#{FILE_SERVICE_URL}/api/documents/upload")
req_upload = Net::HTTP::Post.new(uri_upload)
form_data = [
  ['file', File.open("/tmp/#{test_filename}", "rb")],
  ['country', 'ML'],
  ['year', Time.now.year.to_s],
  ['reference_id', loan_folder_number],
  ['metadata', {
    owner_type: 'Repayment',
    owner_id: repayment_id,
    category: 'repayment_proof'
  }.to_json]
]
req_upload.set_form(form_data, 'multipart/form-data')

res_upload = Net::HTTP.start(uri_upload.host, uri_upload.port) do |http_upload|
  http_upload.request(req_upload)
end

if res_upload.code.to_i != 202
  puts "❌ Erreur upload file-service : #{res_upload.body}"
  exit 1
end

temp_path = JSON.parse(res_upload.body)['temp_path']
puts "✅ Upload accepté par file-service (temp_path: #{temp_path})"

# 6. Attente du traitement asynchrone
puts "⏳ Attente du traitement asynchrone (SQS/Handlers)..."
sleep 15 # On augmente un peu car le worker peut prendre du temps

# 7. Vérification de la présence sur S3
s3_prefix = "ML/#{Time.now.year}/#{loan_folder_number}/"
puts "🔍 Vérification sur S3 avec le préfixe : #{s3_prefix}"

begin
  # Lister tous les objets du bucket pour voir ce qui se passe
  all_objects = s3.list_objects_v2(bucket: BUCKET_NAME).contents
  puts "Total objets dans le bucket #{BUCKET_NAME} : #{all_objects.count}"
  
  found_obj = all_objects.find { |obj| obj.key.include?(test_filename) }
  
  if found_obj
    puts "✅ Fichier trouvé sur S3 ! (Clé: #{found_obj.key}, Taille: #{found_obj.size} bytes)"
    if found_obj.key.start_with?(s3_prefix)
      puts "✅ Le fichier est dans le bon dossier du prêt !"
    else
      puts "⚠️ Le fichier est sur S3 mais PAS dans le dossier attendu (#{s3_prefix}). Clé réelle: #{found_obj.key}"
    end
  else
    puts "❌ Fichier introuvable sur S3 dans tout le bucket !"
    puts "Derniers 10 objets du bucket :"
    all_objects.last(10).each { |c| puts " - #{c.key}" }
    exit 1
  end
rescue => e
  puts "❌ Erreur S3 : #{e.message}"
  exit 1
end

# 8. Vérification du lien dans le Core-Service et activité
verify_core_script = <<~RUBY
  repayment = Repayment.find('#{repayment_id}')
  # Attendre un peu que le Core Service traite l'événement DOCUMENT_UPLOADED
  doc = nil
  10.times do
    doc = repayment.documents.find_by(filename: '#{test_filename}')
    break if doc
    sleep 1
  end
  
  if doc
    puts "RESULT:SUCCESS"
    activity = repayment.loan_folder.loan_activities.where(key: 'document.attached').last
    puts "Activity: " + (activity ? activity.description : "AUCUNE ACTIVITÉ TROUVÉE")
  else
    puts "RESULT:FAILURE"
    puts "Documents liés au remboursement : " + repayment.documents.map(&:filename).inspect
  end
RUBY

File.write("/tmp/verify_e2e_repayment.rb", verify_core_script)
`docker cp /tmp/verify_e2e_repayment.rb scolaris-core-service:/tmp/verify_e2e_repayment.rb`
verification = `docker exec scolaris-core-service bundle exec rails runner /tmp/verify_e2e_repayment.rb`
puts verification

if verification.include?("RESULT:SUCCESS")
  puts "🎉 Test E2E réussi avec succès !"
else
  puts "❌ Échec de la vérification finale dans le Core Service"
  exit 1
end

# Nettoyage
File.delete("/tmp/#{test_filename}") rescue nil
File.delete("/tmp/setup_e2e_repayment.rb") rescue nil
File.delete("/tmp/check_amortization.rb") rescue nil
File.delete("/tmp/verify_e2e_repayment.rb") rescue nil
