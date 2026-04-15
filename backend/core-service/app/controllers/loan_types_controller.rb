class LoanTypesController < ApplicationController
  def index
    types = if current_user.super_admin? || current_user.administrator?
              LoanType.all
            else
              current_user.allowed_loan_types
            end

    # Si un pays est sélectionné, on filtre
    types = types.where(country: Current.country) if Current.country

    render json: LoanTypeSerializer.new(types).serializable_hash
  end
end