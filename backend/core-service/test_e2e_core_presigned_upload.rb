require 'net/http'
require 'uri'
require 'json'
require 'aws-sdk-s3'
require 'jwt'

CORE_URL = ENV.fetch('CORE_URL', 'http://localhost:3001')
S3_ENDPOINT = ENV.fetch('S3_ENDPOINT', 'http://localhost:4566')
BUCKET_NAME = ENV.fetch('AWS_BUCKET_NAME', 'scolaris-loan-documents')

# Récupérer la secret key JWT du container core-service
JWT_SECRET = `docker exec scolaris-core-service printenv DEVISE_JWT_SECRET_KEY`.strip
JWT_SECRET = 'test_secret' if JWT_SECRET.empty?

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

puts "🚀 Démarrage du test E2E (Core presigned upload): Dossier -> Échéancier -> Remboursement -> Document via Core -> Upload S3 -> Vérifs"

# S3 client
s3 = Aws::S3::Client.new(
  region: 'us-east-1',
  access_key_id: 'test',
  secret_access_key: 'test',
  endpoint: S3_ENDPOINT,
  force_path_style: true
)

# 1. Setup dossier + échéancier dans le conteneur (rails runner)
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

File.write('/tmp/setup_e2e_core_presigned.rb', setup_script)
`docker cp /tmp/setup_e2e_core_presigned.rb scolaris-core-service:/tmp/setup_e2e_core_presigned.rb`
setup_output = `docker exec scolaris-core-service bundle exec rails runner /tmp/setup_e2e_core_presigned.rb`.strip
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
  notes: 'Paiement E2E (core presigned)'
}.to_json
response = http.request(request)
if response.code.to_i != 201
  puts "❌ Erreur création remboursement (#{response.code}): #{response.body}"
  exit 1
end
repayment = JSON.parse(response.body)['data']
repayment_id = repayment['id']
puts "✅ Remboursement créé : #{repayment_id}"

# 3. Demander au Core de créer un document (owner = Repayment) -> obtention d'une URL d'upload signée S3 via file-service
core_doc_uri = URI.parse("#{CORE_URL}/api/loans/documents")
core_doc_req = Net::HTTP::Post.new(core_doc_uri.path, {
  'Content-Type' => 'application/json',
  'Authorization' => "Bearer #{token}"
})
filename = "proof_repayment_#{repayment_id}.pdf"
core_doc_req.body = {
  owner_type: 'Repayment',
  owner_id: repayment_id,
  category: 'repayment_proof',
  filename: filename,
  content_type: 'application/pdf'
}.to_json

http2 = Net::HTTP.new(core_doc_uri.host, core_doc_uri.port)
res_core_doc = http2.request(core_doc_req)
if res_core_doc.code.to_i != 201
  puts "❌ Erreur Core Documents#create (#{res_core_doc.code}): #{res_core_doc.body}"
  exit 1
end
core_doc_payload = JSON.parse(res_core_doc.body)
document_id = core_doc_payload.dig('file_service','document_id')
upload_url  = core_doc_payload.dig('file_service','upload_url')
s3_key     = core_doc_payload.dig('file_service','s3_key')
puts "✅ Core a créé le Document (id file-service: #{document_id}) et fourni une URL signée"

# 4. Uploader le contenu vers S3 via l'URL signée
content = "E2E core presigned upload for repayment #{repayment_id}"
upload_uri = URI.parse(upload_url)
http3 = Net::HTTP.new(upload_uri.host, upload_uri.port)
http3.use_ssl = (upload_uri.scheme == 'https')
put_req = Net::HTTP::Put.new(upload_uri.request_uri)
put_req.body = content
put_req['Content-Type'] = 'application/pdf'
put_res = http3.request(put_req)
if put_res.code.to_i >= 300
  puts "❌ Échec PUT vers URL signée (#{put_res.code}): #{put_res.body}"
  exit 1
end
puts "✅ Upload S3 via URL signée effectué"

# 5. Vérifier sur S3 la présence du fichier et le bon préfixe
expected_prefix = "ML/#{Time.now.year}/#{loan_folder_number}/"
objects = s3.list_objects_v2(bucket: BUCKET_NAME, prefix: expected_prefix).contents
found = objects.find { |o| o.key.include?(File.basename(s3_key)) || o.key.ends_with?(filename) rescue false }
if found
  puts "✅ Fichier trouvé sur S3 (clé: #{found.key}) et préfixe correct"
else
  puts "❌ Fichier introuvable sur S3 sous le préfixe attendu: #{expected_prefix}"
  all = s3.list_objects_v2(bucket: BUCKET_NAME).contents
  puts "Objets présents:"
  all.each { |o| puts " - #{o.key}" }
  exit 1
end

# 6. Vérifier que le core a bien le document rattaché au remboursement
verify_script = <<~RUBY
  r = Repayment.find('#{repayment_id}')
  max = 10
  doc = nil
  max.times do
    r.reload
    doc = r.documents.find_by(filename: '#{filename}')
    break if doc
    sleep 1
  end
  if doc
    puts 'RESULT:SUCCESS'
    activity = r.loan_folder.loan_activities.where(key: 'document.uploaded').last
    puts 'Activity: ' + (activity ? activity.description : 'AUCUNE ACTIVITÉ TROUVÉE')
  else
    puts 'RESULT:FAILURE'
    puts 'Docs: ' + r.documents.map(&:filename).inspect
  end
RUBY
File.write('/tmp/verify_core_presigned.rb', verify_script)
`docker cp /tmp/verify_core_presigned.rb scolaris-core-service:/tmp/verify_core_presigned.rb`
verif_out = `docker exec scolaris-core-service bundle exec rails runner /tmp/verify_core_presigned.rb`
puts verif_out

if verif_out.include?("RESULT:SUCCESS")
  puts "🎉 Test E2E (Core presigned upload) réussi !"
else
  puts "❌ Échec de la vérification finale du document dans le Core"
  exit 1
end
