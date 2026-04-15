module Loans
  class AmortizationGeneratorService
    def initialize(loan_folder)
      @loan_folder = loan_folder
      @amount = loan_folder.amount_requested
      @monthly_rate = loan_folder.applied_monthly_rate || loan_folder.loan_type.monthly_rate
      @duration = loan_folder.applied_duration_months || loan_folder.loan_type.duration_months
      @start_date = loan_folder.start_date || Date.today
    end

    def call
      @loan_folder.transaction do
        @loan_folder.repayment_plans.destroy_all
        
        # Calcul de l'amortissement constant (mensualités dégressives)
        # Chaque mois, le capital remboursé est le même
        constant_principal = (@amount.to_f / @duration).round(2)
        
        remaining_balance = @amount.to_f

        (1..@duration).each do |i|
          # Intérêt calculé sur le capital restant dû
          interest_amount = (remaining_balance * @monthly_rate).round(2)
          
          if i == @duration
            # Dernier mois : on solde le capital restant exact pour éviter les écarts d'arrondi
            principal_amount = remaining_balance.round(2)
            total_installment = (principal_amount + interest_amount).round(2)
            new_remaining_balance = 0.0
          else
            # Mois standard : le principal est fixe
            principal_amount = constant_principal
            total_installment = (principal_amount + interest_amount).round(2)
            new_remaining_balance = (remaining_balance - principal_amount).round(2)
          end

          @loan_folder.repayment_plans.create!(
            installment_number: i,
            due_date: (@start_date + i.months),
            principal_amount: principal_amount,
            interest_amount: interest_amount,
            total_amount: total_installment,
            remaining_principal: [new_remaining_balance, 0.0].max.round(2),
            status: :pending
          )
          
          remaining_balance = new_remaining_balance
        end
      end
    end
  end
end
