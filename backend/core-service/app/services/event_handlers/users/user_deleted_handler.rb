module EventHandlers
  module Users
    class UserDeletedHandler < BaseHandler
      def process_event
        user = User.find_by(external_auth_id: @data[:auth_id])

        if user
          user.update_column(:active, false)
          Rails.logger.info "👤 [Core] Utilisateur #{user.email} désactivé via Delete."
        else
          Rails.logger.warn "⚠️ [Core] Utilisateur #{@data[:auth_id]} non trouvé pour désactivation."
        end
      end
    end
  end
end