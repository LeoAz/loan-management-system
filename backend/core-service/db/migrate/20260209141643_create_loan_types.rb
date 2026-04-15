class CreateLoanTypes < ActiveRecord::Migration[8.1]
  def change
    create_table :loan_types, id: :uuid do |t|
      t.string :name, null: false
      t.text :description
      t.decimal :monthly_rate, precision: 5, scale: 4, default: 0.0125
      t.integer :duration_months, null: false, default: 12
      t.boolean :active, default: true
      t.datetime :discarded_at, index: true

      t.timestamps
    end
  end
end