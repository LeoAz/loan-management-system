module Admin
  class UsersController < ApplicationController
    before_action :authenticate_user!
    load_and_authorize_resource find_by: :id, scope: -> { User.with_discarded }

    # GET /api/admin/users
    def index
      collection = @users
      collection = collection.where("username ILIKE ? OR email ILIKE ?", "%#{params[:query]}%", "%#{params[:query]}%") if params[:query].present?
      collection = collection.order(created_at: :desc)

      @users_paginated = collection.page(params[:page] || 1).per(params[:per_page] || 20)
      render json: UserSerializer.new(@users_paginated, meta: pagination_meta(@users_paginated)).serializable_hash
    end

    # POST /api/admin/users
    def create
      @user.password ||= SecureRandom.hex(12)
      
      User.transaction do
        if @user.save
          assign_countries
          render json: UserSerializer.new(@user).serializable_hash, status: :created
        else
          render json: { errors: @user.errors.full_messages }, status: :unprocessable_entity
        end
      end
    end

    # PATCH /api/admin/users/:id
    def update
      User.transaction do
        @user.assign_attributes(user_params)
        
        if @user.save
          assign_countries if params[:country_codes].present?
          render json: UserSerializer.new(@user).serializable_hash
        else
          render json: { errors: @user.errors.full_messages }, status: :unprocessable_entity
        end
      end
    end

    # DELETE /api/admin/users/:id
    def destroy
      if @user.discard
        render json: { message: "Utilisateur désactivé", discarded_at: @user.discarded_at }
      else
        render json: { errors: @user.errors.full_messages }, status: :unprocessable_entity
      end
    end

    # PATCH /api/admin/users/:id/restore
    def restore
      if @user.undiscard
        render json: UserSerializer.new(@user).serializable_hash
      else
        render json: { errors: @user.errors.full_messages }, status: :unprocessable_entity
      end
    end

    private

    def user_params
      params.require(:user).permit(:username, :email, :first_name, :last_name, :password, :role_id, :job_title)
    end

    def assign_countries
      return unless params[:country_codes].is_a?(Array)
      target_countries = Country.where(code: params[:country_codes].map(&:upcase))
      @user.countries = target_countries
    end
  end
end