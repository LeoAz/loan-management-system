module Admin
  class PermissionsController < ApplicationController
    before_action :authenticate_user!
    load_and_authorize_resource

    def index
      @permissions = Permission.all.order(name: :asc)
      render json: PermissionSerializer.new(@permissions).serializable_hash
    end

    def create
      if @permission.save
        render json: PermissionSerializer.new(@permission).serializable_hash, status: :created
      else
        render json: { errors: @permission.errors.full_messages }, status: :unprocessable_entity
      end
    end

    def destroy
      if @permission.roles.any?
        render json: {
          error: "Cette permission est liée à des rôles existants. Désaffectez-la d'abord."
        }, status: :conflict
      else
        @permission.destroy
        head :no_content
      end
    end

    private

    def permission_params
      params.require(:permission).permit(:name, :description)
    end
  end
end