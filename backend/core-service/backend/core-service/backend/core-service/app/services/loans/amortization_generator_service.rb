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
        
        remaining_principal = @amount
        
        # Formule annuité constante : M = P * [i(1+i)^n] / [(1+i)^n - 1]
        # P = capital, i = taux mensuel, n = nombre de mois
        if @monthly_rate > 0
          monthly_payment = (@amount * @monthly_rate * (1 + @monthly_rate)**@duration) / ((1 + @monthly_rate)**@duration - 1)
        else
          monthly_payment = @amount / @duration
        end

        (1..@duration).each do |i|
          interest_amount = remaining_principal * @monthly_rate
          principal_amount = monthly_payment - interest_amount
          
          # Ajustement pour le dernier mois pour éviter les écarts de virgule flottante
          if i == @duration
            principal_amount = remaining_principal
            monthly_payment = principal_amount + interest_amount
          end

          remaining_principal -= principal_amount

          @loan_folder.repayment_plans.create!(
            installment_number: i,
            due_date: @start_date + i.months,
            principal_amount: principal_amount.round(2),
            interest_amount: interest_amount.round(2),
            total_amount: monthly_payment.round(2),
            remaining_principal: [remaining_principal, 0].max.round(2),
            status: :pending
          )
        end
      end
    end
  end
end
