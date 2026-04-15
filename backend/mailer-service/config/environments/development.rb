require "active_support/core_ext/integer/time"

Rails.application.configure do
  # --- Configuration Standard Rails ---
  config.enable_reloading = true
  config.eager_load = false
  config.consider_all_requests_local = true
  config.server_timing = true

  if Rails.root.join("tmp/caching-dev.txt").exist?
    config.public_file_server.headers = { "cache-control" => "public, max-age=#{2.days.to_i}" }
  else
    config.action_controller.perform_caching = false
  end

  config.cache_store = :memory_store
  config.active_storage.service = :local
  config.active_support.deprecation = :log
  config.active_record.migration_error = :page_load
  config.active_record.verbose_query_logs = true
  config.active_job.verbose_enqueue_logs = true

  # --- Configuration Action Mailer (MODE MAILCATCHER) ---
  
  config.action_mailer.raise_delivery_errors = true
  config.action_mailer.default_url_options = { host: "localhost", port: 3006 }

  # On change la méthode de livraison : SMTP pour parler à Mailcatcher
  config.action_mailer.delivery_method = :smtp
  config.action_mailer.smtp_settings = {
    address: 'mailcatcher', # Doit correspondre au nom du service dans docker-compose
    port: 1025              # Port SMTP standard de Mailcatcher
  }

  config.after_initialize do
    Aws.config.update({
      endpoint: 'http://localstack:4566',
      region: 'us-east-1',
      access_key_id: 'test',
      secret_access_key: 'test',
      force_path_style: true # Très important pour LocalStack
    })
  end

  # --- Note: Ancienne config AWS SES (LocalStack) commentée ---
  # config.action_mailer.delivery_method = :aws_sdk
  # require 'aws-sdk-sesv2' 
  # config.action_mailer.add_delivery_method :aws_sdk, Aws::SESV2::Client,
  #   region: ENV.fetch('AWS_REGION', 'us-east-1'),
  #   access_key_id: ENV.fetch('AWS_ACCESS_KEY_ID', 'test'),
  #   secret_access_key: ENV.fetch('AWS_SECRET_ACCESS_KEY', 'test'),
  #   endpoint: ENV.fetch('AWS_ENDPOINT', 'http://localstack:4566')

  # --- Background Jobs ---
  config.active_job.queue_adapter = :sidekiq

  config.hosts.clear
  config.logger = ActiveSupport::Logger.new(STDOUT)
  config.log_level = :debug

  Rails.application.configure do
    config.action_mailer.delivery_method = :smtp
    config.action_mailer.smtp_settings = {
      address: 'mailcatcher',
      port: 1025
    }
    config.action_mailer.default_url_options = { host: 'localhost', port: 3006 }
  end
  config.to_prepare do
    LoanMailer.__send__(:load, Rails.root.join('app/mailers/loan_mailer.rb')) if File.exist?(Rails.root.join('app/mailers/loan_mailer.rb'))
  end

  config.eager_load_paths << Rails.root.join("app", "mailers")
end