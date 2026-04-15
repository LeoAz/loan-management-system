module Authenticatable
  extend ActiveSupport::Concern

  included do
    before_action :authenticate_user!
    rescue_from JWT::DecodeError, with: :unauthorized_error
  end

  private

  ROLE_MAP = {
    'Super admin' => 'super_admin',
    'super_admin' => 'super_admin',
    'Administrator' => 'administrator',
    'administrator' => 'administrator',
    'Supervisor' => 'supervisor',
    'supervisor' => 'supervisor',
    'Internal' => 'internal',
    'internal' => 'internal',
    'Student' => 'student',
    'student' => 'student'
  }.freeze

  def authenticate_user!
    token = request.headers['Authorization']&.split(' ')&.last
    return render json: { error: 'Token manquant' }, status: :unauthorized unless token

    begin
      # Décodage avec la clé secrète du .env
      decoded = JWT.decode(token, ENV['DEVISE_JWT_SECRET_KEY'], true, { algorithm: 'HS256' })
      payload = decoded.first

      # Upsert utilisateur depuis le JWT (garantit le rôle Super admin/Admin)
      @current_user = find_or_sync_user_from_payload(payload)
      @current_country_code = payload['country_code']
    rescue JWT::ExpiredSignature
      render json: { error: 'Session expirée' }, status: :unauthorized
    end
  end

  def find_or_sync_user_from_payload(payload)
    external_id = payload['sub']
    email = payload['email']
    username = payload['username']
    role_name = ROLE_MAP[payload['role']] || 'internal'

    user = User.find_or_initialize_by(external_auth_id: external_id)
    user.email = email if email.present?
    user.first_name ||= ''
    user.last_name  ||= ''
    user.role = role_name

    # En cas de première synchro, éviter l'échec pour validations manquantes
    user.save! if user.changed?

    user
  rescue ActiveRecord::RecordInvalid => e
    render json: { error: 'Profil invalide dans Core Service', details: e.record.errors.full_messages }, status: :unauthorized and return
  rescue ActiveRecord::RecordNotFound
    render json: { error: 'Utilisateur non synchronisé dans Core Service' }, status: :unauthorized and return
  end

  def current_user
    @current_user
  end

  def authorize_action!(action, loan_type)
    unless current_user.can_perform?(action, loan_type)
      render json: { error: "Action #{action} non autorisée pour ce type de prêt" }, status: :forbidden
    end
  end
  def unauthorized_error(e)
    render json: { error: "Non autorisé: #{e.message}" }, status: :unauthorized
  end
end