Rails.application.routes.draw do

  get "up" => "rails/health#show", as: :rails_health_check
  get "/api/notifications/health", to: proc { [200, { "Content-Type" => "text/plain" }, ["OK"]] }

  post 'send_notification', to: 'direct_notifications#create'
  post '/sns/notifications', to: 'sns_notifications#create'
end
