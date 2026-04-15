class StakeholderSerializer
  include JSONAPI::Serializer
  attributes :first_name, :last_name, :full_name, :email, :phone, 
             :birth_date, :amplitude_account_number, :id_number, :id_type,
             :address, :city, :profession
  
  belongs_to :country
end