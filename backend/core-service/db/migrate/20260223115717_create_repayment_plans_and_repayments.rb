class CreateRepaymentPlansAndRepayments < ActiveRecord::Migration[8.1]
  def change
    create_table :repayment_plans, id: :uuid do |t|
      t.references :loan_folder, null: false, foreign_key: true, type: :uuid
      t.integer :installment_number, null: false
      t.date :due_date, null: false
      t.decimal :principal_amount, precision: 15, scale: 2, null: false
      t.decimal :interest_amount, precision: 15, scale: 2, null: false
      t.decimal :total_amount, precision: 15, scale: 2, null: false
      t.decimal :remaining_principal, precision: 15, scale: 2, null: false
      t.integer :status, default: 0, null: false # 0: pending, 1: paid, 2: partially_paid

      t.timestamps
    end

    create_table :repayments, id: :uuid do |t|
      t.references :loan_folder, null: false, foreign_key: true, type: :uuid
      t.references :repayment_plan, null: true, foreign_key: true, type: :uuid
      t.decimal :amount, precision: 15, scale: 2, null: false
      t.date :payment_date, null: false
      t.string :payment_method
      t.string :reference_number
      t.text :notes

      t.timestamps
    end

    add_index :repayment_plans, [:loan_folder_id, :installment_number], unique: true
  end
end
