# app/controllers/loan_folders_controller.rb
class LoanFoldersController < ApplicationController
  before_action :set_loan_folder, only: [:show, :update, :destroy, :submit, :validate_loan, :reject, :close, :regenerate_plans]

  # GET /loan_folders
  def index
    # On désactive le default_scope (CountryScoped) car on gère le filtrage manuellement 
    # via accessible_loan_folders pour permettre au Super Admin de voir 'global' si besoin
    # ou de respecter le Current.country s'il est défini.
    # On utilise unscoped pour s'assurer que CountryScoped n'interfère pas
    base_scope = LoanFolder.unscoped.kept
    
    # Injection du scope sécurisé
    # Si on demande explicitement tous les pays (Super Admin), on bypass Current.country
    bypass = current_user.super_admin? && params[:country_id].blank?
    base_scope = current_user.accessible_loan_folders(bypass_country: bypass)
                             .includes(:country, :loan_type, :applicant, :guarantor)

    # Recherche plein texte (numéro de dossier, nom du demandeur)
    if params[:query].present?
      q = "%#{params[:query]}%"
      base_scope = base_scope.joins(:applicant).where(
        "stakeholders.first_name ILIKE :q OR stakeholders.last_name ILIKE :q OR loan_folders.folder_number ILIKE :q", q: q
      )
    end

    # Filtre plage de dates (création)
    if params[:created_from].present? || params[:created_to].present?
      from = begin
        Time.zone.parse(params[:created_from].to_s).beginning_of_day if params[:created_from].present?
      rescue ArgumentError; nil end
      to = begin
        Time.zone.parse(params[:created_to].to_s).end_of_day if params[:created_to].present?
      rescue ArgumentError; nil end

      if from && to
        base_scope = base_scope.where(created_at: from..to)
      elsif from
        base_scope = base_scope.where("created_at >= ?", from)
      elsif to
        base_scope = base_scope.where("created_at <= ?", to)
      end
    end

    # Compteurs par statut sur le scope filtré (sans filtre status appliqué)
    status_counts = base_scope.unscoped.group(:status).count

    # Filtre par statut (optionnel, sûr)
    if params[:status].present? && LoanFolder.statuses.key?(params[:status])
      base_scope = base_scope.where(status: params[:status])
    end

    # Filtre par pays
    if params[:country_id].present?
      base_scope = base_scope.where(country_id: params[:country_id])
    end

    # Tri sécurisé
    valid_sort_map = { 'created_at' => 'loan_folders.created_at', 'amount_requested' => 'loan_folders.amount_requested' }
    sort_param = params[:sort].presence_in(valid_sort_map.keys) || 'created_at'
    sort_column = valid_sort_map[sort_param]
    sort_direction = params[:direction].presence_in(['asc', 'desc']) || 'desc'
    collection = base_scope.order(Arel.sql("#{sort_column} #{sort_direction}"))

    # Pagination (Pagy) avec items personnalisable
    per_page = (params[:per_page] || 10).to_i
    per_page = 10 if per_page <= 0 || per_page > 200
    @pagy, @records = pagy(collection, page: (params[:page] || 1), limit: per_page)

    meta = pagy_metadata(@pagy).merge({ status_counts: status_counts })

    render json: LoanFolderSerializer.new(@records, {
      meta: meta,
      include: [:applicant, :guarantor, :country, :loan_type]
    }).serializable_hash
  end

  # GET /loan_folders/:id
  def show
    render json: LoanFolderSerializer.new(@loan_folder, { 
      include: [:applicant, :guarantor, :country, :loan_type] 
    }).serializable_hash
  end

  # GET /api/loans/loan_folders/:id/documents
  def documents
    set_loan_folder
    applicant_docs = @loan_folder.applicant.documents.kept
    guarantor_docs = @loan_folder.guarantor&.documents&.kept || []
    folder_docs    = @loan_folder.documents.kept
    all_documents = applicant_docs + guarantor_docs + folder_docs

    render json: DocumentSerializer.new(all_documents).serializable_hash
  end

  # POST /loan_folders
  def create
    Rails.logger.info "Creating loan folder with params: #{params.inspect}"
    
    begin
      loan_type = LoanType.find(params[:loan_folder][:loan_type_id])
      country = Country.find(params[:loan_folder][:country_id])
    rescue ActiveRecord::RecordNotFound => e
      Rails.logger.error "Record not found: #{e.message}"
      return render json: { error: "Données de référence introuvables: #{e.message}" }, status: :not_found
    end

    unless current_user.super_admin? || current_user.countries.exists?(id: country.id)
      return render json: { error: "Accès refusé pour ce pays" }, status: :forbidden
    end

    authorize_action!(:create, loan_type)

    # Auto-crée un applicant minimal si absent (permet l'enregistrement de brouillon sans saisir l'emprunteur)
    if params[:loan_folder][:applicant_id].blank?
      draft_applicant = Stakeholder.new(
        first_name: 'BROUILLON',
        last_name: "DRAFT-#{Time.current.to_i}",
        stakeholder_type: :applicant
      )
      # CountryScoped devra associer le pays courant automatiquement ; si nécessaire, on force l'association
      draft_applicant.country = country if draft_applicant.respond_to?(:country=)
      unless draft_applicant.save
        return render json: { errors: draft_applicant.errors.full_messages }, status: :unprocessable_entity
      end
      params[:loan_folder][:applicant_id] = draft_applicant.id
    end

    @loan_folder = LoanFolder.new(loan_folder_params)
    @loan_folder.created_by = current_user
    @loan_folder.status = :creation

    if @loan_folder.save
      # Mise à jour de l'applicant si des attributs sont fournis à la création
      if params[:loan_folder][:applicant_attributes].present?
        @loan_folder.applicant.update!(params[:loan_folder][:applicant_attributes].permit!)
      end

      # Création/Mise à jour du garant si des attributs sont fournis à la création
      if params[:loan_folder][:guarantor_attributes].present?
        guarantor_params = params[:loan_folder][:guarantor_attributes].permit!.to_h
        guarantor_params[:stakeholder_type] = :guarantor
        guarantor_params[:country_id] ||= @loan_folder.country_id
        @loan_folder.create_guarantor!(guarantor_params)
      end

      # Recalcul du numéro de dossier si l'applicant a été mis à jour
      if params[:loan_folder][:applicant_attributes].present?
        @loan_folder.applicant.reload
        @loan_folder.folder_number = nil
        @loan_folder.send(:generate_complex_folder_number)
        @loan_folder.save!
      end

      LoanActivity.log(@loan_folder, 'folder.created', "Création initiale du dossier", current_user)

      render json: LoanFolderSerializer.new(@loan_folder).serializable_hash, status: :created
    else
      render json: { errors: @loan_folder.errors.full_messages }, status: :unprocessable_entity
    end
  end

  # PATCH/PUT /loan_folders/:id
  def update
    # On ne peut modifier un dossier que s'il est encore en mode 'creation'
    # Sinon, il faut une autorisation spéciale (admin/supervisor)
    unless @loan_folder.creation? || current_user.staff?
      return render json: { error: "Un dossier soumis ou validé ne peut plus être modifié." }, status: :forbidden
    end

    authorize_action!(:update, @loan_folder.loan_type)

    # Mise à jour des informations de l'applicant et du garant si présentes dans le payload
    if params[:loan_folder][:applicant_attributes].present?
      @loan_folder.applicant.update!(params[:loan_folder][:applicant_attributes].permit!)
    end

    if params[:loan_folder][:guarantor_attributes].present?
      if @loan_folder.guarantor
        @loan_folder.guarantor.update!(params[:loan_folder][:guarantor_attributes].permit!)
      else
        # Créer le garant s'il n'existe pas encore
        guarantor_params = params[:loan_folder][:guarantor_attributes].permit!.to_h
        guarantor_params[:stakeholder_type] = :guarantor
        guarantor_params[:country_id] ||= @loan_folder.country_id
        @loan_folder.create_guarantor!(guarantor_params)
      end
    end

    # Recalcul du numéro de dossier si le nom de l'applicant a changé
    if params[:loan_folder][:applicant_attributes].present?
      @loan_folder.applicant.reload
      @loan_folder.folder_number = nil # Force le recalcul
      @loan_folder.send(:generate_complex_folder_number)
    end

    if @loan_folder.update(loan_folder_params)
      LoanActivity.log(@loan_folder, 'folder.updated', "Mise à jour des informations du dossier", current_user)

      render json: LoanFolderSerializer.new(@loan_folder, { 
        include: [:applicant, :guarantor, :country, :loan_type] 
      }).serializable_hash
    else
      render json: { errors: @loan_folder.errors.full_messages }, status: :unprocessable_entity
    end
  end

  # DELETE /loan_folders/:id
  def destroy
    # On utilise la gem Discard pour le soft delete
    if @loan_folder.discard
      render json: { message: "Dossier supprimé avec succès" }, status: :ok
    else
      render json: { error: "Impossible de supprimer ce dossier" }, status: :unprocessable_entity
    end
  end

  # POST /loan_folders/:id/submit
  def submit
    if @loan_folder.ready_for_submission?
      @loan_folder.update!(status: :submitted, submitted_by: current_user, submitted_at: Time.current)
      
      LoanActivity.log(@loan_folder, 'folder.submitted', "Dossier soumis pour validation", current_user)

      EventPublisher.publish(
        event_type: 'loan_folder',
        action: 'submitted',
        data: { 
          id: @loan_folder.id, 
          folder_number: @loan_folder.folder_number,
          applicant_email: @loan_folder.applicant&.email,
          applicant_name: @loan_folder.applicant&.full_name,
          amount_requested: @loan_folder.amount_requested
        }
      )
      
      render json: LoanFolderSerializer.new(@loan_folder).serializable_hash
    else
      render json: { errors: @loan_folder.errors.full_messages }, status: :unprocessable_entity
    end
  end

  # POST /loan_folders/:id/validate_loan
  def validate_loan
    authorize_action!(:validate, @loan_folder.loan_type)
    
    start_date = params[:start_date] || Date.current
    result = Loans::FinalizeValidationService.new(@loan_folder, current_user, start_date).call

    if result[:success]
      LoanActivity.log(@loan_folder, 'folder.validated', "Dossier validé et mis en force", current_user)
      render json: LoanFolderSerializer.new(result[:record]).serializable_hash
    else
      render json: { error: result[:error] }, status: :unprocessable_entity
    end
  end

  # POST /loan_folders/:id/reject
  def reject
    authorize_action!(:validate, @loan_folder.loan_type)

    comment = params[:comment].to_s.strip
    if comment.blank?
      return render json: { error: "Un commentaire de rejet est requis" }, status: :unprocessable_entity
    end

    unless @loan_folder.submitted? || @loan_folder.incomplete?
      return render json: { error: "Seuls les dossiers soumis ou incomplets peuvent être rejetés" }, status: :unprocessable_entity
    end

    @loan_folder.transaction do
      @loan_folder.update!(status: :rejected, rejection_comment: comment, rejected_at: Time.current, rejected_by: current_user)

      LoanActivity.log(@loan_folder, 'folder.rejected', "Dossier rejeté: #{comment}", current_user)

      EventPublisher.publish(
        event_type: 'loan_folder',
        action: 'rejected',
        data: { 
          id: @loan_folder.id, 
          folder_number: @loan_folder.folder_number, 
          country_id: @loan_folder.country_id, 
          comment: comment,
          applicant_email: @loan_folder.applicant&.email,
          applicant_name: @loan_folder.applicant&.full_name,
          amount_requested: @loan_folder.amount_requested
        }
      )
    end

    render json: LoanFolderSerializer.new(@loan_folder).serializable_hash
  rescue => e
    render json: { error: e.message }, status: :unprocessable_entity
  end

  # POST /loan_folders/:id/incomplete
  def incomplete
    authorize_action!(:validate, @loan_folder.loan_type)

    comment = params[:comment].to_s.strip
    if comment.blank?
      return render json: { error: "Un commentaire est requis pour marquer le dossier comme incomplet" }, status: :unprocessable_entity
    end

    unless @loan_folder.submitted?
      return render json: { error: "Seuls les dossiers soumis peuvent être marqués comme incomplets" }, status: :unprocessable_entity
    end

    @loan_folder.transaction do
      @loan_folder.update!(status: :incomplete, rejection_comment: comment)

      LoanActivity.log(@loan_folder, 'folder.incomplete', "Dossier marqué incomplet: #{comment}", current_user)

      EventPublisher.publish(
        event_type: 'loan_folder',
        action: 'incomplete',
        data: { 
          id: @loan_folder.id, 
          folder_number: @loan_folder.folder_number, 
          country_id: @loan_folder.country_id, 
          comment: comment,
          applicant_email: @loan_folder.applicant&.email,
          applicant_name: @loan_folder.applicant&.full_name,
          amount_requested: @loan_folder.amount_requested
        }
      )
    end

    render json: LoanFolderSerializer.new(@loan_folder).serializable_hash
  rescue => e
    render json: { error: e.message }, status: :unprocessable_entity
  end

  # POST /loan_folders/:id/regenerate_plans
  def regenerate_plans
    # Restriction aux administrateurs et super administrateurs
    unless current_user.super_admin? || current_user.staff?
      return render json: { error: "Action réservée aux administrateurs" }, status: :forbidden
    end

    authorize_action!(:update, @loan_folder.loan_type)

    unless @loan_folder.validated? || @loan_folder.closed?
      return render json: { error: "Le recalcul n'est possible que pour les dossiers validés ou clos" }, status: :unprocessable_entity
    end

    # Déterminer la date de départ
    start_date_param = params[:start_date].presence
    start_date = begin
      start_date_param ? Date.parse(start_date_param) : (@loan_folder.start_date || Date.current)
    rescue ArgumentError
      (@loan_folder.start_date || Date.current)
    end

    duration = @loan_folder.applied_duration_months || @loan_folder.loan_type.duration_months
    end_date = start_date + duration.months

    @loan_folder.transaction do
      @loan_folder.update!(start_date: start_date, end_date: end_date)
      Loans::AmortizationGeneratorService.new(@loan_folder).call
      LoanActivity.log(@loan_folder, 'repayment_plans.regenerated', "Échéancier régénéré à partir du #{start_date}", current_user)
    end

    plans = @loan_folder.repayment_plans.order(:installment_number)
    render json: RepaymentPlanSerializer.new(plans).serializable_hash
  end

  # POST /loan_folders/:id/close
  def close
    @loan_folder.reload
    authorize_action!(:validate, @loan_folder.loan_type)

    unless @loan_folder.validated?
      Rails.logger.warn "⚠️ [Close] Dossier #{@loan_folder.folder_number} (Status: #{@loan_folder.status}) n'est pas au statut 'validated'"
      return render json: { 
        error: "Seuls les dossiers validés peuvent être clôturés. Statut actuel: #{@loan_folder.status}",
        status: @loan_folder.status 
      }, status: :unprocessable_entity
    end

    @loan_folder.transaction do
      Rails.logger.info "--- [Close] Début transaction pour #{@loan_folder.folder_number} ---"
      @loan_folder.update!(status: :closed, closed_at: Time.current)
      Rails.logger.info "--- [Close] Update status OK ---"

      LoanActivity.log(@loan_folder, 'folder.closed', "Dossier clôturé", current_user)
      Rails.logger.info "--- [Close] Activity logged ---"

      EventPublisher.publish(
        event_type: 'loan_folder',
        action: 'closed',
        data: { id: @loan_folder.id, folder_number: @loan_folder.folder_number, country_id: @loan_folder.country_id }
      )
      Rails.logger.info "--- [Close] Event published ---"
    end

    render json: LoanFolderSerializer.new(@loan_folder).serializable_hash
  rescue => e
    render json: { error: e.message }, status: :unprocessable_entity
  end

  # GET /api/loans/loan_folders/:id/activities
  def activities
    # Pour l'historique, on permet l'accès à tous les utilisateurs authentifiés
    # sans restriction de pays ou de rôle, tant que le dossier n'est pas supprimé (kept).
    @loan_folder = LoanFolder.unscoped.kept.find(params[:id])
    
    # Validation supplémentaire pour s'assurer que l'utilisateur a quand même un accès de base (pays ou admin)
    unless current_user.super_admin? || current_user.log_accessible_loan_folders(bypass_country: true).exists?(id: @loan_folder.id)
      return render json: { error: "Accès refusé aux activités" }, status: :forbidden
    end
    
    activities = @loan_folder.activities.includes(:user).recent
    render json: LoanActivitySerializer.new(activities, {
      include: [:user]
    }).serializable_hash
  end

  private

  def set_loan_folder
    @loan_folder = LoanFolder.unscoped { current_user.accessible_loan_folders(bypass_country: true).find(params[:id]) }
  end

  def loan_folder_params
    params.require(:loan_folder).permit(
      :amount_requested, :loan_type_id, :country_id, 
      :applicant_id, :guarantor_id
    )
  end
end