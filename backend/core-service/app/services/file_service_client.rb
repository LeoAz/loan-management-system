# app/services/file_service_client.rb
require 'net/http'
require 'uri'

class FileServiceClient
  def self.fetch_download_url(file_service_identifier, filename = nil)
    base_url = ENV.fetch('FILE_SERVICE_BASE_URL', 'http://file-service:3002')
    uri = URI.parse("#{base_url}/api/documents/#{file_service_identifier}")

    if filename.present?
      params = { filename: filename }
      uri.query = URI.encode_www_form(params)
    end
    
    Rails.logger.info "🔗 [FileServiceClient] Requesting URL for #{file_service_identifier} at #{uri}"
    
    res = Net::HTTP.get_response(uri)
    unless res.is_a?(Net::HTTPSuccess)
      Rails.logger.error "❌ [FileServiceClient] HTTP Error: #{res.code} for #{uri}"
      return nil
    end
    
    doc = JSON.parse(res.body)
    unless doc && (doc['download_url'] || doc['s3_key'])
      Rails.logger.error "❌ [FileServiceClient] No download_url or s3_key in response for #{file_service_identifier}: #{res.body}"
      return nil
    end

    return doc if filename == :raw

    rewrite_url(doc['download_url'])
  rescue => e
    Rails.logger.error "❌ [FileServiceClient] error: #{e.message}"
    nil
  end

  def self.rewrite_url(url)
    return nil if url.blank?
    
    public_host = ENV['PUBLIC_S3_HOST'] || 'localhost'
    
    # Si l'URL est déjà formatée pour l'extérieur (contient localhost ou l'hôte public)
    # et ne contient pas le nom de service interne 'file-service', on la garde.
    # Note: On accepte localhost car c'est la valeur par défaut pour PUBLIC_S3_HOST.
    return url if (url.include?(public_host) || url.include?('localhost')) && !url.include?('file-service:3002')
    
    uri = URI.parse(url)
    bucket = ENV['AWS_BUCKET_NAME'] || 'scolaris-loan-documents'
    
    # Correction du Path Style pour Localstack
    if uri.host.start_with?("#{bucket}.")
      uri.path = "/#{bucket}#{uri.path}" if !uri.path.start_with?("/#{bucket}/")
    elsif !uri.path.start_with?("/#{bucket}/")
      uri.path = "/#{bucket}#{uri.path}"
    end

    uri.scheme = ENV['PUBLIC_S3_SCHEME'] || 'http'
    uri.host   = public_host
    
    port_env   = ENV['PUBLIC_S3_PORT'] || '4566'
    uri.port   = port_env.to_i
    
    uri.path = uri.path.gsub('//', '/')
    
    uri.to_s
  rescue => e
    Rails.logger.error "❌ [FileServiceClient] rewrite_url error: #{e.message}"
    url
  end
end
