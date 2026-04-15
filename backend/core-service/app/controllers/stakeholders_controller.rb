# app/controllers/stakeholders_controller.rb
class StakeholdersController < ApplicationController
  before_action :set_stakeholder, only: [:show, :update, :destroy]

  # GET /api/core/stakeholders
  def index
    @pagy, @records = pagy(Stakeholder.kept.order(last_name: :asc))
    render json: StakeholderSerializer.new(@records, meta: pagy_metadata(@pagy)).serializable_hash
  end

  # GET /api/core/stakeholders/search?query=...
  def search
    # Recherche flexible : par numéro de compte Amplitude, email ou nom/prénom
    query = params[:query]
    @stakeholder = Stakeholder.kept.where(
      "amplitude_account_number = :q OR email = :q OR last_name ILIKE :q_like OR first_name ILIKE :q_like", 
      q: query, 
      q_like: "%#{query}%"
    ).first

    if @stakeholder
      render json: StakeholderSerializer.new(@stakeholder).serializable_hash
    else
      render json: { message: "Aucun individu trouvé" }, status: :not_found
    end
  end

  # GET /api/core/stakeholders/:id
  def show
    render json: StakeholderSerializer.new(@stakeholder).serializable_hash
  end

  # POST /api/core/stakeholders
  def create
    @stakeholder = Stakeholder.new(stakeholder_params)
    
    if @stakeholder.save
      render json: StakeholderSerializer.new(@stakeholder).serializable_hash, status: :created
    else
      render json: { errors: @stakeholder.errors.full_messages }, status: :unprocessable_entity
    end
  end

  # PATCH/PUT /api/core/stakeholders/:id
  def update
    if @stakeholder.update(stakeholder_params)
      render json: StakeholderSerializer.new(@stakeholder).serializable_hash
    else
      render json: { errors: @stakeholder.errors.full_messages }, status: :unprocessable_entity
    end
  end

  # DELETE /api/core/stakeholders/:id
  def destroy
    if @stakeholder.discard
      render json: { message: "Stakeholder archivé" }, status: :ok
    else
      render json: { error: "Impossible de supprimer cet individu" }, status: :unprocessable_entity
    end
  end

  private

  def set_stakeholder
    @stakeholder = Stakeholder.kept.find(params[:id])
  end

  def stakeholder_params
    params.require(:stakeholder).permit(
      :first_name, 
      :last_name, 
      :email, 
      :phone, 
      :birth_date,
      :amplitude_account_number,
      :id_number, 
      :id_type
    )
  end
end