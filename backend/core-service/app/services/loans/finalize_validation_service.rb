module Loans
  class FinalizeValidationService
    def initialize(loan_folder, validator, start_date)
      @loan_folder = loan_folder
      @validator = validator
      @start_date = start_date.to_date
    end

    def call
      return { success: false, error: "Le dossier doit être soumis avant d'être validé" } unless @loan_folder.submitted?

      duration = @loan_folder.applied_duration_months || @loan_folder.loan_type.duration_months
      end_date = @start_date + duration.months

      @loan_folder.transaction do
        @loan_folder.update!(
          status: :validated,
          start_date: @start_date,
          end_date: end_date,
          validated_at: Time.current,
          validator: @validator
        )
        
        # Générer le tableau d'amortissement
        Loans::AmortizationGeneratorService.new(@loan_folder).call

        # Événement crucial pour le service de remboursement (Repayment)
        publish_validation_event
      end

      { success: true, record: @loan_folder }
    rescue => e
      { success: false, error: e.message }
    end

    private

    def publish_validation_event
      EventPublisher.publish(
        event_type: 'loan_folder',
        action: 'validated',
        data: { 
          id: @loan_folder.id, 
          folder_number: @loan_folder.folder_number,
          start_date: @loan_folder.start_date,
          end_date: @loan_folder.end_date,
          amount: @loan_folder.amount_requested,
          amount_requested: @loan_folder.amount_requested,
          applicant_id: @loan_folder.applicant_id,
          country_id: @loan_folder.country_id,
          applicant_email: @loan_folder.applicant&.email,
          applicant_name: @loan_folder.applicant&.full_name
        }
      )
    end
  end
end