class AddStatusToRepayments < ActiveRecord::Migration[7.1]
  def change
    add_column :repayments, :status, :integer, default: 0, null: false
    add_index :repayments, :status
  end
end
