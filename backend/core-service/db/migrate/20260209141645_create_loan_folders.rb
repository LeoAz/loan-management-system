class CreateLoanFolders < ActiveRecord::Migration[8.1]
  def change
    create_table :loan_folders, id: :uuid do |t|
      t.string :folder_number, null: false, index: { unique: true }
      t.integer :status, default: 0, null: false
      t.decimal :amount_requested, precision: 15, scale: 2

      t.decimal :applied_monthly_rate, precision: 5, scale: 4
      t.integer :applied_duration_months

      t.references :country, type: :uuid, foreign_key: true
      t.references :loan_type, type: :uuid, foreign_key: true
      t.references :applicant, type: :uuid, foreign_key: { to_table: :stakeholders }
      t.references :guarantor, type: :uuid, foreign_key: { to_table: :stakeholders }
      t.references :created_by, type: :uuid, foreign_key: { to_table: :users }

      t.datetime :discarded_at, index: true
      t.timestamps
    end
  end
end