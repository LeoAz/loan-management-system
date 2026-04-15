# config/routes.rb
Rails.application.routes.draw do
  scope "/api/core" do
    resources :countries, only: [ :index ]
    resources :stakeholders do
      collection do
        get :search
      end
    end
    resources :permissions, only: [ :index, :create, :update, :destroy ]
    resources :users, only: [ :index ]
    resources :roles, only: [ :index ]
    resources :user_countries, only: [ :create, :destroy ]
  end

  scope "/api/loans" do
    resources :loan_types

    resources :loan_folders do
      member do
        get :documents
        get :activities
        post :submit
        post :validate_loan
        post :reject
        post :close
        post :regenerate_plans
      end

      resources :repayment_plans, only: [ :index, :show ]
      resources :repayments, only: [ :index, :show, :create, :update, :destroy ] do
        member do
          post :validate
          post :cancel
        end
      end

      resources :complaints, only: [ :index, :show, :create ]
    end

    resources :complaints, only: [ :index, :show, :create, :update, :destroy ] do
      member do
        post :approve
        post :reject
      end
    end

    resources :documents, only: [ :create, :destroy ] do
      collection do
        get :status
      end
    end
  end

  get "up" => "rails/health#show", as: :rails_health_check

  namespace :api do
    get "loans/health", to: proc { [200, { "Content-Type" => "text/plain" }, ["OK"]] }
  end
end
