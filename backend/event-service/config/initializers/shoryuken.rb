Rails.application.reloader.to_prepare do
  Dir["#{Rails.root}/app/workers/**/*.rb"].each { |f| require_dependency f }
end
