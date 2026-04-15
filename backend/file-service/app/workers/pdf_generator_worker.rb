class PdfGeneratorWorker
  include Sidekiq::Worker
  sidekiq_options queue: 'pdf_generation'

  def perform(document_id)
    document = Document.find_by(id: document_id)
    return unless document

    template_name = document.metadata['template_name']
    action_class = "PdfGenerators::#{template_name.camelize}Action".safe_constantize

    if action_class
      begin
        formatted_data = action_class.format(document.metadata['data'])
        
        final_key = PdfGeneratorService.call(document, formatted_data)

        Events::Emitter.call('loan_document_ready', {
          loan_id: document.reference_id,
          s3_key: final_key
        })
      rescue => e
        Rails.logger.error "❌ [PdfGeneratorWorker] Erreur: #{e.message}"
        document.update!(status: 'failed')
        raise e
      end
    else
      document.update!(status: 'failed')
    end
  end
end