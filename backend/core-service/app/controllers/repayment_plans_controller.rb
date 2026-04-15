class RepaymentPlansController < ApplicationController
  before_action :set_loan_folder
  before_action :set_repayment_plan, only: [:show]

  # GET /api/loans/loan_folders/:loan_folder_id/repayment_plans
  def index
    plans = @loan_folder.repayment_plans.order(:installment_number)
    render json: RepaymentPlanSerializer.new(plans).serializable_hash
  end

  # GET /api/loans/loan_folders/:loan_folder_id/repayment_plans/:id
  def show
    render json: RepaymentPlanSerializer.new(@repayment_plan).serializable_hash
  end

  private

  def set_loan_folder
    # utilise le même mécanisme de sécurité que LoanFoldersController
    @loan_folder = LoanFolder.unscoped { current_user.accessible_loan_folders(bypass_country: true).find(params[:loan_folder_id]) }
  end

  def set_repayment_plan
    @repayment_plan = @loan_folder.repayment_plans.find(params[:id])
  end
end
