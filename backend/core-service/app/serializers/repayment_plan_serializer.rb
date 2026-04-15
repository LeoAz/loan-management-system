class RepaymentPlanSerializer
  include JSONAPI::Serializer

  set_type :repayment_plan

  attributes :installment_number, :due_date, :principal_amount, :interest_amount, :total_amount, :remaining_principal, :status

  belongs_to :loan_folder, serializer: LoanFolderSerializer
end
