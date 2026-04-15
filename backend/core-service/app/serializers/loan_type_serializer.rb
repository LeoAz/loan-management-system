class LoanTypeSerializer
  include JSONAPI::Serializer
  attributes :name, :monthly_rate, :duration_months, :active
end