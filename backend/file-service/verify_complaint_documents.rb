#!/usr/bin/env ruby
# Script pour vérifier la présence des documents sur S3 (localstack)
# Usage: bundle exec rails runner verify_complaint_documents.rb

require 'aws-sdk-s3'

# Configuration S3 pour localstack
s3_client = Aws::S3::Client.new(
  region: ENV.fetch('AWS_REGION', 'us-east-1'),
  access_key_id: ENV.fetch('AWS_ACCESS_KEY_ID', 'test'),
  secret_access_key: ENV.fetch('AWS_SECRET_ACCESS_KEY', 'test'),
  endpoint: ENV.fetch('AWS_ENDPOINT_URL', 'http://localstack:4566'),
  force_path_style: true
)

bucket_name = ENV.fetch('AWS_BUCKET_NAME', 'scolaris-documents')

puts "=== Vérification des documents sur S3 ==="
puts "Bucket: #{bucket_name}"
puts "Endpoint: #{ENV.fetch('AWS_ENDPOINT_URL', 'http://localstack:4566')}"
puts

begin
  # Lister tous les objets dans le bucket
  response = s3_client.list_objects_v2(bucket: bucket_name)

  if response.contents.empty?
    puts "Aucun document trouvé dans le bucket"
  else
    puts "Documents trouvés (#{response.contents.count}):"
    puts

    response.contents.each do |object|
      puts "- Clé: #{object.key}"
      puts "  Taille: #{object.size} bytes"
      puts "  Dernière modification: #{object.last_modified}"
      puts

      # Vérifier si c'est un document de complaint
      if object.key.include?('complaint') || object.key.include?('DOS-')
        puts "  ✅ Document de complaint/dossier détecté"
      end
    end
  end

  # Vérifier les documents en base de données
  puts
  puts "=== Documents en base de données (file-service) ==="

  # Ce script doit être exécuté dans le contexte du file-service
  # Pour l'instant, on affiche juste les objets S3

rescue Aws::S3::Errors::NoSuchBucket
  puts "❌ Le bucket '#{bucket_name}' n'existe pas"
  puts "Créez le bucket avec: aws --endpoint-url=http://localstack:4566 s3 mb s3://#{bucket_name}"
rescue => e
  puts "❌ Erreur: #{e.message}"
  puts e.backtrace.first(5).join("\n")
end
