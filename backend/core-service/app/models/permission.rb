class Permission < ApplicationRecord
  belongs_to :user
  belongs_to :loan_type

  validates :description, length: { maximum: 500 }, allow_blank: true
end
