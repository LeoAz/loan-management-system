require_relative 'environment'
Rails.application.eager_load!

# Forcer les logs Rails vers STDOUT pour les workers Shoryuken (meilleure observabilité)
Rails.logger = Logger.new($stdout)
Rails.logger.level = Logger::INFO

puts "--- Diagnostic de Boot (File Service) ---"
puts "File Event Worker : #{defined?(::FileEventWorker) ? '✅' : '❌'}"
puts "-----------------------------------------"
