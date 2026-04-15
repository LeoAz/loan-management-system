module Loans
  class RecordRepaymentService
    def initialize(loan_folder, amount, payment_date, payment_method: nil, reference_number: nil, notes: nil, document_metadata: nil)
      @loan_folder = loan_folder
      @amount = amount
      @payment_date = payment_date
      @payment_method = payment_method
      @reference_number = reference_number
      @notes = notes
      @document_metadata = document_metadata
    end

    def call
      @loan_folder.transaction do
        # On essaie d'affecter le remboursement aux échéances non payées dans l'ordre chronologique
        remaining_to_allocate = @amount
        
        pending_plans = @loan_folder.repayment_plans.where(status: [:pending, :partially_paid]).order(:due_date)
        
        last_repayment = nil

        pending_plans.each do |plan|
          break if remaining_to_allocate <= 0
          
          already_paid = plan.repayments.sum(:amount)
          to_be_paid_on_this_plan = plan.total_amount - already_paid
          
          allocate_to_this_plan = [remaining_to_allocate, to_be_paid_on_this_plan].min
          
          last_repayment = @loan_folder.repayments.create!(
            repayment_plan: plan,
            amount: allocate_to_this_plan,
            payment_date: @payment_date,
            payment_method: @payment_method,
            reference_number: @reference_number,
            notes: @notes
          )
          
          remaining_to_allocate -= allocate_to_this_plan
        end
        
        # Si il reste de l'argent (paiement anticipé au-delà de l'échéancier actuel)
        if remaining_to_allocate > 0
          last_repayment = @loan_folder.repayments.create!(
            repayment_plan: nil,
            amount: remaining_to_allocate,
            payment_date: @payment_date,
            payment_method: @payment_method,
            reference_number: @reference_number,
            notes: @notes
          )
        end

        # Si tout est payé, on peut potentiellement clore le dossier
        if @loan_folder.remaining_to_repay <= 0 && @loan_folder.validated?
           # @loan_folder.update!(status: :closed, closed_at: Time.current)
           # Optionnel selon les règles métier
        end

        # Publication de l'événement pour le traitement asynchrone (ex: upload document)
        publish_repayment_event(last_repayment)

        { success: true, record: last_repayment }
      end
    rescue => e
      { success: false, error: e.message }
    end

    private

    def publish_repayment_event(repayment)
      return unless repayment

      # Événement de notification de remboursement
      EventPublisher.publish(
        event_type: 'repayment',
        action: 'created',
        data: {
          id: @loan_folder.id, # On garde l'ID du dossier pour le scoping automatique dans EventPublisher
          repayment_id: repayment.id,
          amount: repayment.amount,
          payment_date: repayment.payment_date,
          document_metadata: @document_metadata
        }
      )

      # Si on a des métadonnées de document (upload via le flux direct), on émet l'événement d'upload
      if @document_metadata.is_a?(Hash) && @document_metadata[:temp_path].present?
        # On s'assure que les clés sont des symboles
        meta = @document_metadata.deep_symbolize_keys
        
        EventPublisher.publish(
          event_type: 'FILE_UPLOAD',
          action: nil,
          data: {
            temp_path: meta[:temp_path],
            country: @loan_folder.country&.code,
            year: Time.current.year.to_s,
            reference_id: @loan_folder.folder_number,
            filename: meta[:filename],
            content_type: meta[:content_type],
            metadata: {
              owner_type: 'Repayment',
              owner_id: repayment.id,
              category: meta[:category] || 'repayment_proof'
            }
          }
        )
      end
    end
  end
end
