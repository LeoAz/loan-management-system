class RolesController < ApplicationController
  before_action -> { authorize_roles!(:super_admin) }

  def index
    roles = User.roles.keys.map { |role| { id: role, name: role.humanize } }
    render json: { data: roles }
  end
end
