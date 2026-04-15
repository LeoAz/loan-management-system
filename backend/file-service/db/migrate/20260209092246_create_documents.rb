class CreateDocuments < ActiveRecord::Migration[8.1]
  def change
    enable_extension 'pgcrypto' unless extension_enabled?('pgcrypto')

    create_table :documents, id: :uuid do |t|
      t.string :country,      null: false
      t.string :year,         null: false
      t.string :reference_id, null: false, index: true
      t.string :filename,     null: false
      t.string :content_type
      t.string :s3_key,       null: false
      t.string :status,       null: false, default: 'pending'
      
      t.jsonb :metadata,      null: false, default: {}

      t.timestamps
    end

    add_index :documents, :country
    add_index :documents, :year
    add_index :documents, [:country, :reference_id]
  end
end