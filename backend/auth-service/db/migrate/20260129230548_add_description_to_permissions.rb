class AddDescriptionToPermissions < ActiveRecord::Migration[8.1]
  def change
    add_column :permissions, :description, :text, null: true
  end
end
