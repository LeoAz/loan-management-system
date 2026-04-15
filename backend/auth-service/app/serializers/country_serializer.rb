class CountrySerializer
  include JSONAPI::Serializer

  attributes :id, :name, :code, :created_at
end
