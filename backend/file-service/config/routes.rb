Rails.application.routes.draw do
  # Define your application routes per the DSL in https://guides.rubyonrails.org/routing.html

  # Reveal health status on /up that returns 200 if the app boots with no exceptions, otherwise 500.
  # Can be used by load balancers and uptime monitors to verify that the app is live.
  get "up" => "rails/health#show", as: :rails_health_check
  get "/api/files/health", to: proc { [200, { "Content-Type" => "text/plain" }, ["OK"]] }

  # Defines the root path route ("/")
  # root "posts#index"
  scope '/api' do
    resources :documents, only: [:index, :show, :destroy] do
      collection do
        post :upload_url
        post :upload
      end
    end
  end
end
