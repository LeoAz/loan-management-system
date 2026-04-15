class CreateLoanActivities < ActiveRecord::Migration[8.1]
  def change
    create_table :loan_activities, id: :uuid do |t|
      t.references :loan_folder, null: false, foreign_key: true, type: :uuid
      t.references :user, null: false, foreign_key: true, type: :uuid
      t.string :key
      t.text :description
      t.json :metadata

      t.timestamps
    end
  end
end
