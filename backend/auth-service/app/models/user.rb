class User < ApplicationRecord
  include Discard::Model
  
  # --- DEVISE & PLUGINS ---
  devise :database_authenticatable, :registerable,
         :recoverable, :rememberable, :validatable,
         :trackable, :lockable,
         :jwt_authenticatable, jwt_revocation_strategy: JwtDenylist,
         authentication_keys: [:login]

  audited except: [:password, :password_confirmation]

  # --- ASSOCIATIONS ---
  belongs_to :role
  has_many :user_countries, dependent: :destroy
  has_many :countries, through: :user_countries

  # --- VALIDATIONS ---
  validates :username, presence: true, uniqueness: { case_sensitive: false }
  validates :first_name, :last_name, :role, presence: true

  # --- CALLBACKS DE SYNCHRONISATION ---
  after_commit :sync_created, on: :create
  after_commit :sync_updated, on: :update
  after_commit :sync_destroyed, on: :destroy
  after_discard :sync_updated

  # --- SCOPES & AUTH ---
  attr_accessor :login, :selected_country_code
  default_scope -> { kept }
  scope :by_country, ->(code) { joins(:countries).where(countries: { code: code.upcase }) }
  scope :by_role, ->(name) { joins(:role).where(roles: { name: name }) }

  # --- LOGIQUE MÉTIER ---
  def full_name
    "#{first_name} #{last_name}".strip
  end

  def jwt_payload
    final_country = selected_country_code || countries.first&.code || 'global'
    
    {
      'sub' => id,
      'country_code' => final_country.upcase,
      'role' => role&.name,
      'permissions' => user_permissions,
      'username' => username,
      'email' => email
    }
  end

  # --- LOGIQUE DE SYNCHRONISATION (EVENT-DRIVEN) ---
  private

  # Un seul payload unifié pour tous les services
  def sync_payload
    {
      auth_id: self.id,
      username: self.username,
      email: self.email,
      first_name: self.first_name,
      last_name: self.last_name,
      role: role&.name,
      countries: self.countries.reload.map { |c| { code: c.code.upcase, name: c.name } },
      country_codes: self.countries.reload.pluck(:code).map { |c| c.to_s.upcase },
      active: !discarded?
    }
  end

  def user_permissions
    role&.permissions&.pluck(:name) || []
  end

  # Helpers pour l'envoi SQS
  def sync_created
    EventPublisherService.publish('user', 'created', sync_payload)
  end

  def sync_updated
    EventPublisherService.publish('user', 'updated', sync_payload)
  end

  def sync_destroyed
    EventPublisherService.publish('user', 'deleted', { auth_id: self.id })
  end

  # Méthode d'authentification Devise (Username ou Email)
  def self.find_for_database_authentication(warden_conditions)
    conditions = warden_conditions.dup
    login = conditions.delete(:login)
    country_code = conditions.delete(:country_code)

    user = where(["lower(username) = :value OR lower(email) = :value", { value: login.downcase }]).first
    
    if user && country_code.present?
      role_name = user.role&.name.to_s
      # Les super_admin et administrator peuvent se connecter avec n'importe quel pays
      if %w[super_admin administrator].include?(role_name)
        user.selected_country_code = country_code
      else
        # Les autres rôles doivent être liés au pays saisi
        unless user.countries.pluck(:code).map(&:downcase).include?(country_code.downcase)
          return nil
        end
        user.selected_country_code = country_code
      end
    end

    user
  end
end