class RoleSerializer
  include JSONAPI::Serializer

  attributes :id, :name, :created_at

  attribute :permissions do |role|
    role.permissions.map do |permission|
      {
        id: permission.id,
        name: permission.name,
        description: permission.description
      }
    end
  end
end