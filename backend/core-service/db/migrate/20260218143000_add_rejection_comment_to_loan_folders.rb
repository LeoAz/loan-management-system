class AddRejectionCommentToLoanFolders < ActiveRecord::Migration[7.1]
  def change
    add_column :loan_folders, :rejection_comment, :text
    add_column :loan_folders, :rejected_at, :datetime
  end
end