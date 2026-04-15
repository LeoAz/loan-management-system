class UsersController < ApplicationController
  before_action -> { authorize_roles!(:super_admin, :administrator) }

  def index
    @pagy, @records = pagy(User.kept)
    render json: UserSerializer.new(@records, meta: pagy_metadata(@pagy)).serializable_hash
  end
end
