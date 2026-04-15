# backend/auth-service/app/models/country.rb
class Country < ApplicationRecord
  # --- ASSOCIATIONS ---
  # Ajout de dependent: :destroy pour éviter les enregistrements orphelins
  has_many :user_countries, dependent: :destroy
  has_many :users, through: :user_countries

  # --- VALIDATIONS ---
  validates :name, presence: true
  validates :code, presence: true, uniqueness: { case_sensitive: false }

  # --- CALLBACKS POUR SYNCHRONISATION ÉVÉNEMENTIELLE ---
  after_commit :sync_created, on: :create
  after_commit :sync_updated, on: :update
  after_commit :sync_deleted, on: :destroy

  private

  def sync_payload
    {
      external_id: self.id,
      name: self.name,
      code: self.code.upcase
    }
  end

  def sync_created
    EventPublisherService.publish('country', 'created', sync_payload)
  end

  def sync_updated
    if saved_change_to_name? || saved_change_to_code?
      EventPublisherService.publish('country', 'updated', sync_payload)
    end
  end

  def sync_deleted
    EventPublisherService.publish('country', 'deleted', { 
      external_id: self.id, 
      code: self.code.upcase 
    })
  end
end