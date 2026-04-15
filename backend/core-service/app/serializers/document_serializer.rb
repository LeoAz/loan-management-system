class DocumentSerializer
  include JSONAPI::Serializer
  attributes :file_service_identifier, :category, :filename, :documentable_type, :documentable_id, :created_at
  
  attribute :download_url do |object|
    object.download_url
  end
end