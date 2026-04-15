# app/models/document.rb
class Document < ApplicationRecord
  include Discard::Model

  belongs_to :documentable, polymorphic: true

  validates :file_service_identifier, presence: true
  validates :category, presence: true

  # Pour générer une URL de téléchargement via le file-service
  def download_url
    FileServiceClient.fetch_download_url(file_service_identifier, filename)
  rescue => _
    nil
  end
end
