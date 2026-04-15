class Document < ApplicationRecord
  self.implicit_order_column = "created_at"

  validates :country, :year, :reference_id, :filename, :s3_key, presence: true
  
  STATUSES = %w[pending uploaded processing completed failed].freeze
  validates :status, inclusion: { in: STATUSES }

  scope :by_reference, ->(ref) { where(reference_id: ref) if ref.present? }
  scope :by_country, ->(country) { where(country: country) if country.present? }
end