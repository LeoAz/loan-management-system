class LoanActivity < ApplicationRecord
  belongs_to :loan_folder
  belongs_to :user, optional: true

  validates :key, presence: true
  validates :description, presence: true

  scope :recent, -> { order(created_at: :desc) }

  def self.log(folder, key, description, user = nil, metadata = {})
    create!(
      loan_folder: folder,
      user: user,
      key: key,
      description: description,
      metadata: metadata
    )
  end
end
