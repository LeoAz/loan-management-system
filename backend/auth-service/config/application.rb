require_relative "boot"

require "rails"
require "devise/jwt"
# Pick the frameworks you want:
require "active_model/railtie"
require "active_job/railtie"
require "active_record/railtie"
require "active_storage/engine"
require "action_controller/railtie"
require "action_mailer/railtie"
require "action_mailbox/engine"
require "action_text/engine"
require "action_view/railtie"
require "action_cable/engine"
# require "rails/test_unit/railtie"

# Require the gems listed in Gemfile, including any gems
# you've limited to :test, :development, or :production.
Bundler.require(*Rails.groups)

module AuthService
  class Application < Rails::Application
    # Initialize configuration defaults for originally generated Rails version.
    config.load_defaults 8.1

    # Please, add to the `ignore` list any other `lib` subdirectories that do
    # not contain `.rb` files, or that should not be reloaded or eager loaded.
    # Common ones are `templates`, `generators`, or `middleware`, for example.
    config.autoload_lib(ignore: %w[assets tasks])
    config.middleware.use Rack::Attack

    # Configuration for the application, engines, and railties goes here.
    #
    # These settings can be overridden in specific environments using the files
    # in config/environments, which are processed later.
    #
    # config.time_zone = "Central Time (US & Canada)"
    # config.eager_load_paths << Rails.root.join("extras")

    # Only loads a smaller set of middleware suitable for API only apps.
    # Middleware like session, flash, cookies can be added back manually.
    # Skip views, helpers and assets when generating a new resource.
    config.api_only = true
    config.generators do |g|
      g.orm :active_record, primary_key_type: :uuid
    end

    config.active_record.yaml_column_permitted_classes = [
      Symbol,
      ActiveSupport::TimeWithZone,
      ActiveSupport::TimeZone,
      Time,
      ActiveSupport::HashWithIndifferentAccess
    ]

    # Configuration des headers de sécurité (L'équivalent de Helmet)
    config.action_dispatch.default_headers = {
      'X-Frame-Options' => 'DENY',              # Empêche l'inclusion dans une iframe (Anti-Clickjacking)
      'X-XSS-Protection' => '0',                # Désactivé car on utilise CSP
      'X-Content-Type-Options' => 'nosniff',    # Empêche le navigateur d'interpréter les fichiers (MIME-sniffing)
      'X-Download-Options' => 'noopen',
      'X-Permitted-Cross-Domain-Policies' => 'none',
      'Referrer-Policy' => 'strict-origin-when-cross-origin',
      'Content-Security-Policy' => "default-src 'none'; frame-ancestors 'none'; base-uri 'none';"
    }
  end
end
