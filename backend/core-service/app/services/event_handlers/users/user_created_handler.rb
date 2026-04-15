# backend/core-service/app/services/event_handlers/users/user_created_handler.rb
module EventHandlers
  module Users
    class UserCreatedHandler < BaseHandler
      def process_event
        user = User.find_or_initialize_by(external_auth_id: @data[:auth_id])
        normalized_role = @data[:role].to_s.downcase.strip.gsub(' ', '_')
        # On essaie de mapper les noms Title Case venant d'Auth vers les snake_case de l'enum
        role_mapping = {
          'super_admin' => 'super_admin',
          'administrator' => 'administrator',
          'supervisor' => 'supervisor',
          'internal' => 'internal',
          'student' => 'student'
        }
        
        # Si c'est déjà du snake_case ou si c'est dans notre mapping, on l'utilise
        mapped_role = role_mapping[normalized_role] || normalized_role
        
        # Si le rôle provenant d'auth n'existe pas dans l'enum local, on applique un rôle par défaut sûr
        role_name = User.roles.key?(mapped_role) ? mapped_role : 'internal'

        user.assign_attributes(
          username:   @data[:username],
          email:      @data[:email],
          first_name: @data[:first_name],
          last_name:  @data[:last_name],
          role:       role_name,
          active:     @data[:active]
        )

        User.transaction do
          user.save!

          desired_payload = if @data[:countries].present?
            Array(@data[:countries])
          elsif @data[:country_codes].present?
            Array(@data[:country_codes]).map { |c| { code: c } }
          else
            []
          end

          sync_user_countries(user, desired_payload)
        end

        Rails.logger.info "👤 [Core] Utilisateur #{user.email} synchronisé (Pays: #{user.countries.pluck(:code).join(', ')})"
      end

      private

      # Synchronise la table de liaison user_countries de façon idempotente et résistante à la concurrence
      def sync_user_countries(user, countries_payload)
        # Upsert défensif des pays mentionnés
        desired_countries = countries_payload.map do |country_data|
          code = country_data[:code].to_s.upcase
          name = country_data[:name].presence || code
          Country.unscoped.find_or_create_by(code: code) { |c| c.name = name }
        end

        desired_ids = desired_countries.map(&:id).compact.uniq
        existing_ids = user.country_ids

        to_add = desired_ids - existing_ids
        to_remove = existing_ids - desired_ids

        # Ajout idempotent
        to_add.each do |cid|
          user.user_countries.where(country_id: cid).first_or_create!
        end

        # Suppression des liens obsolètes
        if to_remove.any?
          user.user_countries.where(country_id: to_remove).delete_all
        end

        # Recharge l'association
        user.reload
      end
    end
  end
end