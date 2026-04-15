class AddDatesToLoanFolders < ActiveRecord::Migration[8.1]
  def change
    add_column :loan_folders, :closed_at, :datetime
  end
end
