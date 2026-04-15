require 'net/http'
require 'uri'
require 'json'
require 'aws-sdk-s3'
require 'jwt'
require 'securerandom'

CORE_URL = ENV.fetch('CORE_URL', 'http://localhost:3001')
S3_ENDPOINT = ENV.fetch('S3_ENDPOINT', 'http://localhost:4566')
BUCKET_NAME = ENV.fetch('AWS_BUCKET_NAME', 'scolaris-loan-documents')

# Récupérer la secret key JWT
JWT_SECRET = ENV['DEVISE_JWT_SECRET_KEY'] || 'test_secret'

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

puts "🚀 Démarrage du test E2E (Core Multipart Upload): Dossier -> Échéancier -> Remboursement -> Upload via Core -> SQS -> FileService -> S3 -> Core Handler"

# S3 client
s3 = Aws::S3::Client.new(
  region: 'us-east-1',
  access_key_id: 'test',
  secret_access_key: 'test',
  endpoint: S3_ENDPOINT,
  force_path_style: true
)

# 1. Setup dossier + échéancier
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
  
  applicant = Stakeholder.find_or_create_by!(email: 'test-e2e-#{Time.now.to_i}@example.com') do |s|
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
  
  Loans::AmortizationGeneratorService.new(folder).call
  puts folder.id + '|' + folder.folder_number
RUBY

File.write('/tmp/setup_e2e_full_flow.rb', setup_script)
setup_output = `bundle exec rails runner /tmp/setup_e2e_full_flow.rb`.strip
loan_folder_id, loan_folder_number = setup_output.split('|')
raise "Setup failed: #{setup_output}" if loan_folder_id.nil? || loan_folder_id.empty?
puts "✅ Dossier créé: #{loan_folder_id} (#{loan_folder_number})"

# 2. Création d'un remboursement via API Core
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
  notes: 'Paiement E2E full flow'
}.to_json
response = http.request(request)
if response.code.to_i != 201
  puts "❌ Erreur création remboursement (#{response.code}): #{response.body}"
  exit 1
end
repayment = JSON.parse(response.body)['data']
repayment_id = repayment['id']
puts "✅ Remboursement créé : #{repayment_id}"

# 3. Upload multipart vers le Core-Service
puts "📤 Simulation de l'upload multipart vers le core-service..."
test_filename = "repayment_proof_#{repayment_id}.pdf"
File.write("/tmp/#{test_filename}", "E2E full flow proof content for repayment #{repayment_id}")

core_upload_uri = URI.parse("#{CORE_URL}/api/loans/documents")
core_upload_req = Net::HTTP::Post.new(core_upload_uri.path)
core_upload_req['Authorization'] = "Bearer #{token}"

form_data = [
  ['file', File.open("/tmp/#{test_filename}", "rb")],
  ['owner_type', 'Repayment'],
  ['owner_id', repayment_id],
  ['category', 'repayment_proof'],
  ['filename', test_filename],
  ['content_type', 'application/pdf']
]
core_upload_req.set_form(form_data, 'multipart/form-data')

res_core_upload = Net::HTTP.start(core_upload_uri.host, core_upload_uri.port) do |http_upload|
  http_upload.request(core_upload_req)
end

if res_core_upload.code.to_i != 202
  puts "❌ Erreur upload Core-Service (#{res_core_upload.code}): #{res_core_upload.body}"
  exit 1
end
puts "✅ Core-Service a accepté le fichier (202 Accepted)"

# 4. Attente du traitement asynchrone (Core -> SQS -> FileWorker -> S3 -> SQS -> CoreHandler)
puts "⏳ Attente du traitement asynchrone global (20s)..."
sleep 20

# 5. Vérifier sur S3
expected_prefix = "ML/#{Time.now.year}/#{loan_folder_number}/"
puts "🔍 Vérification sur S3 (prefix: #{expected_prefix})"
begin
  objects = s3.list_objects_v2(bucket: BUCKET_NAME, prefix: expected_prefix).contents
  # Normalisation du nom de fichier pour la recherche
  search_pattern = repayment_id
  found = objects.find { |o| o.key.include?(search_pattern) rescue false }
  
  if found
    puts "✅ Fichier trouvé sur S3 ! (Clé: #{found.key})"
  else
    puts "❌ Fichier introuvable sur S3 dans le dossier du pret (Pattern: #{search_pattern})"
    puts "Objets dans le bucket:"
    s3.list_objects_v2(bucket: BUCKET_NAME).contents.each { |o| puts " - #{o.key}" } rescue nil
    exit 1
  end
rescue => e
  puts "❌ Erreur S3 : #{e.message}"
  exit 1
end

# 6. Vérifier le lien final dans le Core-Service
verify_script = <<~RUBY
  r = Repayment.find('#{repayment_id}')
  doc = r.documents.find_by(filename: '#{test_filename}')
  if doc
    puts 'RESULT:SUCCESS'
    activity = r.loan_folder.loan_activities.where(key: 'document.attached').last
    puts 'Activity: ' + (activity ? activity.description : 'AUCUNE ACTIVITÉ TROUVÉE')
  else
    puts 'RESULT:FAILURE'
    puts 'Docs: ' + r.documents.map(&:filename).inspect
  end
RUBY
File.write('/tmp/verify_full_flow.rb', verify_script)
verif_out = `bundle exec rails runner /tmp/verify_full_flow.rb`
puts verif_out

if verif_out.include?("RESULT:SUCCESS")
  puts "🎉 Test E2E Full Flow (Core Multipart) réussi !"
else
  puts "❌ Échec de la vérification finale dans le Core"
  exit 1
end

# Nettoyage
File.delete("/tmp/#{test_filename}") rescue nil
