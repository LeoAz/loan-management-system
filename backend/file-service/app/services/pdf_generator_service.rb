require 'sablon'

class PdfGeneratorService
  def self.call(document, data)
    template_name = document.metadata['template_name']
    template_path = Rails.root.join('app', 'templates', "#{template_name}.docx")
    
    work_dir = File.join("/tmp", "job_#{document.id}")
    tmp_docx = File.join(work_dir, "doc.docx")
    tmp_pdf  = File.join(work_dir, "doc.pdf")
    user_profile = File.join(work_dir, "profile")

    FileUtils.mkdir_p(work_dir)
    raise "Template introuvable" unless File.exist?(template_path)

    begin
      # 1. Rendu et Réparation (ton fix ZIP)
      Sablon.template(template_path).render_to_file(tmp_docx, data)
      system("cd #{work_dir} && unzip -q doc.docx -d rd && cd rd && zip -qr ../rep.docx . && cd .. && rm -rf rd")
      File.rename(File.join(work_dir, "rep.docx"), tmp_docx) if File.exist?(File.join(work_dir, "rep.docx"))

      # 2. Conversion
      lo_cmd = "cd #{work_dir} && soffice -env:UserInstallation=file://#{user_profile} --headless --convert-to pdf doc.docx --outdir ."
      raise "Erreur LibreOffice" unless system(lo_cmd) && File.exist?(tmp_pdf)

      # 3. Path & Upload
      final_key = PathGenerator.call(
        country: document.country, 
        year: document.year, 
        reference_id: document.reference_id, 
        filename: document.filename
      )

      File.open(tmp_pdf, 'rb') do |f|
        S3_CLIENT.put_object(bucket: ENV.fetch('AWS_BUCKET_NAME'), key: final_key, body: f, content_type: 'application/pdf')
      end

      document.update!(status: 'completed', s3_key: final_key)
      final_key
    ensure
      FileUtils.rm_rf(work_dir)
    end
  end
end