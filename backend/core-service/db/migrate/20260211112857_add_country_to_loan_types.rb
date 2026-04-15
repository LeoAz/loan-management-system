class AddCountryToLoanTypes < ActiveRecord::Migration[8.1]
  def change
    add_reference :loan_types, :country, type: :uuid, null: true, foreign_key: true
  end
end
