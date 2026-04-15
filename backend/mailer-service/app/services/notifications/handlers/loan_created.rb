module Notifications
  module Handlers
    class LoanCreated < BaseHandler
      def call
        
        user_email = payload['user_email']
        loan_id    = payload['loan_id']
        amount     = payload['amount']

        LoanMailer.with(
          email: user_email,
          loan_id: loan_id,
          amount: amount
        ).creation_confirmation.deliver_now

        Rails.logger.info "[Email envoyé] Confirmation de prêt ##{loan_id} pour #{user_email}"
      end
    end
  end
end