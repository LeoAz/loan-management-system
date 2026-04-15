class RepaymentsController < ApplicationController
  before_action :set_loan_folder
  before_action :set_repayment, only: [:show, :update, :destroy, :validate, :cancel]

  # GET /api/loans/loan_folders/:loan_folder_id/repayments
  def index
    repayments = @loan_folder.repayments.includes(:repayment_plan, :documents).order(payment_date: :asc, created_at: :asc)
    render json: RepaymentSerializer.new(repayments, { include: [:repayment_plan, :documents] }).serializable_hash
  end

  # GET /api/loans/loan_folders/:loan_folder_id/repayments/:id
  def show
    render json: RepaymentSerializer.new(@repayment, { include: [:repayment_plan, :documents] }).serializable_hash
  end

  # POST /api/loans/loan_folders/:loan_folder_id/repayments
  # Body: { amount, payment_date, payment_method?, reference_number?, notes? }
  def create
    authorize_action!(:update, @loan_folder.loan_type)

    amount = BigDecimal(params.require(:amount).to_s)
    payment_date = Date.parse(params.require(:payment_date))
    payment_method = params[:payment_method]
    reference_number = params[:reference_number]
    notes = params[:notes]
    document_metadata = params[:document_metadata] # { filename, content_type, category, file_service_identifier? }
    
    # Support de l'upload direct multipart (si présent)
    if params[:file].present?
      file = params[:file]
      shared_dir = Rails.root.join('tmp', 'uploads')
      FileUtils.mkdir_p(shared_dir)
      
      safe_name = file.original_filename.to_s.gsub(/[^a-zA-Z0-9_.-]/, '_')
      temp_path = "#{SecureRandom.uuid}_#{safe_name}"
      dest_path = shared_dir.join(temp_path)
      
      FileUtils.cp(file.path, dest_path)
      File.chmod(0644, dest_path)
      
      document_metadata ||= {}
      document_metadata = document_metadata.merge({
        temp_path: temp_path,
        filename: file.original_filename,
        content_type: file.content_type,
        category: params[:category] || 'repayment_proof'
      })
    end

    result = Loans::RecordRepaymentService.new(
      @loan_folder,
      amount,
      payment_date,
      payment_method: payment_method,
      reference_number: reference_number,
      notes: notes,
      document_metadata: document_metadata
    ).call

    if result[:success]
      repayment = result[:record]

      LoanActivity.log(@loan_folder, 'repayment.created', "Remboursement enregistré: #{repayment.amount}", current_user)

      render json: RepaymentSerializer.new(repayment).serializable_hash, status: :created
    else
      render json: { error: result[:error] }, status: :unprocessable_entity
    end
  rescue ActionController::ParameterMissing => e
    render json: { error: e.message }, status: :bad_request
  end

  # PATCH/PUT /api/loans/loan_folders/:loan_folder_id/repayments/:id
  # Autorise seulement la mise à jour des métadonnées (pas du montant ni de l'affectation)
  def update
    authorize_action!(:update, @loan_folder.loan_type)

    permitted = params.permit(:payment_method, :reference_number, :notes)
    if @repayment.update(permitted)
      LoanActivity.log(@loan_folder, 'repayment.updated', "Remboursement mis à jour: ##{@repayment.id}", current_user)
      render json: RepaymentSerializer.new(@repayment).serializable_hash
    else
      render json: { errors: @repayment.errors.full_messages }, status: :unprocessable_entity
    end
  end

  # POST /api/loans/loan_folders/:loan_folder_id/repayments/:id/validate
  def validate
    unless current_user.super_admin? || current_user.staff?
      return render json: { error: "Action réservée aux administrateurs" }, status: :forbidden
    end

    authorize_action!(:update, @loan_folder.loan_type)

    @repayment.validated!
    LoanActivity.log(@loan_folder, 'repayment.validated', "Remboursement validé: ##{@repayment.id}", current_user)
    render json: RepaymentSerializer.new(@repayment).serializable_hash
  rescue => e
    render json: { error: e.message }, status: :unprocessable_entity
  end

  # POST /api/loans/loan_folders/:loan_folder_id/repayments/:id/cancel
  def cancel
    unless current_user.super_admin? || current_user.staff?
      return render json: { error: "Action réservée aux administrateurs" }, status: :forbidden
    end

    authorize_action!(:update, @loan_folder.loan_type)

    @repayment.cancelled!
    LoanActivity.log(@loan_folder, 'repayment.cancelled', "Remboursement annulé: ##{@repayment.id}", current_user)
    render json: RepaymentSerializer.new(@repayment).serializable_hash
  rescue => e
    render json: { error: e.message }, status: :unprocessable_entity
  end

  # DELETE /api/loans/loan_folders/:loan_folder_id/repayments/:id
  def destroy
    authorize_action!(:update, @loan_folder.loan_type)

    @repayment.destroy
    LoanActivity.log(@loan_folder, 'repayment.deleted', "Remboursement supprimé: ##{@repayment.id}", current_user)
    head :no_content
  end

  private

  def set_loan_folder
    @loan_folder = LoanFolder.unscoped { current_user.accessible_loan_folders(bypass_country: true).find(params[:loan_folder_id]) }
  end

  def set_repayment
    @repayment = @loan_folder.repayments.find(params[:id])
  end
end
