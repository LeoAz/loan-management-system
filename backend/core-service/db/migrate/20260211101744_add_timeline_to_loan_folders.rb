class AddTimelineToLoanFolders < ActiveRecord::Migration[8.1]
  def change
    add_column :loan_folders, :creation_date, :datetime
    add_column :loan_folders, :start_date, :date
    add_column :loan_folders, :end_date, :date
    add_column :loan_folders, :validated_at, :datetime
    add_reference :loan_folders, :validated_by, type: :uuid, null: true, foreign_key: { to_table: :users }
  end
end
