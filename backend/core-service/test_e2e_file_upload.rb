
require 'net/http'
require 'uri'
require 'json'
require 'aws-sdk-s3'
require 'jwt'

# 1. Configuration
CORE_URL = "http://core-service:3001"
FILE_SERVICE_URL = "http://file-service:3002"
S3_ENDPOINT = "http://localstack:4566"
BUCKET_NAME = "scolaris-loan-documents"
JWT_SECRET = ENV['DEVISE_JWT_SECRET_KEY'] || 'd12be885da174ae1345486117decc24e0b3a81e611fef3ebe8f66de05bf8c9715a123a8e03ee726c17e768f8f4d27c282278d23ba5b76aa2fb105b114f1785f9'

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

puts "🚀 Démarrage du test E2E : Upload de fichier et présence S3"

# Setup S3 Client pour vérification
s3 = Aws::S3::Client.new(
  region: 'us-east-1',
  access_key_id: 'test',
  secret_access_key: 'test',
  endpoint: S3_ENDPOINT,
  force_path_style: true
)

# 2. Création d'un environnement de test (Pays, User, LoanType, LoanFolder)
# On utilise rails runner pour faire ça vite côté core
setup_script = <<~RUBY
  country = Country.find_or_create_by!(code: 'ML') { |c| c.name = 'Mali'; c.currency = 'XOF' }
  admin = User.find_or_create_by!(email: 'admin@scolaris.ml') do |u|
    u.first_name = 'Admin'
    u.last_name = 'E2E'
    u.role = :super_admin
    u.external_auth_id = 'auth-e2e'
  end
  loan_type = LoanType.find_or_create_by!(name: 'Pret Scolaire E2E', country: country) do |lt|
    lt.duration_months = 6
    lt.monthly_rate = 0.0125
  end
  
  applicant = Stakeholder.find_or_create_by!(email: 'test-e2e@example.com') do |s|
    s.first_name = 'Jean'
    s.last_name = 'E2E'
    s.stakeholder_type = :applicant
    s.country = country
  end

  folder = LoanFolder.create!(
    amount_requested: 500000,
    loan_type: loan_type,
    country: country,
    applicant: applicant,
    created_by: admin,
    status: :validated, # On le met direct en validé pour pouvoir faire un remboursement
    start_date: Date.today
  )
  
  # Générer l'échéancier
  Loans::AmortizationGeneratorService.new(folder).call
  
  puts folder.id
RUBY

# Sauvegarder dans un fichier temporaire pour runner
File.write("/tmp/setup_e2e.rb", setup_script)
loan_folder_id = `bundle exec rails runner /tmp/setup_e2e.rb`.strip
puts "✅ Dossier créé : #{loan_folder_id}"

# 3. Création d'un remboursement via API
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
  notes: 'Paiement E2E'
}.to_json

response = http.request(request)
if response.code.to_i != 201
  puts "❌ Erreur création remboursement : #{response.body}"
  exit 1
end

repayment = JSON.parse(response.body)['data']
repayment_id = repayment['id']
puts "✅ Remboursement créé : #{repayment_id}"

# 4. Upload de fichier via File-Service (simulant le client)
puts "📤 Simulation de l'upload vers le file-service..."

# Création d'un fichier temporaire
test_filename = "proof_repayment_#{repayment_id}.pdf"
File.write("/tmp/#{test_filename}", "Contenu de preuve de test E2E")

# On utilise l'endpoint /api/documents/upload qui émet l'événement FILE_UPLOAD
uri_upload = URI.parse("#{FILE_SERVICE_URL}/api/documents/upload")
req_upload = Net::HTTP::Post.new(uri_upload)
form_data = [
  ['file', File.open("/tmp/#{test_filename}")],
  ['country', 'ML'],
  ['year', '2026'],
  ['reference_id', "ML-E2E-#{repayment_id}"],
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

# 5. Attente du traitement asynchrone
puts "⏳ Attente du traitement asynchrone (SQS/Handlers)..."
sleep 5 # Laisser le temps à localstack et aux workers de tourner

# 6. Vérification de la présence sur S3
# Le PathGenerator utilise : country/year/reference_id/timestamp_filename.extension
# On cherche un fichier qui contient le nom original
s3_prefix = "ML/2026/ML-E2E-#{repayment_id}/"

begin
  objects = s3.list_objects_v2(bucket: BUCKET_NAME, prefix: s3_prefix).contents
  found_obj = objects.find { |obj| obj.key.include?(test_filename) }
  
  if found_obj
    puts "✅ Fichier trouvé sur S3 ! (Clé: #{found_obj.key}, Taille: #{found_obj.size} bytes)"
    s3_key = found_obj.key
  else
    puts "❌ Fichier introuvable sur S3 avec le préfixe : #{s3_prefix}"
    # Lister les objets pour voir ce qu'il y a
    puts "Objets dans le bucket #{BUCKET_NAME} :"
    s3.list_objects(bucket: BUCKET_NAME).contents.each do |c|
      puts " - #{c.key}"
    end
    exit 1
  end
rescue => e
  puts "❌ Erreur S3 : #{e.message}"
  exit 1
end

# 7. Vérification du lien dans le Core-Service
verify_core_script = <<~RUBY
  repayment = Repayment.find('#{repayment_id}')
  # Attendre un peu plus pour que l'événement soit traité par le Core
  max_retries = 15
  doc = nil
  max_retries.times do |i|
    repayment.reload
    doc = repayment.documents.last
    break if doc && doc.filename == '#{test_filename}'
    sleep 1
  end

  if doc && doc.filename == '#{test_filename}'
    puts "RESULT:SUCCESS"
    # On cherche l'activité la plus récente pour ce dossier
    activity = repayment.loan_folder.activities.where(key: 'document.attached').order(created_at: :desc).first
    puts "Activity: " + (activity ? activity.description : "AUCUNE ACTIVITÉ TROUVÉE")
  else
    puts "RESULT:FAILURE"
    puts "Docs: " + repayment.documents.map(&:filename).inspect
  end
RUBY

File.write("/tmp/verify_e2e.rb", verify_core_script)
verification = `bundle exec rails runner /tmp/verify_e2e.rb`
puts verification

if verification.include?("RESULT:SUCCESS")
  puts "🎉 Test E2E réussi !"
else
  puts "❌ Échec de la vérification finale dans le Core Service"
  exit 1
end

# Nettoyage
File.delete("/tmp/#{test_filename}")
File.delete("/tmp/setup_e2e.rb")
File.delete("/tmp/verify_e2e.rb")
