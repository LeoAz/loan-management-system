class CreateDocuments < ActiveRecord::Migration[8.1]
  def change
    create_table :documents, id: :uuid do |t|
      t.string :file_service_identifier, null: false
      t.string :category, null: false
      t.string :filename
      
      t.references :documentable, polymorphic: true, type: :uuid, null: false, index: true
      
      t.datetime :discarded_at, index: true
      t.timestamps
    end
  end
end