class AddUsersToLoanFolders < ActiveRecord::Migration[8.1]
  def change
    add_column :loan_folders, :submitted_by_id, :uuid
    add_column :loan_folders, :rejected_by_id, :uuid
    add_column :loan_folders, :submitted_at, :datetime

    add_index :loan_folders, :submitted_by_id
    add_index :loan_folders, :rejected_by_id

    add_foreign_key :loan_folders, :users, column: :submitted_by_id
    add_foreign_key :loan_folders, :users, column: :rejected_by_id
  end
end
