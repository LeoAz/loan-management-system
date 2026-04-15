class CreateStakeholders < ActiveRecord::Migration[8.1]
  def change
    create_table :stakeholders, id: :uuid do |t|
      # Nom et Prénom
      t.string :last_name, null: false
      t.string :first_name, null: false
      t.integer :stakeholder_type, default: 0, null: false # 0: applicant, 1: guarantor
      
      # Coordonnées
      t.string :email, index: true
      t.string :phone
      t.string :address
      t.string :city
      
      # Informations professionnelles et identité
      t.string :profession
      t.string :id_number      # Numéro de la pièce d'identité
      t.string :id_type        # Type de pièce (CNI, Passeport, etc.)
      
      # Références et métadonnées
      t.references :country, type: :uuid, foreign_key: true
      t.jsonb :metadata, default: {} # Pour les "autres informations" flexibles
      
      # Soft delete (Discard)
      t.datetime :discarded_at, index: true
      t.timestamps
    end
  end
end
