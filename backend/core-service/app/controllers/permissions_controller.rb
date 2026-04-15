class PermissionsController < ApplicationController
  before_action -> { authorize_roles!(:super_admin) }

  def index
    @pagy, @records = pagy(Permission.all)
    render json: PermissionSerializer.new(@records, meta: pagy_metadata(@pagy)).serializable_hash
  end

  def create
    @permission = Permission.new(permission_params)
    if @permission.save
      render json: PermissionSerializer.new(@permission).serializable_hash, status: :created
    else
      render json: { errors: @permission.errors.full_messages }, status: :unprocessable_entity
    end
  end

  def update
    @permission = Permission.find(params[:id])
    if @permission.update(permission_params)
      render json: PermissionSerializer.new(@permission).serializable_hash
    else
      render json: { errors: @permission.errors.full_messages }, status: :unprocessable_entity
    end
  end

  def destroy
    @permission = Permission.find(params[:id])
    if @permission.destroy
      render json: { message: "Permission supprimée" }, status: :ok
    else
      render json: { errors: @permission.errors.full_messages }, status: :unprocessable_entity
    end
  end

  private

  def permission_params
    params.require(:permission).permit(:user_id, :loan_type_id, :can_read, :can_create, :can_update, :can_delete, :can_validate, :description)
  end
end