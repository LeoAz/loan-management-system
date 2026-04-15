# app/models/complaint.rb
class Complaint < ApplicationRecord
  include Discard::Model

  belongs_to :loan_folder
  belongs_to :created_by, class_name: "User"
  belongs_to :processed_by, class_name: "User", optional: true

  has_many :documents, as: :documentable, dependent: :destroy

  enum :status, {
    pending: 0,
    approved: 1,
    rejected: 2
  }, default: :pending

  validates :complaint_date, presence: true
  validates :reason, presence: true

  before_create :validate_loan_folder_status
  after_create_commit :publish_submission_event

  private

  def validate_loan_folder_status
    unless loan_folder.validated?
      errors.add(:loan_folder, "Seuls les dossiers validés peuvent faire l'objet d'une demande de résiliation")
      throw(:abort)
    end
  end

  def publish_submission_event
    EventPublisher.publish(
      event_type: "complaint",
      action: "submitted",
      data: {
        id: id,
        loan_folder_id: loan_folder_id,
        folder_number: loan_folder.folder_number,
        complaint_date: complaint_date,
        reason: reason,
        country_id: loan_folder.country_id,
        country_name: loan_folder.country&.name,
        amount_requested: loan_folder.amount_requested,
        applicant_name: "#{loan_folder.applicant&.first_name} #{loan_folder.applicant&.last_name}",
        applicant_email: loan_folder.applicant&.email,
        documents_count: documents.count
      }
    )
  end
end
