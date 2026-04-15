# app/controllers/complaints_controller.rb
class ComplaintsController < ApplicationController
  before_action :set_complaint, only: [ :show, :update, :destroy, :approve, :reject ]

  def index
    base_scope = Complaint.unscoped.kept.joins(:loan_folder).includes(:loan_folder, :created_by)

    if params[:loan_folder_id].present?
      base_scope = base_scope.where(loan_folder_id: params[:loan_folder_id])
    end

    if params[:status].present? && Complaint.statuses.key?(params[:status])
      base_scope = base_scope.where(status: params[:status])
    end

    if params[:country_id].present?
      base_scope = base_scope.where(loan_folders: { country_id: params[:country_id] })
    end

    if params[:start_date].present?
      base_scope = base_scope.where("complaint_date >= ?", params[:start_date])
    end

    if params[:end_date].present?
      base_scope = base_scope.where("complaint_date <= ?", params[:end_date])
    end

    collection = base_scope.order(created_at: :desc)

    per_page = (params[:per_page] || 10).to_i
    per_page = 10 if per_page <= 0 || per_page > 200
    @pagy, @records = pagy(collection, page: (params[:page] || 1), limit: per_page)

    meta = pagy_metadata(@pagy)

    render json: ComplaintSerializer.new(@records, { meta: meta }).serializable_hash
  end

  def show
    render json: ComplaintSerializer.new(@complaint).serializable_hash
  end

  def update
    unless current_user.staff?
      return render json: { error: "Seul le personnel peut modifier une demande de résiliation" }, status: :forbidden
    end

    if @complaint.update(complaint_params)
      render json: ComplaintSerializer.new(@complaint).serializable_hash
    else
      render json: { errors: @complaint.errors.full_messages }, status: :unprocessable_entity
    end
  end

  def destroy
    unless @complaint.pending?
      return render json: { error: "Seules les demandes en attente peuvent être supprimées" }, status: :unprocessable_entity
    end

    @complaint.discard
    render json: { message: "Demande de résiliation supprimée avec succès" }, status: :ok
  end

  def approve
    authorize_roles! :super_admin, :administrator, :supervisor

    @complaint.transaction do
      @complaint.update!(
        status: :approved,
        processed_by: current_user,
        processed_at: Time.current,
        admin_comment: params[:comment]
      )

      @complaint.loan_folder.update!(status: :terminated)

      @complaint.loan_folder.repayment_plans.active.update_all(status: :cancelled)

      LoanActivity.log(@complaint.loan_folder, "complaint.approved", "Demande de résiliation approuvée: #{params[:comment]}", current_user)

      EventPublisher.publish(
        event_type: "complaint",
        action: "approved",
        data: {
          id: @complaint.id,
          loan_folder_id: @complaint.loan_folder_id,
          folder_number: @complaint.loan_folder.folder_number,
          country_id: @complaint.loan_folder.country_id,
          reason: @complaint.reason
        }
      )
    end

    render json: ComplaintSerializer.new(@complaint).serializable_hash
  rescue => e
    render json: { error: e.message }, status: :unprocessable_entity
  end

  def reject
    authorize_roles! :super_admin, :administrator, :supervisor

    if params[:comment].blank?
      return render json: { error: "Un commentaire est requis pour rejeter la demande" }, status: :unprocessable_entity
    end

    @complaint.transaction do
      @complaint.update!(
        status: :rejected,
        processed_by: current_user,
        processed_at: Time.current,
        admin_comment: params[:comment]
      )

      LoanActivity.log(@complaint.loan_folder, "complaint.rejected", "Demande de résiliation rejetée: #{params[:comment]}", current_user)

      EventPublisher.publish(
        event_type: "complaint",
        action: "rejected",
        data: {
          id: @complaint.id,
          loan_folder_id: @complaint.loan_folder_id,
          folder_number: @complaint.loan_folder.folder_number,
          country_id: @complaint.loan_folder.country_id,
          reason: @complaint.reason
        }
      )
    end

    render json: ComplaintSerializer.new(@complaint).serializable_hash
  rescue => e
    render json: { error: e.message }, status: :unprocessable_entity
  end

  def create
    loan_folder = LoanFolder.unscoped.kept.find(params[:complaint][:loan_folder_id])

    unless loan_folder.validated?
      return render json: { error: "Seuls les dossiers validés peuvent faire l'objet d'une demande de résiliation" }, status: :unprocessable_entity
    end

    unless current_user.super_admin? || current_user.countries.exists?(id: loan_folder.country_id)
      return render json: { error: "Accès refusé pour ce pays" }, status: :forbidden
    end

    @complaint = Complaint.new(
      loan_folder: loan_folder,
      created_by: current_user,
      complaint_date: params[:complaint][:complaint_date],
      reason: params[:complaint][:reason]
    )

    if @complaint.save
      # Gestion des fichiers uploadés
      if params[:complaint][:files].present?
        handle_files_upload(@complaint, loan_folder)
      end

      LoanActivity.log(loan_folder, "complaint.created", "Demande de résiliation créée", current_user)

      render json: ComplaintSerializer.new(@complaint).serializable_hash, status: :created
    else
      render json: { errors: @complaint.errors.full_messages }, status: :unprocessable_entity
    end
  end

  private

  def handle_files_upload(complaint, loan_folder)
    files = Array(params[:complaint][:files])

    files.each do |file|
      next unless file.present?

      # 1) Déplacer le fichier uploadé vers le volume partagé /app/tmp/uploads
      shared_dir = Rails.root.join("tmp", "uploads")
      FileUtils.mkdir_p(shared_dir)

      safe_name = file.original_filename.to_s.gsub(/[^a-zA-Z0-9_.-]/, "_")
      temp_path = "#{SecureRandom.uuid}_#{safe_name}"
      dest_path = shared_dir.join(temp_path)

      # Copie depuis le fichier temporaire Rack vers le volume partagé
      FileUtils.cp(file.path, dest_path)

      # 2) Publier l'événement pour traitement asynchrone par le file-service
      EventPublisher.publish(
        event_type: "FILE_UPLOAD",
        action: nil,
        data: {
          temp_path: temp_path,
          country: loan_folder.country&.code,
          year: Time.current.year.to_s,
          reference_id: loan_folder.folder_number,
          filename: file.original_filename,
          content_type: file.content_type,
          metadata: {
            owner_type: "Complaint",
            owner_id: complaint.id,
            category: "complaint_document"
          }
        }
      )
    end
  end

  def set_complaint
    @complaint = Complaint.unscoped.kept.find(params[:id])
  end

  def complaint_params
    params.require(:complaint).permit(:complaint_date, :reason, :admin_comment)
  end
end
