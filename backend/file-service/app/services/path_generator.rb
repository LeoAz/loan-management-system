class PathGenerator
  def self.call(country:, year:, reference_id:, filename:)
    # Normalisation du nom de fichier
    # On garde l'extension d'origine, mais on s'assure qu'elle est propre
    ext = File.extname(filename.to_s).downcase
    base_name = File.basename(filename.to_s, ext).parameterize(separator: '_')
    
    # Pour respecter exactement "pays/annee/dossier/fichier"
    # pays: code pays en majuscules (ex: BJ)
    # annee: année (ex: 2024)
    # dossier: référence du dossier (ex: BJ-SCF-20260011-...)
    # fichier: horodatage_nom_paramétré.extension
    
    [
      country.to_s.upcase,
      year.to_s,
      reference_id.to_s,
      "#{Time.now.to_i}_#{base_name}#{ext}"
    ].join('/')
  end
end