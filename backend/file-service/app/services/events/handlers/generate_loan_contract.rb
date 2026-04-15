module Events::Handlers
  class GenerateLoanContract
    def self.call(payload)
      doc = Document.new(
        country: payload['country'],
        year: Time.now.year.to_s,
        reference_id: payload['loan_id'],
        filename: "contrat_pret_#{payload['loan_id']}",
        status: 'processing',
        s3_key: "pending/#{SecureRandom.uuid}", # Valeur temporaire
        metadata: { 
          'template_name' => 'loan_contract',
          'data' => payload 
        }
      )
      
      doc.save!(validate: false)
      
      PdfGeneratorWorker.perform_async(doc.id)
      
      Rails.logger.info "📝 [Handler] Document #{doc.id} prêt pour génération."
    end
  end
end