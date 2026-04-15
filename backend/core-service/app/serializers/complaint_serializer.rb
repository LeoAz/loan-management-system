# app/serializers/complaint_serializer.rb
class ComplaintSerializer
  include JSONAPI::Serializer
  attributes :complaint_date, :reason, :status, :admin_comment, :processed_at, :created_at

  attribute :loan_folder_number do |object|
    object.loan_folder.folder_number
  end

  attribute :created_by_name do |object|
    object.created_by.full_name
  end

  attribute :processed_by_name do |object|
    object.processed_by&.full_name
  end

  attribute :documents do |object|
    DocumentSerializer.new(object.documents.kept)
  end
end
