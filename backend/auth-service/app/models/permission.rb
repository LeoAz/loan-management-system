class Permission < ApplicationRecord
  validates :name, presence: true, uniqueness: true,
            format: { with: /\A[a-z_]+\.[a-z_]+\z/, message: "doit être au format 'ressource.action' (ex: user.read)" }
  has_and_belongs_to_many :roles
end
