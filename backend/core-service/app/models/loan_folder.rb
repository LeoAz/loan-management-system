class LoanFolder < ApplicationRecord
  include CountryScoped
  include Discard::Model

  belongs_to :country
  belongs_to :loan_type
  belongs_to :applicant, class_name: "Stakeholder"
  belongs_to :guarantor, class_name: "Stakeholder", optional: true
  belongs_to :created_by, class_name: "User"
  belongs_to :submitted_by, class_name: "User", optional: true
  belongs_to :rejected_by, class_name: "User", optional: true
  belongs_to :validator, class_name: "User", foreign_key: :validated_by_id, optional: true

  has_many :documents, as: :documentable
  has_many :repayment_plans, dependent: :destroy
  has_many :repayments, dependent: :destroy
  has_many :activities, class_name: "LoanActivity", dependent: :destroy
  has_many :complaints, dependent: :destroy

  enum :status, {
    creation: 0,
    submitted: 1,
    validated: 2,
    rejected: 3,
    closed: 4,
    terminated: 6,
    incomplete: 7
  }, default: :creation

  validates :amount_requested, presence: true, numericality: { greater_than: 0 }
  validates :folder_number, uniqueness: true

  before_create :snapshot_loan_conditions
  before_create :generate_complex_folder_number
  # after_create :log_creation
  after_create_commit :publish_creation_event
  after_create_commit :publish_submission_event_if_submitted

  def ready_for_submission?
    check_overlap_same_type
    check_any_overlap_submitted
    check_uploaded_files

    errors.empty?
  end

  private

  def check_uploaded_files
    # On vérifie si des documents sont associés au dossier
    # Ou à l'applicant/garant
    total_docs = documents.kept.count + applicant.documents.kept.count
    total_docs += guarantor.documents.kept.count if guarantor

    if total_docs == 0
      errors.add(:base, "Veuillez uploader au moins un document avant de soumettre le dossier")
    end
  end

  def snapshot_loan_conditions
    return unless loan_type

    self.applied_monthly_rate = loan_type.monthly_rate
    self.applied_duration_months = loan_type.duration_months
    self.creation_date = Time.current
  end

  def generate_complex_folder_number
    return if folder_number.present? || country.nil? || applicant.nil?

    year = Time.current.year
    c_code = country.code.upcase
    applicant_name = "#{applicant.first_name}_#{applicant.last_name}".gsub(/\s+/, "_").upcase

    sequence_number = fetch_next_sequence_number(year, c_code)
    formatted_sequence = sequence_number.to_s.rjust(4, "0")

    self.folder_number = "#{c_code}-SCF-#{year}#{formatted_sequence}-#{applicant_name}"
  end

  def fetch_next_sequence_number(year, c_code)
    prefix = "#{c_code}-SCF-#{year}"
    last_folder = LoanFolder.where("folder_number LIKE ?", "#{prefix}%")
                            .order(folder_number: :desc)
                            .first

    if last_folder
      match = last_folder.folder_number.match(/#{year}(\d{4})/)
      last_sequence = match ? match[1].to_i : 0
      last_sequence + 1
    else
      1
    end
  end

  def check_overlap_same_type
    overlapping = LoanFolder.where(applicant_id: applicant_id, loan_type_id: loan_type_id)
                            .where.not(id: id)
                            .where(status: [ :submitted, :validated ])
                            .where("start_date <= ? AND end_date >= ?", end_date || Time.current, start_date || Time.current)
    errors.add(:base, "Un prêt de même type est déjà actif sur cette période") if overlapping.exists?
  end

  def check_any_overlap_submitted
    any_overlap = LoanFolder.where(applicant_id: applicant_id)
                            .where.not(id: id)
                            .where(status: :submitted)
    errors.add(:base, "Un autre dossier est déjà en attente pour cet applicant") if any_overlap.exists?
  end

  def log_creation
    LoanActivity.log(self, "folder.created", "Création initiale du dossier", created_by)
  end

  def publish_creation_event
    EventPublisher.publish(
      event_type: "loan_folder",
      action: "created",
      data: { 
        id: id, 
        folder_number: folder_number, 
        country_id: country_id,
        applicant_email: applicant&.email,
        applicant_name: applicant&.full_name,
        amount_requested: amount_requested
      }
    )
  end

  def publish_submission_event_if_submitted
    if submitted?
      EventPublisher.publish(
        event_type: "loan_folder",
        action: "submitted",
        data: { 
          id: id, 
          folder_number: folder_number, 
          country_id: country_id,
          applicant_email: applicant&.email,
          applicant_name: applicant&.full_name,
          amount_requested: amount_requested
        }
      )
    end
  end

  public

  # Méthodes pour l'état du dossier
  def amount_borrowed
    amount_requested
  end

  def repayments_count
    repayments.count
  end

  def total_repaid
    repayments.sum(:amount)
  end

  def remaining_to_repay
    total_to_pay = repayment_plans.sum(:total_amount)
    [ total_to_pay - total_repaid, 0 ].max
  end

  def next_installment
    repayment_plans.where(status: [ :pending, :partially_paid ]).order(:due_date).first
  end
end
