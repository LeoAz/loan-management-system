# app/controllers/admin/roles_controller.rb
module Admin
  class RolesController < ApplicationController
    before_action :authenticate_user!
    load_and_authorize_resource

    # GET /api/admin/roles
    def index
      @roles = Role.all
      render json: RoleSerializer.new(@roles).serializable_hash
    end

    # GET /api/admin/roles/:id
    def show
      render json: RoleSerializer.new(@role).serializable_hash
    end

    # POST /api/admin/roles
    def create
      @role = Role.new(role_params)
      if @role.save
        render json: RoleSerializer.new(@role).serializable_hash, status: :created
      else
        render json: { errors: @role.errors.full_messages }, status: :unprocessable_entity
      end
    end

    # PATCH/PUT /api/admin/roles/:id
    def update
      if @role.update(role_params)
        render json: RoleSerializer.new(@role).serializable_hash
      else
        render json: { errors: @role.errors.full_messages }, status: :unprocessable_entity
      end
    end

    # POST /api/admin/roles/:id/assign_permission
    def assign_permission
      permission = Permission.find(params[:permission_id])
      if @role.permissions.include?(permission)
        render json: { message: "Cette permission est déjà assignée" }, status: :ok
      elsif @role.permissions << permission
        render json: { message: "Permission '#{permission.name}' ajoutée au rôle '#{@role.name}'" }
      else
        render json: { error: "Échec de l'assignation" }, status: :unprocessable_entity
      end
    end

    # DELETE /api/admin/roles/:id
    def destroy
      if @role.destroy
        render json: { message: "Rôle supprimé avec succès" }, status: :ok
      else
        render json: { error: "Échec de la suppression" }, status: :unprocessable_entity
      end
    end

    private

    def role_params
      params.require(:role).permit(:name, permission_ids: [])
    end
  end
end