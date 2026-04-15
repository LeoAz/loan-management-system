# db/migrate/20260305000000_create_complaints.rb
class CreateComplaints < ActiveRecord::Migration[8.1]
  def change
    create_table :complaints, id: :uuid do |t|
      t.references :loan_folder, type: :uuid, null: false, foreign_key: true
      t.references :created_by, type: :uuid, null: false, foreign_key: { to_table: :users }
      t.date :complaint_date, null: false
      t.text :reason, null: false
      t.integer :status, default: 0, null: false
      t.text :admin_comment
      t.references :processed_by, type: :uuid, foreign_key: { to_table: :users }
      t.datetime :processed_at
      t.datetime :discarded_at

      t.timestamps
    end

    add_index :complaints, :status
    add_index :complaints, :complaint_date
    add_index :complaints, :discarded_at
  end
end
