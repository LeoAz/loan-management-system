class Stakeholder < ApplicationRecord
  include Discard::Model
  include CountryScoped

  has_many :documents, as: :documentable
  has_many :loan_folders_as_applicant, class_name: 'LoanFolder', foreign_key: :applicant_id
  has_many :loan_folders_as_guarantor, class_name: 'LoanFolder', foreign_key: :guarantor_id

  enum :stakeholder_type, { applicant: 0, guarantor: 1 }, default: :applicant
  scope :applicants, -> { where(stakeholder_type: :applicant) }
  scope :guarantors, -> { where(stakeholder_type: :guarantor) }
  
  scope :active, -> { kept }

  validates :last_name, :first_name, presence: true
  validates :stakeholder_type, presence: true
  validates :id_number, presence: true, uniqueness: { scope: :id_type }, allow_blank: true
  validates :email, format: { with: URI::MailTo::EMAIL_REGEXP }, allow_blank: true
  validates :amplitude_account_number, uniqueness: true, allow_blank: true
  
  def full_name
    "#{first_name} #{last_name}".strip.upcase
  end

  def extra_info(key)
    metadata[key.to_s]
  end
end