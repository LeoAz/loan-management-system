class Country < ApplicationRecord
  include Discard::Model

  has_many :user_countries, dependent: :destroy
  has_many :users, through: :user_countries
  has_many :stakeholders
  has_many :loan_folders

  validates :name, presence: true
  validates :code, presence: true, uniqueness: true
  validates :currency, presence: true, length: { is: 3 }, allow_blank: true

  # Scope pour récupérer les pays non supprimés
  scope :active, -> { kept }
end
