class LoanType < ApplicationRecord
  include Discard::Model

  belongs_to :country
  has_many :loan_folders

  validates :name, :monthly_rate, :duration_months, :country, presence: true

  scope :active, -> { where(active: true).kept }
end
