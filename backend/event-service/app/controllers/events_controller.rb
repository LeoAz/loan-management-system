class EventsController < ApplicationController
  # POST /publish
  def create
    event_params = params.permit(:event_type, payload: {})
    
    event_type = event_params[:event_type]
    
    payload = event_params[:payload].to_h.to_hash if event_params[:payload]

    if event_type.present?
      PublishEventJob.perform_async(event_type, payload || {})
      
      render json: { message: "Event '#{event_type}' queued successfully" }, status: :accepted
    else
      render json: { error: "Missing event_type" }, status: :bad_request
    end
  end
end