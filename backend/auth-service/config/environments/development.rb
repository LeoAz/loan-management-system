require "active_support/core_ext/integer/time"

Rails.application.configure do
  # Les paramètres ici sont prioritaires sur config/application.rb.

  # Allow all hosts for development behind Nginx gateway
  config.hosts.clear
  
  # recharge le code automatiquement sans redémarrer le serveur.
  config.enable_reloading = true

  # Ne charge pas tout le code au démarrage (Lazy loading).
  config.eager_load = false

  # Rapports d'erreurs complets.
  config.consider_all_requests_local = true

  # Active le server timing pour les performances.
  config.server_timing = true

  # --- CONFIGURATION DU CACHE (FORCÉE ET CORRIGÉE) ---
  config.action_controller.perform_caching = true
  config.action_controller.enable_fragment_cache_logging = true

  # On force l'URL vers le nom exact du service défini dans ton docker-compose.yml
  # On privilégie le nom 'scolaris-redis' car ton 'ENV' pointait vers 'redis' (inexistant)
  redis_url = "redis://scolaris-redis:6379/1"

  config.cache_store = :redis_cache_store, {
    url: redis_url,
    error_handler: -> (method:, returning:, exception:) {
      Rails.logger.error("RedisCacheStore Error: #{exception} during #{method}")
    }
  }

  # Petit message pour confirmer le chargement au lancement de la console/serveur
  puts "=> [SCOLARIS] Cache initialisé sur #{redis_url}"

  # --- CONFIGURATION DES AUTRES SERVICES ---

  # Headers pour le serveur de fichiers publics
  config.public_file_server.headers = { "cache-control" => "public, max-age=#{2.days.to_i}" }

  # Stockage des fichiers Active Storage (Local pour le dev).
  config.active_storage.service = :local

  # Configuration du Mailer.
  config.action_mailer.raise_delivery_errors = false
  config.action_mailer.perform_caching = false
  config.action_mailer.default_url_options = { host: "localhost", port: 3000 }

  # Logs et dépréciations.
  config.active_support.deprecation = :log

  # Erreur si migrations en attente au chargement de la page.
  config.active_record.migration_error = :page_load

  # Logs détaillés pour les requêtes SQL et les jobs.
  config.active_record.verbose_query_logs = true
  config.active_record.query_log_tags_enabled = true
  config.active_job.verbose_enqueue_logs = true
  config.action_dispatch.verbose_redirect_logs = true

  # Annotations des vues avec les noms de fichiers.
  config.action_view.annotate_rendered_view_with_filenames = true

  # Sécurité des callbacks.
  config.action_controller.raise_on_missing_callback_actions = true

  # Configuration spécifique UUID pour les générateurs.
  config.generators do |g|
    g.orm :active_record, primary_key_type: :uuid
  end
end
