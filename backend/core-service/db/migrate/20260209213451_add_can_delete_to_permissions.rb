class AddCanDeleteToPermissions < ActiveRecord::Migration[8.1]
  def change
    add_column :permissions, :can_delete, :boolean, default: false, null: falsec
  end
end
