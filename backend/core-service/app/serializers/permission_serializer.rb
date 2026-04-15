class PermissionSerializer
  include JSONAPI::Serializer
  attributes :can_read, :can_create, :can_update, :can_delete, :can_validate, :description, :user_id, :loan_type_id

  belongs_to :user
  belongs_to :loan_type
end