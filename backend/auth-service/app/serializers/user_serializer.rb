class UserSerializer
  include JSONAPI::Serializer

  attributes :id, :email, :username, :first_name, :last_name, :job_title, :created_at

  attribute :role do |user|
    user.role&.name
  end

  attribute :countries do |user|
    user.countries.pluck(:code)
  end

  attribute :primary_country do |user|
    user.countries.first&.code || 'global'
  end

  attribute :permissions do |user|
    user.role&.permissions&.pluck(:name) || []
  end

  attribute :is_discarded do |user|
    user.discarded?
  end
end
