class RepaymentPlan < ApplicationRecord
  belongs_to :loan_folder
  has_many :repayments, dependent: :nullify

  enum :status, { pending: 0, paid: 1, partially_paid: 2, cancelled: 3 }, default: :pending

  validates :installment_number, presence: true, uniqueness: { scope: :loan_folder_id }
  validates :due_date, presence: true
  validates :principal_amount, :interest_amount, :total_amount, :remaining_principal, presence: true, numericality: true

  scope :active, -> { where(status: [ :pending, :partially_paid ]) }
end
