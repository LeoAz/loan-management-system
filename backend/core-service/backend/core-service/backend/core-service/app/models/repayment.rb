class Repayment < ApplicationRecord
  belongs_to :loan_folder
  belongs_to :repayment_plan, optional: true

  validates :amount, presence: true, numericality: { greater_than: 0 }
  validates :payment_date, presence: true

  after_create :update_repayment_plan_status

  private

  def update_repayment_plan_status
    return unless repayment_plan

    total_paid = Repayment.where(repayment_plan_id: repayment_plan_id).sum(:amount)
    
    if total_paid >= repayment_plan.total_amount
      repayment_plan.paid!
    elsif total_paid > 0
      repayment_plan.partially_paid!
    end
  end
end
