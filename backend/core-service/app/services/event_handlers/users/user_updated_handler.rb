# app/services/event_handlers/users/user_updated_handler.rb
module EventHandlers
  module Users
    class UserUpdatedHandler < BaseHandler
      def process_event
        user = User.find_by(external_auth_id: @data[:auth_id])

        unless user
          # On essaie de re-chercher au cas où il aurait été créé entre temps (concurrence)
          user = User.find_by(external_auth_id: @data[:auth_id])
          
          unless user
            Rails.logger.warn "⚠️ [Core] Tentative de mise à jour : Utilisateur #{@data[:auth_id]} non trouvé. Création forcée."
            user = User.new(external_auth_id: @data[:auth_id])
          end
        end

        normalized_role = @data[:role].to_s.downcase.strip.gsub(' ', '_')
        role_mapping = {
          'super_admin' => 'super_admin',
          'administrator' => 'administrator',
          'supervisor' => 'supervisor',
          'internal' => 'internal',
          'student' => 'student'
        }
        mapped_role = role_mapping[normalized_role] || normalized_role
        role_to_apply = User.roles.key?(mapped_role) ? mapped_role : 'internal'

        # Utiliser update_columns ou save(validate: false) car la source de vérité est déjà validée
        user.assign_attributes(
          username:   @data[:username],
          email:      @data[:email],
          first_name: @data[:first_name],
          last_name:  @data[:last_name],
          role:       role_to_apply
        )

        User.transaction do
          user.save!(validate: false)
          user.update_column(:active, [true, "true", 1, "1"].include?(@data[:active]))
          
          desired_payload = if @data[:countries].present?
            Array(@data[:countries])
          elsif @data[:country_codes].present?
            Array(@data[:country_codes]).map { |c| { code: c } }
          else
            []
          end

          sync_user_countries(user, desired_payload)
        end

        Rails.logger.info "👤 [Core] Utilisateur #{user.email} mis à jour avec succès."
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