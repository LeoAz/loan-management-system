Rails.application.routes.draw do
  get "up" => "rails/health#show", as: :rails_health_check
  get "/api/events/health", to: proc { [200, { "Content-Type" => "text/plain" }, ["OK"]] }
  post '/publish', to: 'events#create'
end
