class DocumentsController < ApplicationController
  before_action :set_s3_signer, only: [:index, :show, :upload_url]

  # GET /api/documents/:id
  def show
    @document = Document.find(params[:id])
    filename = params[:filename].presence || @document.filename
    download_url = generate_download_url(@document.s3_key, filename)
    
    # Réécrire l'URL si nécessaire (pour Localstack accessible de l'extérieur)
    download_url = rewrite_presigned_url(download_url) if download_url.present?

    render json: {
      id: @document.id,
      filename: @document.filename,
      status: @document.status,
      content_type: @document.content_type,
      s3_key: @document.s3_key,
      created_at: @document.created_at,
      download_url: download_url
    }
  end

  # GET /api/v1/documents
  def index
    if params[:reference_id].blank?
      return render json: { error: 'reference_id est requis' }, status: :bad_request
    end

    # Utilisation des scopes du modèle
    @documents = Document.by_reference(params[:reference_id])
                          .by_country(params[:country])

    # Préparation de la réponse avec URLs de téléchargement
    response = @documents.map do |doc|
      url = generate_download_url(doc.s3_key, doc.filename)
      url = rewrite_presigned_url(url) if url.present?
      
      {
        id: doc.id,
        filename: doc.filename,
        status: doc.status,
        content_type: doc.content_type,
        created_at: doc.created_at,
        download_url: url
      }
    end

    render json: response
  end

  # POST /api/v1/documents/upload_url
  def upload_url
    # Génération du chemin structuré via le service
    s3_key = PathGenerator.call(
      country: params[:country],
      year: params[:year] || Time.now.year.to_s,
      reference_id: params[:reference_id],
      filename: params[:filename]
    )

    @document = Document.new(document_params)
    @document.s3_key = s3_key
    @document.status = 'pending'

    if @document.save
      presigned = generate_upload_url(s3_key)
      render json: {
        document_id: @document.id,
        upload_url: rewrite_presigned_url(presigned),
        s3_key: s3_key
      }, status: :created
    else
      render json: { errors: @document.errors.full_messages }, status: :unprocessable_entity
    end
  end

  # POST /api/documents/upload
  def upload
    file = params[:file]
    if file.nil?
      return render json: { error: 'Fichier manquant' }, status: :bad_request
    end

    # 1. Sauvegarde temporaire
    temp_dir = Rails.root.join('tmp', 'uploads')
    FileUtils.mkdir_p(temp_dir)
    
    unique_name = "#{SecureRandom.uuid}_#{file.original_filename}"
    temp_path = temp_dir.join(unique_name)
    
    File.open(temp_path, 'wb') do |f|
      f.write(file.read)
    end

    # 2. Émission de l'événement FILE_UPLOAD
    # On prépare le payload pour l'événement
    payload = {
      temp_path: unique_name,
      country: params[:country],
      year: params[:year],
      reference_id: params[:reference_id],
      filename: file.original_filename,
      content_type: file.content_type,
      metadata: params[:metadata]
    }

    # On utilise l'emitter local pour envoyer au bus
    Events::Emitter.call('FILE_UPLOAD', payload)

    render json: { message: 'Upload en cours de traitement via événement', temp_path: unique_name }, status: :accepted
  end

  private

  def rewrite_presigned_url(url)
    host = ENV['PUBLIC_S3_HOST']
    return url if host.blank?

    uri = URI.parse(url)
    bucket = ENV['AWS_BUCKET_NAME']

    # Si le bucket est dans le host (virtual-hosted style), on le déplace dans le path
    if uri.host.start_with?("#{bucket}.")
      uri.path = "/#{bucket}#{uri.path}"
    end

    uri.scheme = ENV['PUBLIC_S3_SCHEME'] || 'http'
    uri.host   = host
    port_env   = ENV['PUBLIC_S3_PORT']
    uri.port   = port_env.to_i if port_env
    
    uri.to_s
  rescue
    url
  end

  def document_params
    params.require(:document).permit(:country, :year, :reference_id, :filename, :content_type, :metadata)
  end

  def set_s3_signer
    @signer = Aws::S3::Presigner.new(client: S3_CLIENT)
  end

  def generate_upload_url(key)
    @signer.presigned_url(
      :put_object,
      bucket: ENV.fetch('AWS_BUCKET_NAME'),
      key: key,
      expires_in: 900 # 15 min
    )
  end

  def generate_download_url(key, filename = nil)
    params = {
      bucket: ENV.fetch('AWS_BUCKET_NAME'),
      key: key,
      expires_in: 3600 # 1 heure
    }

    if filename.present?
      # On détecte si c'est un PDF ou une image pour permettre la prévisualisation "inline"
      # Sinon on force le téléchargement
      is_previewable = filename.match?(/\.(pdf|jpg|jpeg|png|webp|gif)$/i)
      disposition = is_previewable ? 'inline' : 'attachment'
      params[:response_content_disposition] = "#{disposition}; filename=\"#{filename}\""
    end

    @signer.presigned_url(:get_object, params)
  end
end