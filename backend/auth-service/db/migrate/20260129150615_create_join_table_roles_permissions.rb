class CreateJoinTableRolesPermissions < ActiveRecord::Migration[8.1]
  def change
    create_table :permissions_roles, id: false do |t|
      t.references :role, type: :uuid, null: false, foreign_key: true
      t.references :permission, type: :uuid, null: false, foreign_key: true

      t.timestamps
    end

    add_index :permissions_roles, [ :role_id, :permission_id ], unique: true, name: 'idx_role_permission_unique'
  end
end
