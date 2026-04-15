module Loans
  class OverdueReminderService
    def self.call
      new.call
    end

    def call
      # On cherche les échéances impayées qui ont exactement 5 jours de retard
      # On pourrait aussi chercher "au moins 5 jours" mais pour éviter les relances multiples
      # on peut se limiter à 5 jours pile, ou marquer comme "relancé".
      # L'énoncé dit "vérifier si la date d'un echange est passé de 5 jours".
      
      overdue_installments = RepaymentPlan.where(status: [:pending, :partially_paid])
                                          .where(due_date: 5.days.ago.to_date)

      Rails.logger.info "[OverdueReminderService] Found #{overdue_installments.count} overdue installments for #{5.days.ago.to_date}"

      overdue_installments.find_each do |installment|
        publish_reminder_event(installment)
      end
    end

    private

    def publish_reminder_event(installment)
      loan = installment.loan_folder
      applicant = loan.applicant
      guarantor = loan.guarantor

      data = {
        installment_id: installment.id,
        installment_number: installment.installment_number,
        due_date: installment.due_date,
        amount_due: installment.total_amount,
        folder_number: loan.folder_number,
        applicant_name: applicant&.full_name,
        applicant_email: applicant&.email,
        guarantor_name: guarantor&.full_name,
        guarantor_email: guarantor&.email,
        country_id: loan.country_id
      }

      # On utilise l'EventPublisher existant
      EventPublisher.publish(
        event_type: "payment",
        action: "overdue",
        data: data
      )
      
      Rails.logger.info "[OverdueReminderService] Published reminder for installment #{installment.id} (Loan #{loan.folder_number})"
    end
  end
end
