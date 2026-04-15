class LoanFolderSerializer
  include JSONAPI::Serializer
  attributes :folder_number, :amount_requested, :status, :created_at,
             :applied_monthly_rate, :applied_duration_months,
             :start_date, :end_date, :submitted_at, :validated_at, :rejected_at

  attribute :created_by do |object|
    { 
      id: object.created_by_id, 
      first_name: object.created_by&.first_name, 
      last_name: object.created_by&.last_name 
    } if object.created_by_id
  end

  attribute :submitted_by do |object|
    { 
      id: object.submitted_by_id, 
      first_name: object.submitted_by&.first_name, 
      last_name: object.submitted_by&.last_name 
    } if object.submitted_by_id
  end

  attribute :validated_by do |object|
    { 
      id: object.validated_by_id, 
      first_name: object.validator&.first_name, 
      last_name: object.validator&.last_name 
    } if object.validated_by_id
  end

  attribute :rejected_by do |object|
    { 
      id: object.rejected_by_id, 
      first_name: object.rejected_by&.first_name, 
      last_name: object.rejected_by&.last_name 
    } if object.rejected_by_id
  end
  
  attribute :total_paid do |object|
    object.total_repaid
  end

  attribute :remaining_balance do |object|
    object.remaining_to_repay
  end

  attribute :repayment_status do |object|
    # Logique simple de statut pour le frontend
    if object.status == 'closed'
      'completed'
    elsif object.status == 'terminated'
      'completed'
    elsif object.total_repaid > 0
      'active'
    elsif object.status == 'validated'
      'active'
    else
      'not_started'
    end
  end

  attribute :next_due_date do |object|
    object.next_installment&.due_date
  end

  # Relations incluses pour éviter les appels multiples au tunnel
  belongs_to :loan_type
  belongs_to :country
  belongs_to :applicant, record_type: :stakeholder, serializer: StakeholderSerializer
  belongs_to :guarantor, record_type: :stakeholder, serializer: StakeholderSerializer
  
  has_many :documents
end