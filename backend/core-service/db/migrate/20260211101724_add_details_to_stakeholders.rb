class AddDetailsToStakeholders < ActiveRecord::Migration[8.1]
  def change
    add_column :stakeholders, :birth_date, :date
    add_column :stakeholders, :amplitude_account_number, :string
    add_index :stakeholders, :amplitude_account_number
  end
end
