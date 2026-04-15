class CreatePermissions < ActiveRecord::Migration[8.1]
  def change
    create_table :permissions, id: :uuid do |t|
      t.references :user, null: false, type: :uuid, foreign_key: true
      t.references :loan_type, null: false, type: :uuid, foreign_key: true
      
      t.boolean :can_read, default: false, null: false
      t.boolean :can_create, default: false, null: false
      t.boolean :can_update, default: false, null: false
      t.boolean :can_validate, default: false, null: false

      t.timestamps
    end
    add_index :permissions, [:user_id, :loan_type_id], unique: true
  end
end