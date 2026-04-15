require_relative 'environment'
Rails.application.eager_load!

# Force le chargement explicite des workers au cas où l'eager load ne suffit pas
Dir[Rails.root.join('app', 'workers', '**', '*.rb')].each { |f| require f }

puts "--- Diagnostic de Boot ---"
puts "InternalEventsWorker : #{defined?(::InternalEventsWorker) ? '✅' : '❌'}"
puts "EventsWorker         : #{defined?(::EventsWorker) ? '✅' : '❌'}"
puts "--------------------------"
