class User < ApplicationRecord
  include Discard::Model

  # --- Relations ---
  has_many :user_countries, dependent: :destroy
  has_many :countries, through: :user_countries
  has_many :loan_folders, foreign_key: :created_by_id
  has_many :permissions, dependent: :destroy
  
  # Accès direct aux types de prêts autorisés via les permissions
  has_many :allowed_loan_types, through: :permissions, source: :loan_type

  # --- Rôles ---
  enum :role, {
    super_admin: "super_admin",
    administrator: "administrator",
    supervisor: "supervisor",
    internal: "internal",
    student: "student"
  }, validate: true

  # --- Validations ---
  validates :email, presence: true, uniqueness: true, format: { with: URI::MailTo::EMAIL_REGEXP }
  validates :external_auth_id, presence: true, uniqueness: true
  validates :role, presence: true

  # --- Scopes ---
  scope :staff, -> { where(role: [:internal, :supervisor, :administrator, :super_admin]) }

  # --- Logique de Permissions (Data Scoping) ---
  
  def accessible_loan_folders(bypass_country: false)
    base_scope = if Current.country && !bypass_country
                   LoanFolder.unscoped.kept.where(country_id: Current.country.id)
                 elsif super_admin?
                   LoanFolder.unscoped.kept
                 else
                   # Fallback sur les pays autorisés si aucun pays courant n'est sélectionné
                   LoanFolder.unscoped.kept.where(country_id: self.country_ids)
                 end

    case role
    when 'student'
      base_scope.where(applicant_id: self.id)
    when 'internal', 'supervisor'
      allowed_ids = permissions.where(can_read: true).pluck(:loan_type_id)
      base_scope.where(loan_type_id: allowed_ids)
    when 'administrator', 'super_admin'
      # Les admins et super_admins voient tout dans leur scope géographique défini ci-dessus
      base_scope
    else
      LoanFolder.none
    end
  end

  # Scope permissif (uniquement par pays) pour accéder aux journaux/activités
  def log_accessible_loan_folders(bypass_country: false)
    if Current.country && !bypass_country
      return LoanFolder.unscoped.kept.where(country_id: Current.country.id)
    end

    return LoanFolder.unscoped.kept if super_admin?

    LoanFolder.unscoped.kept.where(country_id: self.country_ids)
  end

  # --- Helpers de Permissions ---

  def can_perform?(action, loan_type)
    return true if super_admin? || administrator?
    
    permission = permissions.find_by(loan_type: loan_type)
    return false unless permission

    case action.to_sym
    when :create   then permission.can_create
    when :read     then permission.can_read
    when :update   then permission.can_update
    when :validate then permission.can_validate
    else false
    end
  end

  def full_name
    "#{first_name} #{last_name}".strip
  end

end