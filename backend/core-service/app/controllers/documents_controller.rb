# app/controllers/documents_controller.rb

class DocumentsController < ApplicationController
  # On ne requiert l'owner que pour la création; la suppression ne doit pas exiger ces params
  before_action :find_owner!, only: [:create]

  # GET /api/loans/documents/status
  # Params: owner_type, owner_id, category, filename
  def status
    find_owner!
    return unless authorize_owner!

    # On cherche un document correspondant aux critères
    # On trie par date de création descendante pour avoir le plus récent en cas de doublons
    document = @owner.documents.order(created_at: :desc).find_by(
      category: params[:category],
      filename: params[:filename]
    )

    if document
      render json: {
        status: 'uploaded',
        document: DocumentSerializer.new(document).serializable_hash
      }
    else
      render json: { status: 'pending' }
    end
  end

  # POST /api/loans/documents
  # Params attendus:
  # - owner_type: 'LoanFolder' | 'Stakeholder' | 'Repayment'
  # - owner_id: UUID
  # - category: String (ex: 'identity', 'income', ...)
  # - filename: Nom de fichier d'origine
  # - content_type: MIME type
  # - file: Fichier multipart (Optionnel, si absent on passe par l'URL signée)
  def create
    return unless authorize_owner!

    folder = resolve_folder_from_owner(@owner)
    return render json: { error: 'Dossier introuvable pour cet owner' }, status: :unprocessable_entity unless folder

    unless current_user.super_admin? || current_user.countries.exists?(id: folder.country_id)
      return render json: { error: 'Accès refusé pour ce pays' }, status: :forbidden
    end

    unless params[:file].present?
      return render json: { error: 'Fichier manquant. Le core émet uniquement un événement DOCUMENT_UPLOAD.' }, status: :unprocessable_entity
    end

    # Flux unique: le core émet un événement, le file-service gère l’upload S3
    handle_direct_upload(folder)
  end

  # DELETE /api/loans/documents/:id
  def destroy
    document = Document.find(params[:id])
    
    # Vérification des autorisations
    owner = document.documentable
    folder = resolve_folder_from_owner(owner)
    
    if folder
      # 1. Vérification par type de prêt
      return unless authorize_action!(:update, folder.loan_type)
      
      # 2. Vérification par pays
      unless current_user.super_admin? || current_user.countries.exists?(id: folder.country_id)
        return render json: { error: 'Accès refusé pour ce pays' }, status: :forbidden
      end
    end

    # Émission de l'événement de suppression vers file-service pour nettoyage S3
    # On le fait AVANT la suppression logique pour avoir accès au file_service_identifier
    if document.file_service_identifier.present?
      EventPublisher.publish(
        event_type: 'DOCUMENT',
        action: 'DELETED',
        data: { 
          id: document.id,
          file_service_identifier: document.file_service_identifier 
        }
      )
    end

    # Suppression logique côté core
    document.discard

    if folder
      LoanActivity.log(folder, 'document.deleted', "Document supprimé : #{document.filename}", current_user)
    end

    head :no_content
  rescue ActiveRecord::RecordNotFound
    head :not_found
  end

  private

  def find_owner!
    owner_type = params.require(:owner_type)
    owner_id   = params.require(:owner_id)
    @owner = owner_type.constantize.find_by(id: owner_id)
    unless @owner
      render(json: { error: 'Owner introuvable' }, status: :not_found)
      return
    end
  end

  def authorize_owner!
    # Autorise l'utilisateur selon le type d'owner
    case @owner
    when LoanFolder
      authorize_action!(:update, @owner.loan_type)
    when Repayment
      authorize_action!(:update, @owner.loan_folder.loan_type)
    when Stakeholder
      # On retrouve le dossier rattaché pour l'autorisation
      folder = LoanFolder.find_by(applicant_id: @owner.id) || LoanFolder.find_by(guarantor_id: @owner.id)
      if folder
        authorize_action!(:update, folder.loan_type)
      else
        true # Ou une autre logique par défaut si pas de dossier
      end
    else
      true
    end
  end

  def resolve_folder_from_owner(owner)
    case owner
    when LoanFolder
      owner
    when Repayment
      owner.loan_folder
    when Complaint
      owner.loan_folder
    when LoanActivity
      owner.loan_folder
    when Stakeholder
      LoanFolder.find_by(applicant_id: owner.id) || LoanFolder.find_by(guarantor_id: owner.id)
    else
      nil
    end
  end

  def handle_direct_upload(folder)
    file = params[:file]

    # 1) Déplacer le fichier uploadé vers le volume partagé /app/tmp/uploads pour qu'il soit accessible par le file-service
    shared_dir = Rails.root.join('tmp', 'uploads')
    FileUtils.mkdir_p(shared_dir)

    # temp_path attendu par le file-service (relatif à tmp/uploads)
    safe_name = file.original_filename.to_s.gsub(/[^a-zA-Z0-9_.-]/, '_')
    temp_path = "#{SecureRandom.uuid}_#{safe_name}"
    dest_path = shared_dir.join(temp_path)

    # Copie depuis le fichier temporaire Rack vers le volume partagé
    FileUtils.cp(file.path, dest_path)
    # S'assurer que le fichier est lisible par tous (volume partagé)
    File.chmod(0644, dest_path)
    
    Rails.logger.info "📤 [Core] Fichier copié vers le volume partagé : #{dest_path} (exists: #{File.exist?(dest_path)})"
    Rails.logger.info "📊 [Core] Taille: #{File.size(dest_path)} | Permissions: #{File.stat(dest_path).mode.to_s(8)}"

    # 2) Publier l'événement pour traitement asynchrone par le file-service
    EventPublisher.publish(
      event_type: 'DOCUMENT_UPLOAD',
      action: nil,
      data: {
        temp_path: temp_path,
        country: folder.country&.code,
        year: Time.current.year.to_s,
        reference_id: (folder.respond_to?(:folder_number) ? folder.folder_number : folder.id),
        filename: file.original_filename,
        content_type: file.content_type,
        metadata: {
          owner_type: params[:owner_type],
          owner_id: params[:owner_id],
          category: params[:category]
        }
      }
    )

    # 3) Répondre immédiatement; la création du Document côté Core se fera via l'event DOCUMENT_UPLOADED
    render json: {
      message: 'Upload initié avec succès',
      filename: file.original_filename
    }, status: :accepted
  end

end
