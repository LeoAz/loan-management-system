# config/routes.rb
Rails.application.routes.draw do

  scope :api, defaults: { format: :json } do
    
    # --- AUTHENTICATION (Devise JWT) ---
    devise_for :users,
               path: 'auth',
               path_names: {
                 sign_in: 'login',
                 sign_out: 'logout',
                 registration: 'signup'
               },
               controllers: {
                 sessions: 'users/sessions',
                 registrations: 'users/registrations'
               }

    # --- CUSTOM AUTH ROUTES ---
    scope '/auth' do
      get 'me', to: 'users/members#show'
      post 'refresh', to: 'users/sessions#refresh'
      get 'available_countries', to: 'countries#index'
    end

    # --- ADMINISTRATION ---
    namespace :admin do
      resources :users do
        member do
          patch :restore
        end
      end

      resources :roles do
        member do
          post :assign_permission
          delete :remove_permission
        end
      end

      resources :permissions, only: [:index, :create, :destroy]
      
      # Gestion complète des pays par les admins
      resources :countries
    end
  end

  # Health check
  get "up" => "rails/health#show", as: :rails_health_check

  namespace :api do
    get "auth/health", to: proc { [200, { "Content-Type" => "text/plain" }, ["OK"]] }
  end
end