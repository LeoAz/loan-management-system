class RepaymentSerializer
  include JSONAPI::Serializer

  set_type :repayment

  attributes :amount, :payment_date, :payment_method, :reference_number, :notes, :status

  belongs_to :loan_folder, serializer: LoanFolderSerializer
  belongs_to :repayment_plan, serializer: RepaymentPlanSerializer, if: Proc.new { |record| record.repayment_plan_id.present? }

  has_many :documents, serializer: DocumentSerializer
end
