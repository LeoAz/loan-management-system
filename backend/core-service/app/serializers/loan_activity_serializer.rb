class LoanActivitySerializer
  include JSONAPI::Serializer

  attributes :key, :description, :metadata, :created_at

  belongs_to :user
end
