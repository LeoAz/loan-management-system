# backend/auth-service/app/models/role.rb
class Role < ApplicationRecord
  # --- ASSOCIATIONS ---
  has_many :users
  
  has_and_belongs_to_many :permissions, 
    after_add: :broadcast_role_update,
    after_remove: :broadcast_role_update

  # --- VALIDATIONS ---
  validates :name, presence: true, uniqueness: { case_sensitive: false }

  # --- CALLBACKS ---
  after_commit :broadcast_role_update, on: :update

  # --- HELPERS ---
  def super_admin?
    name == 'Super admin'
  end

  private

  def broadcast_role_update(_permission = nil)
    current_permissions = self.permissions.pluck(:name)

    EventPublisherService.publish('ROLE_SYNC', 'updated', {
      role_name: self.name,
      permissions: current_permissions
    })

    Rails.logger.info "[SQS] Role Sync: Permissions updated for role '#{self.name}'"
  end
end