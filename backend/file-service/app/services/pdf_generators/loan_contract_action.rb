module PdfGenerators
  class LoanContractAction
    def self.format(payload)
      {
        student_fullname: "#{payload['first_name']} #{payload['last_name']}".upcase,
        loan_amount: "#{payload['amount']} XOF",
        current_date: I18n.l(Time.now, format: :long),
        loan_ref: payload['loan_id']
      }
    end
  end
end